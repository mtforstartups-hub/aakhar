import crypto from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

export type DriveErrorCode = "PRIVATE_OR_RESTRICTED" | "INVALID_URL" | "FETCH_FAILED";

export class DriveAccessError extends Error {
  code: DriveErrorCode;
  constructor(code: DriveErrorCode, message: string) {
    super(message);
    this.name = "DriveAccessError";
    this.code = code;
  }
}

export function extractDriveFileId(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;

  const patterns = [
    /\/file\/d\/([a-zA-Z0-9_-]{10,})/,
    /[?&]id=([a-zA-Z0-9_-]{10,})/,
    /googleusercontent\.com\/d\/([a-zA-Z0-9_-]{10,})/,
  ];

  for (const pattern of patterns) {
    const match = trimmed.match(pattern);
    if (match?.[1]) return match[1];
  }
  return null;
}

export function resolveDriveCoverUrl(
  url: string | null | undefined,
  width = 800
): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;

  const id = extractDriveFileId(trimmed);
  if (id) {
    return `https://lh3.googleusercontent.com/d/${id}=w${width}`;
  }
  return trimmed;
}

export function getDriveDirectDownloadUrl(
  url: string | null | undefined
): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;

  const id = extractDriveFileId(trimmed);
  if (id) {
    return `https://drive.usercontent.google.com/download?id=${id}&export=download&confirm=t`;
  }
  return trimmed;
}

function isPdfBuffer(buf: Buffer, contentType: string | null): boolean {
  if (buf.byteLength >= 5 && buf.subarray(0, 5).toString("latin1") === "%PDF-") {
    return true;
  }
  return Boolean(contentType?.toLowerCase().includes("application/pdf") && buf.byteLength > 100);
}

function isSignInResponse(finalUrl: string, html: string): boolean {
  if (finalUrl.includes("accounts.google.com")) return true;
  const titleMatch = html.match(/<title>([^<]+)<\/title>/i);
  const title = titleMatch?.[1] || "";
  return /sign[\s-]?in/i.test(title);
}

