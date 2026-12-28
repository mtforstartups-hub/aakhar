import { NextResponse } from "next/server";
import { DriveAccessError, verifyMagazineDownloadToken } from "@/lib/gdrive";
import { resolveMagazinePdfBytes } from "@/lib/pdf";
import { getMagazineBySlug } from "@/lib/payload-queries";

async function handleDownload(
  req: Request,
  context: { params: Promise<{ slug: string }> },
  isHead: boolean
) {
  const { slug } = await context.params;
  const url = new URL(req.url);
  const token = url.searchParams.get("token") || "";

  const verified = verifyMagazineDownloadToken(token, slug);
  if (!verified.valid) {
    return NextResponse.json(
      { error: "अमान्य भा समाप्त डाउनलोड लिंक। कृपया फॉर्म फेर से भरीं।" },
      { status: 403 }
    );
  }

  const magazine = await getMagazineBySlug(slug);
  if (!magazine || magazine.status !== "published") {
    return NextResponse.json({ error: "ई-पत्रिका ना मिलल।" }, { status: 404 });
  }

  try {
    const pdfBytes = await resolveMagazinePdfBytes(magazine, true);
    if (!pdfBytes) {
      return NextResponse.json({ error: "PDF फाइल उपलब्ध नइखे।" }, { status: 404 });
    }

    const headers: Record<string, string> = {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${magazine.slug}.pdf"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Content-Length": String(pdfBytes.byteLength),
    };

    if (isHead) {
      return new NextResponse(null, { status: 200, headers });
    }

    return new NextResponse(new Uint8Array(pdfBytes), { status: 200, headers });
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
    console.error("Magazine download error:", err);
    return NextResponse.json({ error: "PDF डाउनलोड में दिक्कत आइल।" }, { status: 500 });
  }
}

export async function GET(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  return handleDownload(req, context, false);
}

export async function HEAD(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  return handleDownload(req, context, true);
}
