import { NextResponse } from "next/server";
import { login } from "@payloadcms/next/auth";
import config from "@payload-config";
import { getPayloadClient } from "@/lib/payload-queries";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const name = String(body?.name || "").trim();
    const email = String(body?.email || "").trim().toLowerCase();
    const password = String(body?.password || "");

    if (name.length < 2) {
      return NextResponse.json({ error: "कृपया आपन पूरा नाव लिखीं।" }, { status: 400 });
    }
    if (!email || !email.includes("@")) {
      return NextResponse.json({ error: "सही ईमेल पता डालीं।" }, { status: 400 });
    }
    if (password.length < 6) {
      return NextResponse.json(
        { error: "पासवर्ड कम से कम 6 अक्षर के होखे के चाहीं।" },
        { status: 400 }
      );
    }

    const payload = await getPayloadClient();
    const existing = await payload.find({
      collection: "users",
      where: { email: { equals: email } },
      limit: 1,
      overrideAccess: true,
    });

    if (existing.docs.length > 0) {
      return NextResponse.json(
        { error: "ई ईमेल पहिले से पंजीकृत बा। लॉगिन करीं।" },
        { status: 409 }
      );
    }

    await payload.create({
      collection: "users",
      data: {
        name,
        email,
        password,
        role: "reader",
      },
      overrideAccess: true,
    });

    const result = await login({
      collection: "users",
      config,
      email,
      password,
    });

    const user = result.user as unknown as Record<string, unknown>;
    return NextResponse.json(
      {
        user: {
          id: String(user.id),
          name: String(user.name || name),
          email: String(user.email || email),
          role: "reader",
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json({ error: "पंजीकरण में समस्या आइल।" }, { status: 500 });
  }
}
