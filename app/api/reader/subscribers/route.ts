import { NextResponse } from "next/server";
import { getPayloadClient } from "@/lib/payload-queries";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = String(body?.email || "").trim().toLowerCase();
    const name = String(body?.name || "").trim() || undefined;

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "कृपया सही ईमेल पता लिखीं।" }, { status: 400 });
    }

    const payload = await getPayloadClient();
    const existing = await payload.find({
      collection: "subscribers",
      where: { email: { equals: email } },
      limit: 1,
      overrideAccess: true,
    });

    if (existing.docs.length > 0) {
      return NextResponse.json({
        ok: true,
        alreadySubscribed: true,
        message: "रउआ पहिले से आखर परिवार से जुड़ल बानी!",
      });
    }

    await payload.create({
      collection: "subscribers",
      data: { email, name },
      overrideAccess: true,
    });

    return NextResponse.json(
      {
        ok: true,
        alreadySubscribed: false,
        message: "आखर समाचार पत्रिका से जुड़े खातिर धन्यवाद!",
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Subscribe error:", err);
    return NextResponse.json({ error: "सदस्यता में दिक्कत आइल।" }, { status: 500 });
  }
}
