"use client";

import { useLocale } from "./LanguageProvider";

export function LanguageToggle() {
  const { locale, setLocale } = useLocale();

  return (
    <div
      role="group"
      aria-label="Language switch"
      className="inline-flex items-center rounded-full border border-border-strong bg-pure p-0.5 text-[11px] font-semibold leading-none"
    >
      <button
        type="button"
        onClick={() => setLocale("bho")}
        aria-pressed={locale === "bho"}
        title="भोजपुरी / हिंदी"
        className={`rounded-full px-2 py-1 transition-colors cursor-pointer ${
          locale === "bho"
            ? "bg-gerua text-pure"
            : "text-ink-secondary hover:text-gerua"
        }`}
      >
        भोज
      </button>
      <button
        type="button"
        onClick={() => setLocale("en")}
        aria-pressed={locale === "en"}
        title="English UI & Titles"
        className={`rounded-full px-2 py-1 transition-colors cursor-pointer ${
          locale === "en"
            ? "bg-gerua text-pure"
            : "text-ink-secondary hover:text-gerua"
        }`}
      >
        EN
      </button>
    </div>
  );
}
