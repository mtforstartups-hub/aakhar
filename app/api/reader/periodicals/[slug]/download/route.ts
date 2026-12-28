import { NextResponse } from "next/server";
import {
  DriveAccessError,
  extractDriveFileId,
  fetchDrivePdfBytes,
  verifyMagazineDownloadToken,
} from "@/lib/gdrive";
import { getPeriodicalBySlug } from "@/lib/payload-queries";
import { readPrivateFile, savePrivateFile } from "@/lib/storage";

async function handlePeriodicalDownload(
  req: Request,
  context: { params: Promise<{ slug: string }> },
  isHead: boolean
) {
  const { slug } = await context.params;
  const url = new URL(req.url);
  const token = url.searchParams.get("token") || "";

  const verified = verifyMagazineDownloadToken(token, `periodical:${slug}`);
  if (!verified.valid) {
    return NextResponse.json(
      { error: "अमान्य भा समाप्त डाउनलोड लिंक। कृपया फॉर्म फेर से भरीं।" },
      { status: 403 }
    );
  }

  const periodical = await getPeriodicalBySlug(slug);
  if (!periodical || periodical.status !== "published" || !periodical.pdfUrl) {
    return NextResponse.json({ error: "पत्रिका PDF उपलब्ध नइखे।" }, { status: 404 });
  }

  // Future-ready Google Drive branch
  if (extractDriveFileId(periodical.pdfUrl)) {
    const cacheKey = `drive-cache/periodical-${periodical.id}.pdf`;
    try {
      let pdfBytes: Buffer | null = null;
      try {
        pdfBytes = await readPrivateFile(cacheKey);
      } catch {
        pdfBytes = null;
      }

      if (!pdfBytes) {
        pdfBytes = await fetchDrivePdfBytes(periodical.pdfUrl);
        await savePrivateFile(cacheKey, pdfBytes);
      }

      const headers: Record<string, string> = {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${periodical.slug}.pdf"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
        "Content-Length": String(pdfBytes.byteLength),
      };
      return isHead
        ? new NextResponse(null, { status: 200, headers })
        : new NextResponse(new Uint8Array(pdfBytes), { status: 200, headers });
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
      console.error("Periodical Drive download error:", err);
      return NextResponse.json({ error: "PDF डाउनलोड में दिक्कत आइल।" }, { status: 500 });
    }
  }

  // Direct WP HTTPS PDF streaming (zero buffering of large files in server RAM)
  try {
    const upstream = await fetch(periodical.pdfUrl, {
      method: isHead ? "HEAD" : "GET",
      redirect: "follow",
      headers: {
        "User-Agent":
          "Mozilla/5.0 (compatible; AakharBhojpuriBot/1.0; +https://aakhar.co.in)",
      },
    });

    if (!upstream.ok) {
      return NextResponse.json(
        { error: "PDF फाइल अभी स्रोत सर्वर पर उपलब्ध नइखे।" },
        { status: 502 }
      );
    }

    const headers: Record<string, string> = {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${periodical.slug}.pdf"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    };
    const contentLength = upstream.headers.get("content-length");
    if (contentLength) {
      headers["Content-Length"] = contentLength;
    }

    if (isHead || !upstream.body) {
      return new NextResponse(null, { status: 200, headers });
    }

    return new NextResponse(upstream.body, { status: 200, headers });
  } catch (err) {
    console.error("Periodical WP PDF stream error:", err);
    return NextResponse.json({ error: "PDF डाउनलोड में दिक्कत आइल।" }, { status: 502 });
  }
}

export async function GET(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  return handlePeriodicalDownload(req, context, false);
}

export async function HEAD(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  return handlePeriodicalDownload(req, context, true);
}
