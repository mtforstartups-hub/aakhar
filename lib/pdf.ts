import { PDFDocument } from "pdf-lib";
import { readPrivateFile, savePrivateFile } from "./storage";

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