function extractDownloadFormUrl(html: string): string | null {
  if (!html.includes("download-form") && !html.includes("confirm=")) {
    return null;
  }

  const formMatch = html.match(/<form[^>]*id=["']download-form["'][^>]*>([\s\S]*?)<\/form>/i);
  const scope = formMatch ? formMatch[1] : html;

  const params = new URLSearchParams();
  const inputRegex = /<input[^>]+type=["']hidden["'][^>]*>/gi;
  let match: RegExpExecArray | null;
  while ((match = inputRegex.exec(scope)) !== null) {
    const tag = match[0];
    const nameMatch = tag.match(/name=["']([^"']+)["']/i);
    const valMatch = tag.match(/value=["']([^"']*)["']/i);
    if (nameMatch?.[1] && ["id", "export", "confirm", "uuid"].includes(nameMatch[1])) {
      params.set(nameMatch[1], valMatch?.[1] ?? "");
    }
  }

  if (!params.has("id")) return null;
  if (!params.has("export")) params.set("export", "download");
  if (!params.has("confirm")) params.set("confirm", "t");
  return `https://drive.usercontent.google.com/download?${params.toString()}`;
}

export async function fetchDrivePdfBytes(driveUrl: string): Promise<Buffer> {
  const fileId = extractDriveFileId(driveUrl);
  if (!fileId) {
    throw new DriveAccessError(
      "INVALID_URL",
      "Invalid Google Drive PDF URL — could not extract file ID."
    );
  }

  const initialUrl = `https://drive.usercontent.google.com/download?id=${fileId}&export=download&confirm=t`;
  const headers = {
    "User-Agent":
      "Mozilla/5.0 (compatible; AakharBhojpuriBot/1.0; +https://aakhar.co.in)",
  };

  let res: Response;
  try {
    res = await fetch(initialUrl, { redirect: "follow", headers });
  } catch (err) {
    throw new DriveAccessError(
      "FETCH_FAILED",
      `Failed to fetch PDF from Google Drive: ${err instanceof Error ? err.message : String(err)}`
    );
  }

  let buf = Buffer.from(await res.arrayBuffer());
  let contentType = res.headers.get("content-type");

  if (isPdfBuffer(buf, contentType)) {
    return buf;
  }

  const html = buf.toString("utf8");
  if (isSignInResponse(res.url, html)) {
    throw new DriveAccessError(
      "PRIVATE_OR_RESTRICTED",
      "Google Drive file is private/restricted. Set folder sharing to 'Anyone with the link → Viewer'."
    );
  }

  const retryUrl = extractDownloadFormUrl(html);
  if (retryUrl) {
    const retryRes = await fetch(retryUrl, { redirect: "follow", headers });
    buf = Buffer.from(await retryRes.arrayBuffer());
    contentType = retryRes.headers.get("content-type");

    if (isPdfBuffer(buf, contentType)) {
      return buf;
    }

    const retryHtml = buf.toString("utf8");
    if (isSignInResponse(retryRes.url, retryHtml)) {
      throw new DriveAccessError(
        "PRIVATE_OR_RESTRICTED",
        "Google Drive file is private/restricted. Set folder sharing to 'Anyone with the link → Viewer'."
      );
    }
  }

  throw new DriveAccessError(
    "FETCH_FAILED",
    `Google Drive did not return a valid PDF (HTTP ${res.status}, Content-Type: ${contentType || "unknown"}).`
  );
}

function getSigningSecret(): string {
  return process.env.PAYLOAD_SECRET || "aakhar-dev-payload-secret-change-in-prod";
}

function base64UrlEncode(input: string): string {
  return Buffer.from(input, "utf8").toString("base64url");
}

function base64UrlDecode(input: string): string {
  return Buffer.from(input, "base64url").toString("utf8");
}

export function signMagazineDownloadToken(
  leadId: string,
  slug: string,
  ttlMs = 24 * 60 * 60 * 1000
): string {
  const payload = JSON.stringify({
    leadId,
    slug,
    exp: Date.now() + ttlMs,
  });
  const encoded = base64UrlEncode(payload);
  const sig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyMagazineDownloadToken(
  token: string,
  expectedSlug: string
): { valid: boolean; leadId?: string } {
  if (!token || !token.includes(".")) return { valid: false };
  const [encoded, providedSig] = token.split(".");
  if (!encoded || !providedSig) return { valid: false };

  const expectedSig = crypto
    .createHmac("sha256", getSigningSecret())
    .update(encoded)
    .digest("base64url");

  const a = Buffer.from(providedSig, "utf8");
  const b = Buffer.from(expectedSig, "utf8");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { valid: false };
  }

  try {
    const parsed = JSON.parse(base64UrlDecode(encoded)) as {
      leadId?: string;
      slug?: string;
      exp?: number;
    };
    if (!parsed.slug || parsed.slug !== expectedSlug) return { valid: false };
    if (!parsed.exp || Date.now() > parsed.exp) return { valid: false };
    return { valid: true, leadId: parsed.leadId ? String(parsed.leadId) : undefined };
  } catch {
    return { valid: false };
  }
}

export function getDriveCoverCachePath(fileId: string, width: 480 | 800): string {
  const safeId = fileId.replace(/[^a-zA-Z0-9_-]/g, "");
  return path.resolve(
    /*turbopackIgnore: true*/ process.cwd(),
    process.env.STORAGE_ROOT || "./storage",
    "media",
    "drive-covers",
    `${safeId}-w${width}.webp`
  );
}

const MAX_CONCURRENT_COVER_FETCHES = 2;
let activeCoverFetches = 0;
const coverFetchWaiters: Array<() => void> = [];
const inFlightCovers = new Map<string, Promise<Buffer>>();

async function withCoverFetchSlot<T>(task: () => Promise<T>): Promise<T> {
  if (activeCoverFetches >= MAX_CONCURRENT_COVER_FETCHES) {
    await new Promise<void>((resolve) => coverFetchWaiters.push(resolve));
  }
  activeCoverFetches++;
  try {
    return await task();
  } finally {
    activeCoverFetches--;
    const next = coverFetchWaiters.shift();
    if (next) next();
  }
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchCoverBytesFromDrive(fileId: string, width: 480 | 800): Promise<Buffer> {
  const candidates = [
    `https://lh3.googleusercontent.com/d/${fileId}=w${width}`,
    `https://drive.google.com/thumbnail?id=${fileId}&sz=w${width}`,
    `https://drive.usercontent.google.com/download?id=${fileId}&export=download&confirm=t`,
  ];
  const headers = {
    "User-Agent":
      "Mozilla/5.0 (compatible; AakharBhojpuriBot/1.0; +https://aakhar.co.in)",
  };
  const backoffs = [0, 600, 1500];
  let lastError = "Failed to fetch cover image from Google Drive.";

  for (const url of candidates) {
    for (let attempt = 0; attempt < backoffs.length; attempt++) {
      if (backoffs[attempt] > 0) await sleep(backoffs[attempt]);

      let res: Response;
      try {
        res = await fetch(url, { redirect: "follow", headers });
      } catch (err) {
        lastError = err instanceof Error ? err.message : String(err);
        continue;
      }

      if (res.status === 429 || res.status >= 500) {
        lastError = `Google Drive returned HTTP ${res.status} for ${url}`;
        continue;
      }

      const rawBuf = Buffer.from(await res.arrayBuffer());
      const contentType = (res.headers.get("content-type") || "").toLowerCase();

      if (contentType.startsWith("image/")) {
        return rawBuf;
      }

      const maybeHtml = rawBuf.subarray(0, 4096).toString("utf8");
      if (isSignInResponse(res.url, maybeHtml)) {
        throw new DriveAccessError(
          "PRIVATE_OR_RESTRICTED",
          "Google Drive cover image is private/restricted. Set folder sharing to 'Anyone with the link → Viewer'."
        );
      }

      // Some endpoints omit or mislabel image MIME types — verify with sharp
      try {
        await sharp(rawBuf).metadata();
        return rawBuf;
      } catch {
        lastError = `Non-image response (HTTP ${res.status}, Content-Type: ${contentType || "unknown"})`;
        break;
      }
    }
  }

  throw new DriveAccessError("FETCH_FAILED", lastError);
}

export async function getOrCacheDriveCoverWebp(
  driveUrlOrId: string,
  width: 480 | 800 = 800
): Promise<Buffer> {
  const fileId = /^[a-zA-Z0-9_-]{10,120}$/.test(driveUrlOrId.trim())
    ? driveUrlOrId.trim()
    : extractDriveFileId(driveUrlOrId);

  if (!fileId) {
    throw new DriveAccessError(
      "INVALID_URL",
      "Invalid Google Drive cover URL — could not extract file ID."
    );
  }

  const cachePath = getDriveCoverCachePath(fileId, width);

  // Fast path: already cached on disk
  try {
    return await readFile(cachePath);
  } catch {
    // Cache miss — fetch & optimize below
  }

  const inFlightKey = `${fileId}:${width}`;
  const existingPromise = inFlightCovers.get(inFlightKey);
  if (existingPromise) {
    return existingPromise;
  }

  const work = withCoverFetchSlot(async () => {
    // Re-check cache in case a queued sibling already wrote it
    try {
      return await readFile(cachePath);
    } catch {
      // proceed
    }

    const rawBuf = await fetchCoverBytesFromDrive(fileId, width);
    const webpBuf = await sharp(rawBuf)
      .rotate()
      .resize({ width, withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();

    await mkdir(path.dirname(cachePath), { recursive: true });
    await writeFile(cachePath, webpBuf);
    return webpBuf;
  }).finally(() => {
    inFlightCovers.delete(inFlightKey);
  });

  inFlightCovers.set(inFlightKey, work);
  return work;
}
