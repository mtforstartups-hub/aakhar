import { readFile } from "node:fs/promises";
import path from "node:path";
import { inflateRawSync } from "node:zlib";
import { getPayload } from "payload";
import config from "../payload.config";
import { slugify } from "../lib/utils";

/** Minimal zero-dependency ZIP entry reader using node:zlib */
function readZipEntries(buf: Buffer): Map<string, Buffer> {
  const entries = new Map<string, Buffer>();
  // Locate End of Central Directory (EOCD) signature 0x06054b50
  let eocdOffset = -1;
  const minOffset = Math.max(0, buf.length - 65557);
  for (let i = buf.length - 22; i >= minOffset; i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) throw new Error("Invalid XLSX/ZIP archive (EOCD not found)");

  const totalEntries = buf.readUInt16LE(eocdOffset + 10);
  const cdOffset = buf.readUInt32LE(eocdOffset + 16);

  let pos = cdOffset;
  for (let i = 0; i < totalEntries; i++) {
    if (buf.readUInt32LE(pos) !== 0x02014b50) {
      throw new Error("Invalid ZIP central directory header");
    }
    const method = buf.readUInt16LE(pos + 10);
    const compSize = buf.readUInt32LE(pos + 20);
    const nameLen = buf.readUInt16LE(pos + 28);
    const extraLen = buf.readUInt16LE(pos + 30);
    const commentLen = buf.readUInt16LE(pos + 32);
    const localOffset = buf.readUInt32LE(pos + 42);
    const name = buf.subarray(pos + 46, pos + 46 + nameLen).toString("utf8");
    pos += 46 + nameLen + extraLen + commentLen;

    if (name !== "xl/sharedStrings.xml" && name !== "xl/worksheets/sheet2.xml") {
      continue;
    }

    if (buf.readUInt32LE(localOffset) !== 0x04034b50) {
      throw new Error(`Invalid local file header for ${name}`);
    }
    const lhNameLen = buf.readUInt16LE(localOffset + 26);
    const lhExtraLen = buf.readUInt16LE(localOffset + 28);
    const dataStart = localOffset + 30 + lhNameLen + lhExtraLen;
    const compData = buf.subarray(dataStart, dataStart + compSize);

    if (method === 0) {
      entries.set(name, compData);
    } else if (method === 8) {
      entries.set(name, inflateRawSync(compData));
    } else {
      throw new Error(`Unsupported ZIP compression method ${method} for ${name}`);
    }
  }
  return entries;
}

function decodeXmlEntities(s: string): string {
  return s
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");
}

function stripTagsAndDecode(xmlFragment: string): string {
  const withoutTags = xmlFragment.replace(/<[^>]+>/g, "");
  return decodeXmlEntities(withoutTags);
}

function parseSharedStrings(xml: string): string[] {
  const result: string[] = [];
  const siRegex = /<si\b[^>]*>([\s\S]*?)<\/si>/g;
  let m: RegExpExecArray | null;
  while ((m = siRegex.exec(xml)) !== null) {
    const inner = m[1];
    const tParts: string[] = [];
    const tRegex = /<t\b[^>]*>([\s\S]*?)<\/t>/g;
    let tm: RegExpExecArray | null;
    while ((tm = tRegex.exec(inner)) !== null) {
      tParts.push(decodeXmlEntities(tm[1]));
    }
    result.push(tParts.join(""));
  }
  return result;
}

function parseSheetRows(xml: string, sharedStrings: string[]): Map<string, string>[] {
  const rows: Map<string, string>[] = [];
  const rowRegex = /<row\b[^>]*\br="(\d+)"[^>]*>([\s\S]*?)<\/row>/g;
  let rm: RegExpExecArray | null;
  while ((rm = rowRegex.exec(xml)) !== null) {
    const rowNum = Number(rm[1]);
    if (rowNum <= 3) continue; // skip banner, source, and header rows
    const rowXml = rm[2];
    const cells = new Map<string, string>();
    const cellRegex = /<c\b([^>]*)>([\s\S]*?)<\/c>/g;
    let cm: RegExpExecArray | null;
    while ((cm = cellRegex.exec(rowXml)) !== null) {
      const attrs = cm[1];
      const body = cm[2];
      const refMatch = attrs.match(/\br="([A-Z]+)\d+"/);
      if (!refMatch) continue;
      const col = refMatch[1];
      const typeMatch = attrs.match(/\bt="([^"]+)"/);
      const cellType = typeMatch ? typeMatch[1] : "";

      if (cellType === "s") {
        const vMatch = body.match(/<v[^>]*>([\s\S]*?)<\/v>/);
        const idx = vMatch ? Number(vMatch[1].trim()) : -1;
        cells.set(col, idx >= 0 && idx < sharedStrings.length ? sharedStrings[idx] : "");
      } else if (cellType === "inlineStr") {
        cells.set(col, stripTagsAndDecode(body));
      } else {
        const vMatch = body.match(/<v[^>]*>([\s\S]*?)<\/v>/);
        cells.set(col, vMatch ? decodeXmlEntities(vMatch[1]) : "");
      }
    }
    rows.push(cells);
  }
  return rows;
}

