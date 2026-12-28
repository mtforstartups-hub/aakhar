import { readFile } from "node:fs/promises";
import path from "node:path";
import { PDFDocument } from "pdf-lib";
import { DriveAccessError, fetchDrivePdfBytes } from "./gdrive";
import { getPayloadClient } from "./payload-queries";
import { readPrivateFile, savePrivateFile } from "./storage";
import type { MagazineRow } from "./types";

export interface ProcessedPdfResult {
  pageCount: number;
  previewPageCount: number;
  previewBytes: Uint8Array;
}

/**
 * Pure-JS PDF processor using pdf-lib.
 * Extracts the exact page count and physically builds a trimmed preview PDF
 * so locked pages are NEVER transmitted to unauthorized readers.
 */
export async function processMagazinePdf(
  fullPdfBytes: Uint8Array | Buffer,
  freePreviewPages: number
): Promise<ProcessedPdfResult> {
  const srcDoc = await PDFDocument.load(fullPdfBytes, { ignoreEncryption: true });
  const pageCount = srcDoc.getPageCount();
  const safePreviewCount = Math.max(1, Math.min(pageCount, Math.floor(freePreviewPages || 1)));

  const previewDoc = await PDFDocument.create();
  const pageIndices = Array.from({ length: safePreviewCount }, (_, i) => i);
  const copiedPages = await previewDoc.copyPages(srcDoc, pageIndices);
  for (const page of copiedPages) {
    previewDoc.addPage(page);
  }

  const previewBytes = await previewDoc.save();
  return {
    pageCount,
    previewPageCount: safePreviewCount,
    previewBytes,
  };
}

export async function rebuildPreviewPdf(
  fullPdfKey: string,
  previewPdfKey: string,
  freePreviewPages: number
): Promise<{ pageCount: number; previewPageCount: number }> {
  const fullBytes = await readPrivateFile(fullPdfKey);
  const result = await processMagazinePdf(fullBytes, freePreviewPages);
  await savePrivateFile(previewPdfKey, result.previewBytes);
  return {
    pageCount: result.pageCount,
    previewPageCount: result.previewPageCount,
  };
}

/**
 * Resolves full or preview PDF bytes for either an uploaded local MagazineFile
 * or a Google Drive PDF link (cached privately on disk on first access).
 */
export async function resolveMagazinePdfBytes(
  magazine: MagazineRow,
  wantFull: boolean
): Promise<Buffer | null> {
  if (magazine.fullPdfKey) {
    if (wantFull) {
      const fullPath = path.resolve(
        /*turbopackIgnore: true*/ process.cwd(),
        process.env.STORAGE_ROOT || "./storage",
        "private",
        "magazine-pdfs",
        magazine.fullPdfKey
      );
      return readFile(fullPath);
    }
    if (!magazine.previewPdfKey) return null;
    return readPrivateFile(magazine.previewPdfKey);
  }

  if (!magazine.drivePdfUrl) {
    return null;
  }

  const cacheKey = `drive-cache/${magazine.id}.pdf`;
  const previewKey = `previews/${magazine.id}-preview.pdf`;

  let fullBytes: Buffer | null = null;
  try {
    fullBytes = await readPrivateFile(cacheKey);
  } catch {
    fullBytes = null;
  }

  if (!fullBytes) {
    fullBytes = await fetchDrivePdfBytes(magazine.drivePdfUrl);
    await savePrivateFile(cacheKey, fullBytes);
  }

  if (wantFull) {
    if (magazine.pageCount <= 1) {
      try {
        const processed = await processMagazinePdf(fullBytes, magazine.freePreviewPages);
        await savePrivateFile(previewKey, processed.previewBytes);
        const payload = await getPayloadClient();
        await payload.update({
          collection: "magazines",
          id: magazine.id,
          data: {
            pageCount: processed.pageCount,
            freePreviewPages: processed.previewPageCount,
            previewPdfKey: previewKey,
          },
          overrideAccess: true,
          context: { skipPdfProcess: true },
        });
      } catch {
        // Non-fatal metadata refresh
      }
    }
    return fullBytes;
  }

  // Preview requested for Drive-backed paid magazine
  try {
    return await readPrivateFile(previewKey);
  } catch {
    const processed = await processMagazinePdf(fullBytes, magazine.freePreviewPages);
    await savePrivateFile(previewKey, processed.previewBytes);
    try {
      const payload = await getPayloadClient();
      await payload.update({
        collection: "magazines",
        id: magazine.id,
        data: {
          pageCount: processed.pageCount,
          freePreviewPages: processed.previewPageCount,
          previewPdfKey: previewKey,
        },
        overrideAccess: true,
        context: { skipPdfProcess: true },
      });
    } catch {
      // Non-fatal metadata refresh
    }
    return Buffer.from(processed.previewBytes);
  }
}

export { DriveAccessError };
