import { NextResponse } from "next/server";
import { getDriveDirectDownloadUrl, signMagazineDownloadToken } from "@/lib/gdrive";
import { getMagazineBySlug, getPayloadClient } from "@/lib/payload-queries";

function validateLeadContact(body: Record<string, unknown>) {
  const name = String(body.name || "").trim();
  const email = String(body.email || "").trim().toLowerCase();
  const rawPhone = String(body.phone || "").trim();
  const digits = rawPhone.replace(/\D/g, "");

  if (name.length < 2) {
    return { error: "कृपया आपन पूरा नाम लिखीं।" };
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { error: "कृपया सही ईमेल पता लिखीं।" };
  }
  if (digits.length < 10 || digits.length > 15) {
    return { error: "कृपया सही फ़ोन नंबर (10–15 अंक) लिखीं।" };
  }
  return { name, email, phone: rawPhone };
}

async function upsertNewsletterSubscriber(
  payload: Awaited<ReturnType<typeof getPayloadClient>>,
  data: { email: string; name?: string; phone?: string; joinedWhatsApp: boolean }
) {
  const subEmail = data.email.trim().toLowerCase();
  const existingSub = await payload.find({
    collection: "subscribers",
    where: { email: { equals: subEmail } },
    limit: 1,
    overrideAccess: true,
  });

  if (existingSub.docs[0]) {
    await payload.update({
      collection: "subscribers",
      id: existingSub.docs[0].id,
      data: {
        name: data.name || undefined,
        phone: data.phone || undefined,
        joinedWhatsApp: data.joinedWhatsApp,
        source: "magazine-download",
      } as never,
      overrideAccess: true,
    });
  } else {
    await payload.create({
      collection: "subscribers",
      data: {
        email: subEmail,
        name: data.name || undefined,
        phone: data.phone || undefined,
        joinedWhatsApp: data.joinedWhatsApp,
        source: "magazine-download",
      } as never,
      overrideAccess: true,
    });
  }
}

export async function POST(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const magazine = await getMagazineBySlug(slug);
  if (!magazine || magazine.status !== "published") {
    return NextResponse.json({ error: "ई-पत्रिका ना मिलल।" }, { status: 404 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "अमान्य अनुरोध।" }, { status: 400 });
  }

  const stepRaw = body.step;
  const stepNum = Number(stepRaw);
  const payload = await getPayloadClient();
  const magId = Number.isNaN(Number(magazine.id)) ? magazine.id : Number(magazine.id);

  // Returning reader single-call instant download + silent lead tracking
  if (stepRaw === "repeat") {
    const validated = validateLeadContact(body);
    if ("error" in validated) {
      return NextResponse.json({ error: validated.error }, { status: 400 });
    }

    const joinedNewsletter = Boolean(body.joinedNewsletter);
    const joinedWhatsApp = Boolean(body.joinedWhatsApp);

    try {
      const created = await payload.create({
        collection: "magazine-leads",
        data: {
          name: validated.name,
          email: validated.email,
          phone: validated.phone,
          magazine: magId,
          joinedNewsletter,
          joinedWhatsApp,
          status: "completed",
        } as never,
        overrideAccess: true,
      });

      if (joinedNewsletter) {
        await upsertNewsletterSubscriber(payload, {
          email: validated.email,
          name: validated.name,
          phone: validated.phone,
          joinedWhatsApp,
        });
      }

      const token = signMagazineDownloadToken(String(created.id), magazine.slug);
      return NextResponse.json({
        ok: true,
        downloadUrl: `/api/reader/magazines/${encodeURIComponent(magazine.slug)}/download?token=${encodeURIComponent(token)}`,
        directDriveUrl: getDriveDirectDownloadUrl(magazine.drivePdfUrl),
        whatsappChannelUrl: process.env.NEXT_PUBLIC_WHATSAPP_CHANNEL_URL || "",
      });
    } catch (err) {
      console.error("Magazine lead repeat error:", err);
      return NextResponse.json(
        { error: "डाउनलोड लिंक बनावे में दिक्कत आइल।" },
        { status: 500 }
      );
    }
  }

  if (stepNum === 1) {
    const validated = validateLeadContact(body);
    if ("error" in validated) {
      return NextResponse.json({ error: validated.error }, { status: 400 });
    }

    try {
      const created = await payload.create({
        collection: "magazine-leads",
        data: {
          name: validated.name,
          email: validated.email,
          phone: validated.phone,
          magazine: magId,
          joinedNewsletter: false,
          joinedWhatsApp: false,
          status: "step1",
        } as never,
        overrideAccess: true,
      });

      return NextResponse.json(
        { ok: true, leadId: String(created.id) },
        { status: 201 }
      );
    } catch (err) {
      console.error("Magazine lead step 1 error:", err);
      return NextResponse.json(
        { error: "जानकारी सुरक्षित करे में दिक्कत आइल।" },
        { status: 500 }
      );
    }
  }

  if (stepNum === 2) {
    const leadId = String(body.leadId || "").trim();
    if (!leadId) {
      return NextResponse.json({ error: "कृपया पहिला चरण पूरा करीं।" }, { status: 400 });
    }

    const joinedNewsletter = Boolean(body.joinedNewsletter);
    const joinedWhatsApp = Boolean(body.joinedWhatsApp);

    try {
      const existingLead = await payload.findByID({
        collection: "magazine-leads",
        id: Number.isNaN(Number(leadId)) ? leadId : Number(leadId),
        overrideAccess: true,
      });
      if (!existingLead) {
        return NextResponse.json({ error: "अनुरोध रिकॉर्ड ना मिलल।" }, { status: 404 });
      }

      const leadRecord = existingLead as unknown as {
        id: string | number;
        name?: string;
        email?: string;
        phone?: string;
      };

      await payload.update({
        collection: "magazine-leads",
        id: leadRecord.id,
        data: {
          joinedNewsletter,
          joinedWhatsApp,
          status: "completed",
        } as never,
        overrideAccess: true,
      });

      if (joinedNewsletter && leadRecord.email) {
        await upsertNewsletterSubscriber(payload, {
          email: String(leadRecord.email),
          name: leadRecord.name,
          phone: leadRecord.phone,
          joinedWhatsApp,
        });
      }

      const token = signMagazineDownloadToken(String(leadRecord.id), magazine.slug);
      return NextResponse.json({
        ok: true,
        downloadUrl: `/api/reader/magazines/${encodeURIComponent(magazine.slug)}/download?token=${encodeURIComponent(token)}`,
        directDriveUrl: getDriveDirectDownloadUrl(magazine.drivePdfUrl),
        whatsappChannelUrl: process.env.NEXT_PUBLIC_WHATSAPP_CHANNEL_URL || "",
      });
    } catch (err) {
      console.error("Magazine lead step 2 error:", err);
      return NextResponse.json(
        { error: "डाउनलोड लिंक बनावे में दिक्कत आइल।" },
        { status: 500 }
      );
    }
  }

  return NextResponse.json({ error: "अमान्य चरण (step)।" }, { status: 400 });
}
