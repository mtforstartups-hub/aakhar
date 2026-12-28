import { mkdir, readFile, writeFile, unlink } from "node:fs/promises";
import path from "node:path";

const STORAGE_ROOT = path.resolve(
  /*turbopackIgnore: true*/ process.cwd(),
  process.env.STORAGE_ROOT || "./storage"
);
const PUBLIC_ROOT = path.join(STORAGE_ROOT, "public", "uploads");
const PRIVATE_ROOT = path.join(STORAGE_ROOT, "private");

function resolveSafe(baseDir: string, relativeKey: string): string {
  const cleaned = relativeKey.replace(/^\/+/, "").replace(/\\/g, "/");
  if (!cleaned || cleaned.includes("..") || path.isAbsolute(cleaned)) {
    throw new Error("Invalid storage key");
  }
  const resolved = path.resolve(baseDir, cleaned);
  if (!resolved.startsWith(baseDir + path.sep)) {
    throw new Error("Storage path traversal blocked");
  }
  return resolved;
}

export async function savePublicFile(subpath: string, data: Buffer | Uint8Array): Promise<string> {
  const target = resolveSafe(PUBLIC_ROOT, subpath);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, data);
  return subpath.replace(/^\/+/, "").replace(/\\/g, "/");
}

export async function readPublicFile(storageKey: string): Promise<Buffer> {
  const target = resolveSafe(PUBLIC_ROOT, storageKey);
  return readFile(target);
}

export async function deletePublicFile(storageKey: string): Promise<void> {
  try {
    const target = resolveSafe(PUBLIC_ROOT, storageKey);
    await unlink(target);
  } catch {
    // ignore missing file
  }
}

export async function savePrivateFile(subpath: string, data: Buffer | Uint8Array): Promise<string> {
  const target = resolveSafe(PRIVATE_ROOT, subpath);
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, data);
  return subpath.replace(/^\/+/, "").replace(/\\/g, "/");
}

export async function readPrivateFile(storageKey: string): Promise<Buffer> {
  const target = resolveSafe(PRIVATE_ROOT, storageKey);
  return readFile(target);
}

export async function deletePrivateFile(storageKey: string): Promise<void> {
  try {
    const target = resolveSafe(PRIVATE_ROOT, storageKey);
    await unlink(target);
  } catch {
    // ignore missing file
  }
}

export function getPublicUploadsRoot(): string {
  return PUBLIC_ROOT;
}

export function getPrivateRoot(): string {
  return PRIVATE_ROOT;
}
