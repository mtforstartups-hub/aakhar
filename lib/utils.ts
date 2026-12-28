import { randomUUID } from "node:crypto";
import type { PostFormat, TocItem } from "./types";

export function newId(): string {
  return randomUUID();
}

export function nowIso(): string {
  return new Date().toISOString();
}

/**
 * Generates URL-safe slugs preserving ASCII words and cleanly falling back
 * to a short unique suffix for pure Devanagari titles.
 */
export function slugify(input: string, fallbackPrefix = "item"): string {
  const ascii = input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\x00-\x7F]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);

  if (ascii.length >= 3) {
    return ascii;
  }
  return `${fallbackPrefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function estimateReadingTime(text: string): number {
  const words = text
    .replace(/[#*_`>[\]()]/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.round(words / 160));
}

export function formatBhojpuriDate(iso: string | null | undefined): string {
  if (!iso) return "";
  try {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return "";
    return new Intl.DateTimeFormat("hi-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(date);
  } catch {
    return iso.slice(0, 10);
  }
}

export function parseToc(tocJson: string | null | undefined): TocItem[] {
  if (!tocJson) return [];
  try {
    const parsed = JSON.parse(tocJson);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && typeof item.title === "string" && typeof item.page === "number")
      .map((item) => ({
        title: String(item.title),
        author: item.author ? String(item.author) : undefined,
        page: Math.max(1, Math.floor(Number(item.page))),
        section: item.section ? String(item.section) : undefined,
      }));
  } catch {
    return [];
  }
}

export function getFormatLabel(format: PostFormat | string): string {
  switch (format) {
    case "poetry":
      return "कविता / ग़ज़ल";
    case "story":
      return "कथा-कहानी";
    case "news":
      return "समाचार";
    default:
      return "लेख / ब्लॉग";
  }
}

export function mediaUrlFromKey(storageKey: string | null | undefined): string {
  if (!storageKey) return "";
  if (storageKey.startsWith("/") || storageKey.startsWith("http")) return storageKey;
  return `/api/media/${storageKey.replace(/^\/+/, "")}`;
}

export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}
