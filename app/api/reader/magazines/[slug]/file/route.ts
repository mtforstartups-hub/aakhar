import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import {
  getCurrentUser,
  getMagazineBySlug,
  userHasMagazineAccess,
} from "@/lib/payload-queries";
import { readPrivateFile } from "@/lib/storage";

export async function GET(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const magazine = await getMagazineBySlug(slug);
  if (!magazine) {
    return NextResponse.json({ error: "Magazine not found" }, { status: 404 });
  }

  const user = await getCurrentUser(req.headers);
  const hasFullAccess = await userHasMagazineAccess(user?.id, user?.role, magazine);

  try {
    let pdfBytes: Buffer;

    if (hasFullAccess) {
      if (!magazine.fullPdfKey) {
        return NextResponse.json({ error: "Full PDF unavailable" }, { status: 404 });
      }
      const fullPath = path.resolve(
        process.cwd(),
        process.env.STORAGE_ROOT || "./storage",
        "private",
        "magazine-pdfs",
        magazine.fullPdfKey
      );
      pdfBytes = await readFile(fullPath);
    } else {
      if (!magazine.previewPdfKey) {
        return NextResponse.json({ error: "Preview PDF unavailable" }, { status: 404 });
      }
      // Server-side paywall invariant:
      // Locked readers physically ONLY receive the pre-trimmed preview PDF bytes.
      pdfBytes = await readPrivateFile(magazine.previewPdfKey);
    }

    return new NextResponse(new Uint8Array(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${magazine.slug}${hasFullAccess ? "" : "-preview"}.pdf"`,
        "Cache-Control": hasFullAccess ? "private, no-store" : "public, max-age=300",
        "X-Aakhar-Access": hasFullAccess ? "full" : "preview",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    console.error("PDF stream error:", err);
    return NextResponse.json({ error: "PDF file unavailable" }, { status: 500 });
  }
}
