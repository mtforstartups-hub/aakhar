import { readFile } from "node:fs/promises";
import path from "node:path";
import { getPayload } from "payload";
import config from "../payload.config";

function parseCsv(content: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < content.length; i++) {
    const ch = content[i];
    const next = content[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else if (ch === "\r") {
      // ignore CR
    } else {
      cell += ch;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

function splitList(raw: string): string[] {
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function cleanDevanagariTitle(issueNoDeva: string, periodDeva: string, year: number, raw: string): string {
  const issue = issueNoDeva.trim();
  const period = periodDeva.trim();
  if (issue && period && year) {
    return `आखर — ${issue} (${period} ${year})`;
  }
  return raw
    .replace(/\s*[:_–-]\s*/g, " — ")
    .replace(/\s+/g, " ")
    .trim();
}

function buildSlug(srNo: number, issueNoEn: string, periodEn: string, year: number): string {
  if (srNo === 1) return "aakhar-march-april-2017";
  const slugPart = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  return `aakhar-${slugPart(issueNoEn)}-${slugPart(periodEn)}-${year}`;
}

function volumeForYear(year: number): string {
  if (year >= 2017) return "वर्ष: 3";
  if (year === 2016) return "वर्ष: 2";
  if (year === 2015) return "वर्ष: 1";
  return `वर्ष: ${year}`;
}

function toIsoDate(dateStr: string, srNo: number): string {
  const trimmed = dateStr.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return `${trimmed}T10:00:00.000Z`;
  }
  // Fallback deterministic descending date
  const base = new Date("2021-06-30T10:00:00.000Z").getTime();
  return new Date(base - srNo * 86400_000).toISOString();
}

async function seedMagazinesCsv() {
  const csvPath = path.resolve(
    process.cwd(),
    "brand/aakhar_magazine_entries - Aakhar Issues.csv"
  );
  const raw = await readFile(csvPath, "utf8");
  const rows = parseCsv(raw);

  // Rows 0 & 1 are title/source banners; Row 2 is column header; Data starts at Row 3
  const header = rows[2];
  if (!header || !header[0]?.includes("Sr. No.")) {
    throw new Error(`Unexpected CSV header at row 2: ${JSON.stringify(header)}`);
  }

  const colIdx = (name: string) => header.findIndex((h) => h.trim() === name);
  const iSr = colIdx("Sr. No.");
  const iTitleDeva = colIdx("Headline / Raw Title (Devanagari)");
  const iTitleEn = colIdx("Title (English / Transliterated)");
  const iIssueDeva = colIdx("Issue No. (Devanagari)");
  const iIssueEn = colIdx("Issue No. (English)");
  const iPeriodDeva = colIdx("Month / Period (Devanagari)");
  const iPeriodEn = colIdx("Month / Period (English)");
  const iYear = colIdx("Issue Year");
  const iEditors = colIdx("Editors (संपादन)");
  const iUploadDate = colIdx("Site Upload Date");
  const iCategories = colIdx("Categories");
  const iTags = colIdx("Tags");
  // Strictly use ONLY Google Drive URLs (ignore WordPress URLs)
  const iDrivePdf = colIdx("Google Drive PDF URL");
  const iDriveCover = colIdx("Google Drive Cover Image URL");

  console.log("📚 Seeding Aakhar magazines from CSV (Google Drive links only, skipping Sr. No. 23)...");
  const payload = await getPayload({ config });

  let created = 0;
  let updated = 0;
  let skipped = 0;

  for (const r of rows.slice(3)) {
    const srNo = Number(r[iSr]?.trim());
    if (!Number.isFinite(srNo) || srNo <= 0) continue;

    // Intentionally leave out Issue #23 so user can add it from /admin dashboard for testing
    if (srNo === 23) {
      console.log(`  ↷ Intentionally skipped Sr. No. ${srNo}: ${r[iTitleDeva]} (reserved for admin test)`);
      skipped++;
      continue;
    }

    const issueYear = Number(r[iYear]?.trim()) || 0;
    const issueNoDeva = (r[iIssueDeva] || "").trim();
    const issueNoEn = (r[iIssueEn] || "").trim();
    const periodDeva = (r[iPeriodDeva] || "").trim();
    const periodEn = (r[iPeriodEn] || "").trim();
    const editors = (r[iEditors] || "").trim();
    const categories = splitList(r[iCategories] || "");
    const tags = splitList(r[iTags] || "");
    const drivePdfUrl = (r[iDrivePdf] || "").trim();
    const driveCoverUrl = (r[iDriveCover] || "").trim();
    const publishedAt = toIsoDate(r[iUploadDate] || "", srNo);
    const slug = buildSlug(srNo, issueNoEn, periodEn, issueYear);
    const title = cleanDevanagariTitle(issueNoDeva, periodDeva, issueYear, r[iTitleDeva] || "");
    const subtitle = (r[iTitleEn] || "").trim();

    const existing = await payload.find({
      collection: "magazines",
      where: { slug: { equals: slug } },
      limit: 1,
      overrideAccess: true,
    });

    if (srNo === 1 && existing.docs[0]) {
      // Preserve existing flagship PDF, paywall setting, pageCount, previewPdfKey, TOC, description, publishedAt
      await payload.update({
        collection: "magazines",
        id: existing.docs[0].id,
        data: {
          issueYear,
          editors,
          categories,
          tags,
          drivePdfUrl,
          coverImageUrl: driveCoverUrl,
          displayMode: "auto",
        } as never,
        overrideAccess: true,
        context: { skipPdfProcess: true },
      });
      console.log(`  ↻ Updated flagship Sr. No. 1 (${slug})`);
      updated++;
      continue;
    }

    const isTopFlipbook = srNo <= 3;
    const description = isTopFlipbook
      ? `आखर भोजपुरी ई-पत्रिका के ${issueNoDeva} (${periodDeva} ${issueYear}) अंक। संपादन: ${editors}।`
      : `आखर भोजपुरी ई-पत्रिका (${periodDeva} ${issueYear}) — PDF डाउनलोड खातिर उपलब्ध।`;

    const docData = {
      title,
      slug,
      subtitle,
      volume: volumeForYear(issueYear),
      issueNumber: issueNoDeva,
      issuePeriod: `${periodDeva} ${issueYear}`.trim(),
      issueYear,
      editors,
      categories,
      tags,
      displayMode: "auto",
      description,
      coverImageUrl: driveCoverUrl,
      drivePdfUrl,
      isPaid: false,
      priceInr: 0,
      freePreviewPages: 5,
      status: "published",
      publishedAt,
    };

    if (existing.docs[0]) {
      await payload.update({
        collection: "magazines",
        id: existing.docs[0].id,
        data: docData as never,
        overrideAccess: true,
        context: { skipPdfProcess: true },
      });
      updated++;
    } else {
      await payload.create({
        collection: "magazines",
        data: docData as never,
        overrideAccess: true,
        context: { skipPdfProcess: true },
      });
      created++;
    }
  }

  console.log(`✅ Done! Created: ${created}, Updated: ${updated}, Skipped: ${skipped}`);
}

seedMagazinesCsv()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("CSV seed failed:", err);
    process.exit(1);
  });
