import { NextResponse } from "next/server";
import { login } from "@payloadcms/next/auth";
import config from "@payload-config";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = String(body?.email || "").trim().toLowerCase();
    const password = String(body?.password || "");

    if (!email || !password) {
      return NextResponse.json(
        { error: "ईमेल आ पासवर्ड दूनों जरूरी बा।" },
        { status: 400 }
      );
    }

    const result = await login({
      collection: "users",
      config,
      email,
      password,
    });

    const user = result.user as unknown as Record<string, unknown>;
    return NextResponse.json({
      user: {
        id: String(user.id),
        name: String(user.name || ""),
        email: String(user.email || ""),
        role: String(user.role || "reader"),
      },
    });
  } catch {
    return NextResponse.json(
      { error: "गलत ईमेल भा पासवर्ड। (Invalid email or password.)" },
      { status: 401 }
    );
  }
}
