"use client";

import { useEffect, useState } from "react";
import { Bookmark, Check, Minus, Plus, Share2 } from "lucide-react";
import { RichText } from "@payloadcms/richtext-lexical/react";
import type { SerializedEditorState } from "@payloadcms/richtext-lexical/lexical";
import { ThemeToggle } from "./ThemeToggle";

interface ReadingRoomClientProps {
  postId: string;
  title: string;
  slug: string;
  isPoetry: boolean;
  initialBookmarked: boolean;
  isLoggedIn: boolean;
  lexicalContent?: SerializedEditorState | null;
  htmlContent: string;
  cardImage: string | null;
}

function hasLexicalChildren(state: SerializedEditorState | null | undefined): boolean {
  if (!state || typeof state !== "object") return false;
  const root = (state as { root?: { children?: unknown[] } }).root;
  return Boolean(root && Array.isArray(root.children) && root.children.length > 0);
}

export function ReadingRoomClient({
  postId,
  title,
  slug,
  isPoetry,
  initialBookmarked,
  isLoggedIn,
  lexicalContent,
  htmlContent,
  cardImage,
}: ReadingRoomClientProps) {
  const [fontScale, setFontScale] = useState(1);
  const [progress, setProgress] = useState(0);
  const [saved, setSaved] = useState(initialBookmarked);
  const [copied, setCopied] = useState(false);
  const [showCard, setShowCard] = useState(false);

  useEffect(() => {
    function onScroll() {
      const doc = document.documentElement;
      const total = doc.scrollHeight - doc.clientHeight;
      const pct = total > 0 ? Math.min(100, Math.max(0, (window.scrollY / total) * 100)) : 0;
      setProgress(pct);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  async function toggleBookmark() {
    if (!isLoggedIn) {
      window.location.href = `/login?next=${encodeURIComponent(`/read/${slug}`)}`;
      return;
    }
    try {
      const res = await fetch("/api/reader/bookmarks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ postId }),
      });
      if (res.ok) {
        const data = await res.json();
        setSaved(Boolean(data.saved));
      }
    } catch {
      // ignore transient error
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  }

  const baseSizeRem = isPoetry ? 1.3 : 1.2;
  const computedSize = `${(baseSizeRem * fontScale).toFixed(3)}rem`;
  const useLexical = hasLexicalChildren(lexicalContent);

  return (
    <>
      <div
        className="fixed top-0 left-0 h-[3px] bg-gerua z-50 transition-[width] duration-100"
        style={{ width: `${progress}%` }}
        aria-hidden="true"
      />

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border-subtle bg-surface px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-ink-muted mr-1">अक्षर आकार:</span>
          <button
            type="button"
            onClick={() => setFontScale((s) => Math.max(0.85, Number((s - 0.1).toFixed(2))))}
            aria-label="छोट अक्षर"
            className="rounded border border-border-strong bg-pure p-1.5 text-ink hover:border-gerua cursor-pointer"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <span className="text-xs font-semibold w-10 text-center tabular-nums text-ink">
            {Math.round(fontScale * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setFontScale((s) => Math.min(1.4, Number((s + 0.1).toFixed(2))))}
            aria-label="बड़ अक्षर"
            className="rounded border border-border-strong bg-pure p-1.5 text-ink hover:border-gerua cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <ThemeToggle compact />
          <button
            type="button"
            onClick={toggleBookmark}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
              saved
                ? "border-haldi bg-haldi/15 text-haldi"
                : "border-border-strong bg-pure text-ink-secondary hover:border-gerua hover:text-gerua"
            }`}
          >
            <Bookmark className={`h-3.5 w-3.5 ${saved ? "fill-current" : ""}`} />
            <span>{saved ? "सहेजल गइल" : "सहेजीं"}</span>
          </button>
          <button
            type="button"
            onClick={copyLink}
            className="inline-flex items-center gap-1.5 rounded-full border border-border-strong bg-pure px-3 py-1 text-xs font-medium text-ink-secondary hover:border-gerua hover:text-gerua cursor-pointer"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-success" />
            ) : (
              <Share2 className="h-3.5 w-3.5" />
            )}
            <span>{copied ? "कॉपी भइल" : "साझा करीं"}</span>
          </button>
        </div>
      </div>

      {isPoetry && cardImage && (
        <div className="mb-6 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowCard(false)}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium border cursor-pointer ${
              !showCard
                ? "bg-gerua text-pure border-gerua"
                : "bg-pure text-ink-secondary border-border-strong"
            }`}
          >
            पाठ रूप (Text View)
          </button>
          <button
            type="button"
            onClick={() => setShowCard(true)}
            className={`rounded-md px-3.5 py-1.5 text-xs font-medium border cursor-pointer ${
              showCard
                ? "bg-gerua text-pure border-gerua"
                : "bg-pure text-ink-secondary border-border-strong"
            }`}
          >
            चित्र कार्ड (Original Card)
          </button>
        </div>
      )}

      {showCard && cardImage ? (
        <figure className="rounded-lg overflow-hidden border border-border-strong bg-surface max-w-[640px]">
          <img src={cardImage} alt={title} className="w-full h-auto" />
        </figure>
      ) : useLexical && lexicalContent ? (
        <div
          style={{ ["--reader-font-size" as string]: computedSize }}
          className={isPoetry ? "editorial-poetry mx-auto lg:mx-0" : "editorial-prose"}
        >
          <RichText data={lexicalContent} />
        </div>
      ) : (
        <div
          style={{ ["--reader-font-size" as string]: computedSize }}
          className={isPoetry ? "editorial-poetry mx-auto lg:mx-0" : "editorial-prose"}
          dangerouslySetInnerHTML={{ __html: htmlContent }}
        />
      )}
    </>
  );
}
