import { NextResponse } from "next/server";
import { logout } from "@payloadcms/next/auth";
import config from "@payload-config";

export async function POST() {
  try {
    await logout({ config });
  } catch {
    // ignore if already logged out
  }
  return NextResponse.json({ ok: true });
}
