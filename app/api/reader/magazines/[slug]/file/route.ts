import { NextResponse } from "next/server";
import { DriveAccessError } from "@/lib/gdrive";
import { resolveMagazinePdfBytes } from "@/lib/pdf";
import {
  getCurrentUser,
  getMagazineBySlug,
  userHasMagazineAccess,
} from "@/lib/payload-queries";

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
    // Server-side paywall invariant:
    // Locked readers physically ONLY receive the pre-trimmed preview PDF bytes.
    const pdfBytes = await resolveMagazinePdfBytes(magazine, hasFullAccess);
    if (!pdfBytes) {
      return NextResponse.json(
        { error: hasFullAccess ? "Full PDF unavailable" : "Preview PDF unavailable" },
        { status: 404 }
      );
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
    if (err instanceof DriveAccessError && err.code === "PRIVATE_OR_RESTRICTED") {
      return NextResponse.json(
        {
          error:
            "ई पीडीएफ गूगल ड्राइव पर अभी पब्लिक नइखे। कृपया ड्राइव फोल्डर के 'Anyone with the link' सेट करीं।",
          code: "DRIVE_PRIVATE",
        },
        { status: 403 }
      );
    }
    console.error("PDF stream error:", err);
    return NextResponse.json({ error: "PDF file unavailable" }, { status: 500 });
  }
}