function cleanText(raw: string): string {
  return raw
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function cleanAuthorCredit(raw: string): string {
  return cleanText(raw).replace(/\s*_\s*/g, " : ").replace(/:\s*:/g, ":");
}

function splitList(raw: string): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of raw.split(",")) {
    const val = cleanText(part);
    if (!val || seen.has(val)) continue;
    seen.add(val);
    out.push(val);
  }
  return out;
}

function normalizeWpUrl(url: string): string {
  const trimmed = cleanText(url);
  if (trimmed.startsWith("http://bhojpurisahityangan.com/")) {
    return trimmed.replace("http://", "https://");
  }
  return trimmed;
}

function toIsoDate(dateStr: string, srNo: number): string {
  const trimmed = cleanText(dateStr);
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return `${trimmed}T10:00:00.000Z`;
  }
  const base = new Date("2026-12-24T10:00:00.000Z").getTime();
  return new Date(base - srNo * 86400_000).toISOString();
}

async function seedBooksXlsx() {
  const xlsxPath = path.resolve(process.cwd(), "brand/bhojpuri_sahityangan_books.xlsx");
  console.log("📖 Reading PDF books from brand/bhojpuri_sahityangan_books.xlsx (Sheet 2: Books)...");
  const buf = await readFile(xlsxPath);
  const entries = readZipEntries(buf);
  const ssXml = entries.get("xl/sharedStrings.xml")?.toString("utf8");
  const s2Xml = entries.get("xl/worksheets/sheet2.xml")?.toString("utf8");
  if (!ssXml || !s2Xml) {
    throw new Error("Could not find sharedStrings.xml or sheet2.xml in workbook");
  }

  const sharedStrings = parseSharedStrings(ssXml);
  const rows = parseSheetRows(s2Xml, sharedStrings);

  // Strict filter: ONLY PDF rows ending in .pdf (exclude all HTML Flipbook rows)
  const pdfRows = rows.filter((cells) => {
    const format = cleanText(cells.get("J") || "");
    const pdfUrl = cleanText(cells.get("L") || "");
    return format === "PDF" && /\.pdf(\?|$)/i.test(pdfUrl);
  });

  console.log(`Found ${pdfRows.length} PDF books (skipped ${rows.length - pdfRows.length} HTML/non-PDF rows).`);
  if (pdfRows.length !== 38) {
    throw new Error(`Expected 38 PDF books, found ${pdfRows.length}`);
  }

  const payload = await getPayload({ config });
  const usedSlugs = new Set<string>();
  let created = 0;
  let updated = 0;

  for (const cells of pdfRows) {
    const srNo = Number(cleanText(cells.get("A") || "")) || 0;
    const title = cleanText(cells.get("B") || "");
    const subtitle = cleanText(cells.get("C") || "");
    const authorCredit = cleanAuthorCredit(cells.get("D") || "");
    const genre = cleanText(cells.get("E") || "");
    const uploadDate = cleanText(cells.get("F") || "");
    const uploadYear = Number(cleanText(cells.get("G") || "")) || null;
    const categories = splitList(cells.get("H") || "");
    const tags = splitList(cells.get("I") || "");
    const pdfUrl = normalizeWpUrl(cells.get("L") || "");
    const coverImageUrl = normalizeWpUrl(cells.get("M") || "");
    const publishedAt = toIsoDate(uploadDate, srNo);

    let slug = slugify(subtitle || title, `book-${srNo}`);
    if (usedSlugs.has(slug)) {
      slug = `${slug}-${srNo}`;
    }
    usedSlugs.add(slug);

    const docData = {
      title,
      slug,
      subtitle: subtitle || undefined,
      authorCredit: authorCredit || undefined,
      genre: genre || undefined,
      uploadYear: uploadYear || undefined,
      categories,
      tags,
      coverImageUrl: coverImageUrl || undefined,
      pdfUrl,
      status: "published",
      publishedAt,
    };

    const existing = await payload.find({
      collection: "books",
      where: { slug: { equals: slug } },
      limit: 1,
      overrideAccess: true,
    });

    if (existing.docs[0]) {
      await payload.update({
        collection: "books",
        id: existing.docs[0].id,
        data: docData as never,
        overrideAccess: true,
        context: { skipCoverCache: true },
      });
      updated++;
    } else {
      await payload.create({
        collection: "books",
        data: docData as never,
        overrideAccess: true,
        context: { skipCoverCache: true },
      });
      created++;
    }
  }

  console.log(`✅ Books import complete! Created: ${created}, Updated: ${updated}`);
}

seedBooksXlsx()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Books seed failed:", err);
    process.exit(1);
  });
