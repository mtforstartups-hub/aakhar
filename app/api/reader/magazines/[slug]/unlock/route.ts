import { NextResponse } from "next/server";
import {
  getCurrentUser,
  getMagazineBySlug,
  getPayloadClient,
} from "@/lib/payload-queries";

export async function POST(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  if (process.env.ALLOW_DEMO_UNLOCK !== "true") {
    return NextResponse.json(
      {
        error:
          "ऑनलाइन भुगतान अभी चालू नइखे। कृपया aakharbhojpuri@gmail.com पर संपर्क करीं।",
      },
      { status: 403 }
    );
  }

  const user = await getCurrentUser(req.headers);
  if (!user) {
    return NextResponse.json(
      { error: "अनलॉक करे खातिर कृपया पहिले लॉगिन करीं।" },
      { status: 401 }
    );
  }

  const { slug } = await context.params;
  const magazine = await getMagazineBySlug(slug);
  if (!magazine) {
    return NextResponse.json({ error: "पत्रिका ना मिलल।" }, { status: 404 });
  }

  const payload = await getPayloadClient();
  const userIdVal = Number.isNaN(Number(user.id)) ? user.id : Number(user.id);
  const magIdVal = Number.isNaN(Number(magazine.id)) ? magazine.id : Number(magazine.id);

  const existing = await payload.find({
    collection: "entitlements",
    where: {
      and: [{ user: { equals: userIdVal } }, { magazine: { equals: magIdVal } }],
    },
    limit: 1,
    overrideAccess: true,
  });

  if (existing.docs.length > 0) {
    return NextResponse.json({
      ok: true,
      alreadyUnlocked: true,
      message: "ई अंक पहिले से अनलॉक बा!",
    });
  }

  await payload.create({
    collection: "orders",
    data: {
      user: userIdVal,
      magazine: magIdVal,
      amountInr: magazine.priceInr,
      status: "paid",
      provider: "demo",
      referenceNote: "Local development test unlock",
    } as never,
    overrideAccess: true,
  });

  await payload.create({
    collection: "entitlements",
    data: {
      user: userIdVal,
      magazine: magIdVal,
      grantedBy: "demo-unlock",
      note: "Local development test unlock",
    } as never,
    overrideAccess: true,
  });

  return NextResponse.json({
    ok: true,
    alreadyUnlocked: false,
    message: "बधाई हो! पूरा ई-पत्रिका अनलॉक हो गइल।",
  });
}
