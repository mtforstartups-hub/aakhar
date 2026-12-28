"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { useLocale } from "./LanguageProvider";

export function HeaderSearch() {
  const { copy } = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const urlQuery = pathname === "/explore" ? searchParams.get("q") || "" : "";

  const [value, setValue] = useState(urlQuery);

  useEffect(() => {
    if (pathname === "/explore") {
      setValue(urlQuery);
    }
  }, [pathname, urlQuery]);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) {
      router.push("/explore");
      return;
    }
    router.push(`/explore?q=${encodeURIComponent(trimmed)}`);
  }

  function clearSearch() {
    setValue("");
    if (pathname === "/explore") {
      router.push("/explore");
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      className="flex-1 sm:w-64 md:w-80 relative flex items-center"
      role="search"
    >
      <input
        type="text"
        name="q"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={copy.header.searchPlaceholder}
        aria-label={copy.header.searchAria}
        className="w-full rounded-full border border-border-strong bg-pure pl-4 pr-16 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-gerua focus:outline-none transition-colors"
      />
      {value && (
        <button
          type="button"
          onClick={clearSearch}
          aria-label={copy.header.searchClear}
          className="absolute right-9 top-1/2 -translate-y-1/2 p-1 text-ink-muted hover:text-ink cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
      <button
        type="submit"
        aria-label={copy.header.searchSubmit}
        title={copy.header.searchSubmit}
        className="absolute right-1.5 top-1/2 -translate-y-1/2 h-7 w-7 rounded-full bg-gerua text-pure inline-flex items-center justify-center hover:bg-gerua-hover transition-colors cursor-pointer"
      >
        <Search className="h-3.5 w-3.5" />
      </button>
    </form>
  );
}
