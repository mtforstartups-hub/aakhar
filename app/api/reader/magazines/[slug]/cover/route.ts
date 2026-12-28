import { NextResponse } from "next/server";
import { DriveAccessError, getOrCacheDriveCoverWebp } from "@/lib/gdrive";
import { getMagazineBySlug } from "@/lib/payload-queries";

export async function GET(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const magazine = await getMagazineBySlug(slug);
  if (!magazine || magazine.status !== "published" || !magazine.driveCoverUrl) {
    return NextResponse.json(
      { error: "Cover image not found" },
      { status: 404, headers: { "Cache-Control": "no-store" } }
    );
  }

  const url = new URL(req.url);
  const wParam = url.searchParams.get("w");
  const width: 480 | 800 = wParam === "480" ? 480 : 800;

  try {
    const webpBuf = await getOrCacheDriveCoverWebp(magazine.driveCoverUrl, width);
    return new NextResponse(new Uint8Array(webpBuf), {
      status: 200,
      headers: {
        "Content-Type": "image/webp",
        "Content-Length": String(webpBuf.byteLength),
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    if (err instanceof DriveAccessError && err.code === "PRIVATE_OR_RESTRICTED") {
      return NextResponse.json(
        { error: err.message, code: "DRIVE_PRIVATE" },
        { status: 403, headers: { "Cache-Control": "no-store" } }
      );
    }
    console.error(`Drive cover cache failed for ${slug}:`, err);
    return NextResponse.json(
      { error: "Failed to load cover image" },
      { status: 502, headers: { "Cache-Control": "no-store" } }
    );
  }
}
