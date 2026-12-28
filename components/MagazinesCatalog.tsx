"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Download,
  Lock,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Unlock,
  X,
} from "lucide-react";
import { MagazineCoverImage } from "./MagazineCoverImage";
import { MagazineDownloadModal } from "./MagazineDownloadModal";
import { useLocale } from "./LanguageProvider";
import { pickLocalizedTitle } from "@/lib/i18n";
import type { MagazineRow } from "@/lib/types";

interface MagazinesCatalogProps {
  magazines: MagazineRow[];
  initialUser?: { name: string; email: string } | null;
}

type FormatFilter = "all" | "flipbook" | "download";
type SortOrder = "newest" | "oldest";

const ARCHIVE_PAGE_SIZE = 12;

function getPaginationSlots(current: number, total: number): Array<number | "ellipsis"> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const slots: Array<number | "ellipsis"> = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) slots.push("ellipsis");
  for (let i = start; i <= end; i++) slots.push(i);
  if (end < total - 1) slots.push("ellipsis");
  slots.push(total);
  return slots;
}

export function MagazinesCatalog({ magazines, initialUser }: MagazinesCatalogProps) {
  const { locale, copy } = useLocale();
  const [search, setSearch] = useState("");
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [selectedYears, setSelectedYears] = useState<number[]>([]);
  const [formatFilter, setFormatFilter] = useState<FormatFilter>("all");
  const [sortOrder, setSortOrder] = useState<SortOrder>("newest");
  const [archivePage, setArchivePage] = useState(1);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [activeDownloadMag, setActiveDownloadMag] = useState<MagazineRow | null>(null);
  const archiveSectionRef = useRef<HTMLElement | null>(null);

  // Determine which issues belong in the top Featured Flipbook row (top 3 latest by default)
  const flipbookIdSet = useMemo(() => {
    const ids = new Set<string>();
    for (const mag of magazines) {
      if (mag.displayMode === "flipbook") {
        ids.add(mag.id);
      }
    }
    for (const mag of magazines) {
      if (ids.size >= 3) break;
      if (mag.displayMode === "auto") {
        ids.add(mag.id);
      }
    }
    return ids;
  }, [magazines]);

  // Dynamic facet counts computed across all published magazines
  const categoryOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const mag of magazines) {
      for (const cat of mag.categories) {
        counts.set(cat, (counts.get(cat) || 0) + 1);
      }
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [magazines]);

  const tagOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const mag of magazines) {
      for (const tag of mag.tags) {
        counts.set(tag, (counts.get(tag) || 0) + 1);
      }
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [magazines]);

  const yearOptions = useMemo(() => {
    const counts = new Map<number, number>();
    for (const mag of magazines) {
      if (mag.issueYear) {
        counts.set(mag.issueYear, (counts.get(mag.issueYear) || 0) + 1);
      }
    }
    return Array.from(counts.entries()).sort((a, b) => b[0] - a[0]);
  }, [magazines]);

  const filteredMagazines = useMemo(() => {
    const tokens = search.trim().toLowerCase().split(/\s+/).filter(Boolean);

    const list = magazines.filter((mag) => {
      const isFlipbook = flipbookIdSet.has(mag.id);
      if (formatFilter === "flipbook" && !isFlipbook) return false;
      if (formatFilter === "download" && isFlipbook) return false;

      if (
        selectedCategories.length > 0 &&
        !selectedCategories.every((cat) => mag.categories.includes(cat))
      ) {
        return false;
      }

      if (selectedTags.length > 0 && !selectedTags.some((tag) => mag.tags.includes(tag))) {
        return false;
      }

      if (
        selectedYears.length > 0 &&
        (!mag.issueYear || !selectedYears.includes(mag.issueYear))
      ) {
        return false;
      }

      if (tokens.length > 0) {
        const hay = [
          mag.title,
          mag.subtitle || "",
          mag.issuePeriod || "",
          mag.issueNumber || "",
          mag.volume || "",
          mag.editors || "",
          mag.issueYear ? String(mag.issueYear) : "",
          ...mag.categories,
          ...mag.tags,
        ]
          .join(" ")
          .toLowerCase();
        if (!tokens.every((t) => hay.includes(t))) return false;
      }

      return true;
    });

    if (sortOrder === "oldest") {
      return [...list].reverse();
    }
    return list;
  }, [
    magazines,
    flipbookIdSet,
    formatFilter,
    selectedCategories,
    selectedTags,
    selectedYears,
    search,
    sortOrder,
  ]);

  const featuredMagazines = filteredMagazines.filter((m) => flipbookIdSet.has(m.id));
  const archiveMagazines = filteredMagazines.filter((m) => !flipbookIdSet.has(m.id));

  const totalArchivePages = Math.max(1, Math.ceil(archiveMagazines.length / ARCHIVE_PAGE_SIZE));
  const safeArchivePage = Math.min(archivePage, totalArchivePages);
  const archiveStartIdx = (safeArchivePage - 1) * ARCHIVE_PAGE_SIZE;
  const paginatedArchiveMagazines = archiveMagazines.slice(
    archiveStartIdx,
    archiveStartIdx + ARCHIVE_PAGE_SIZE
  );
  const rangeStart = archiveMagazines.length > 0 ? archiveStartIdx + 1 : 0;
  const rangeEnd = Math.min(archiveStartIdx + ARCHIVE_PAGE_SIZE, archiveMagazines.length);
  const paginationSlots = getPaginationSlots(safeArchivePage, totalArchivePages);

  function goToArchivePage(nextPage: number) {
    const clamped = Math.max(1, Math.min(totalArchivePages, nextPage));
    setArchivePage(clamped);
    archiveSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const activeFilterCount =
    (search.trim() ? 1 : 0) +
    selectedCategories.length +
    selectedTags.length +
    selectedYears.length +
    (formatFilter !== "all" ? 1 : 0) +
    (sortOrder !== "newest" ? 1 : 0);

  function resetAllFilters() {
    setSearch("");
    setSelectedCategories([]);
    setSelectedTags([]);
    setSelectedYears([]);
    setFormatFilter("all");
    setSortOrder("newest");
    setArchivePage(1);
  }

  function toggleCategory(cat: string) {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
    setArchivePage(1);
  }

  function toggleTag(tag: string) {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
    setArchivePage(1);
  }

  function toggleYear(year: number) {
    setSelectedYears((prev) =>
      prev.includes(year) ? prev.filter((y) => y !== year) : [...prev, year]
    );
    setArchivePage(1);
  }

  const filterSidebarContent = (
    <div className="space-y-6">
      {/* Search */}
      <div className="space-y-2">
        <label htmlFor="mag-search" className="block text-xs font-semibold text-ink">
          {copy.catalog.searchLabel}{" "}
          <span className="font-normal text-ink-muted">{copy.catalog.searchSub}</span>
        </label>
        <div className="relative">
          <Search className="h-4 w-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="mag-search"
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setArchivePage(1);
            }}
            placeholder={copy.catalog.searchMagPlaceholder}
            className="w-full rounded-md border border-border-strong bg-pure pl-9 pr-3 py-2 text-sm text-ink focus:border-gerua focus:outline-none"
          />
        </div>
      </div>

      {/* Format */}
      <div className="space-y-2 border-t border-border-subtle pt-4">
        <p className="text-xs font-semibold text-ink">
          {copy.catalog.formatLabel}{" "}
          <span className="font-normal text-ink-muted">{copy.catalog.formatSub}</span>
        </p>
        <div className="flex flex-col gap-1.5">
          {[
            { id: "all" as FormatFilter, label: copy.catalog.allIssues },
            { id: "flipbook" as FormatFilter, label: copy.catalog.flipbookTop3 },
            { id: "download" as FormatFilter, label: copy.catalog.pdfArchive },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                setFormatFilter(opt.id);
                setArchivePage(1);
              }}
              className={`text-left rounded-md px-3 py-1.5 text-xs font-medium border transition-colors cursor-pointer ${
                formatFilter === opt.id
                  ? "bg-gerua text-pure border-gerua"
                  : "bg-pure text-ink-secondary border-border-subtle hover:border-gerua hover:text-gerua"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Year */}
      {yearOptions.length > 0 && (
        <div className="space-y-2 border-t border-border-subtle pt-4">
          <p className="text-xs font-semibold text-ink">
            {copy.catalog.yearLabel}{" "}
            <span className="font-normal text-ink-muted">{copy.catalog.yearSub}</span>
          </p>
          <div className="flex flex-wrap gap-2">
            {yearOptions.map(([year, count]) => {
              const active = selectedYears.includes(year);
              return (
                <button
                  key={year}
                  type="button"
                  onClick={() => toggleYear(year)}
                  className={`rounded-full px-3 py-1 text-xs font-medium border transition-colors tabular-nums cursor-pointer ${
                    active
                      ? "bg-ink text-paper border-ink"
                      : "bg-pure text-ink-secondary border-border-strong hover:border-gerua hover:text-gerua"
                  }`}
                >
                  {year} ({count})
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Tags */}
      {tagOptions.length > 0 && (
        <div className="space-y-2 border-t border-border-subtle pt-4">
          <p className="text-xs font-semibold text-ink">
            {copy.catalog.tagsLabel}{" "}
            <span className="font-normal text-ink-muted">{copy.catalog.tagsSub}</span>
          </p>
          <div className="flex flex-wrap gap-2">
            {tagOptions.map(([tag, count]) => {
              const active = selectedTags.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleTag(tag)}
                  className={`rounded-full px-3 py-1 text-xs font-medium border transition-colors cursor-pointer ${
                    active
                      ? "bg-gerua text-pure border-gerua"
                      : "bg-pure text-ink-secondary border-border-strong hover:border-gerua hover:text-gerua"
                  }`}
                >
                  {tag} ({count})
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Categories */}
      {categoryOptions.length > 0 && (
        <div className="space-y-2 border-t border-border-subtle pt-4">
          <p className="text-xs font-semibold text-ink">
            {copy.catalog.categoriesLabel}{" "}
            <span className="font-normal text-ink-muted">{copy.catalog.categoriesSub}</span>
          </p>
          <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
            {categoryOptions.map(([cat, count]) => {
              const checked = selectedCategories.includes(cat);
              return (
                <label
                  key={cat}
                  className="flex items-center justify-between gap-2 text-xs text-ink-secondary hover:text-ink cursor-pointer py-0.5"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleCategory(cat)}
                      className="h-3.5 w-3.5 accent-[#B33A22] shrink-0"
                    />
                    <span className="truncate">{cat}</span>
                  </span>
                  <span className="text-ink-muted tabular-nums shrink-0">{count}</span>
                </label>
              );
            })}
          </div>
        </div>
      )}

      {/* Sort */}
      <div className="space-y-2 border-t border-border-subtle pt-4">
        <label htmlFor="mag-sort" className="block text-xs font-semibold text-ink">
          {copy.catalog.sortLabel}{" "}
          <span className="font-normal text-ink-muted">{copy.catalog.sortSub}</span>
        </label>
        <select
          id="mag-sort"
          value={sortOrder}
          onChange={(e) => {
            setSortOrder(e.target.value as SortOrder);
            setArchivePage(1);
          }}
          className="w-full rounded-md border border-border-strong bg-pure px-3 py-2 text-xs font-medium text-ink focus:border-gerua focus:outline-none cursor-pointer"
        >
          <option value="newest">{copy.catalog.sortNewest}</option>
          <option value="oldest">{copy.catalog.sortOldest}</option>
        </select>
      </div>

      {activeFilterCount > 0 && (
        <button
          type="button"
          onClick={resetAllFilters}
          className="w-full inline-flex items-center justify-center gap-1.5 rounded-md border border-border-strong bg-paper px-3 py-2 text-xs font-semibold text-gerua hover:bg-gerua hover:text-pure transition-colors cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          {copy.catalog.resetFilters} ({activeFilterCount})
        </button>
      )}
    </div>
  );

  return (
    <div className="flex flex-col lg:flex-row gap-8 items-start">
      {/* Mobile Filter Toggle */}
      <div className="w-full lg:hidden">
        <button
          type="button"
          onClick={() => setMobileFiltersOpen((v) => !v)}
          className="inline-flex items-center gap-2 rounded-md border border-border-strong bg-surface px-4 py-2 text-sm font-semibold text-ink cursor-pointer"
        >
          <SlidersHorizontal className="h-4 w-4 text-gerua" />
          <span>{copy.catalog.filtersTitle} ({activeFilterCount})</span>
        </button>
        {mobileFiltersOpen && (
          <div className="mt-3 rounded-xl border border-border-strong bg-surface p-5">
            {filterSidebarContent}
          </div>
        )}
      </div>

      {/* Desktop Sticky Left Filter Sidebar */}
      <aside className="hidden lg:block w-72 xl:w-80 shrink-0 lg:sticky lg:top-20 rounded-xl border border-border-strong bg-surface p-5">
        <div className="flex items-center justify-between border-b border-border-strong pb-3 mb-4">
          <h2 className="font-display font-bold text-lg text-ink inline-flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-gerua" />
            {copy.catalog.filtersTitle}
          </h2>
          {activeFilterCount > 0 && (
            <span className="rounded-full bg-gerua text-pure px-2 py-0.5 text-[11px] font-semibold tabular-nums">
              {activeFilterCount}
            </span>
          )}
        </div>
        {filterSidebarContent}
      </aside>

      {/* Right Catalog Area */}
      <div className="flex-1 min-w-0 w-full space-y-12">
        {/* Active Summary Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-3">
          <p className="text-sm text-ink-secondary tabular-nums">
            {copy.catalog.showingMagPrefix}{" "}
            <strong className="text-ink">{filteredMagazines.length}</strong>{" "}
            {copy.catalog.showingMagMid} {magazines.length} {copy.catalog.showingMagEnd}
          </p>

          {activeFilterCount > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {selectedYears.map((y) => (
                <button
                  key={`y-${y}`}
                  type="button"
                  onClick={() => toggleYear(y)}
                  className="inline-flex items-center gap-1 rounded-full bg-surface border border-border-strong px-2.5 py-0.5 text-xs text-ink hover:border-gerua cursor-pointer"
                >
                  {y} <X className="h-3 w-3" />
                </button>
              ))}
              {selectedTags.map((t) => (
                <button
                  key={`t-${t}`}
                  type="button"
                  onClick={() => toggleTag(t)}
                  className="inline-flex items-center gap-1 rounded-full bg-gerua-soft border border-gerua/30 px-2.5 py-0.5 text-xs text-gerua cursor-pointer"
                >
                  {t} <X className="h-3 w-3" />
                </button>
              ))}
              {selectedCategories.map((c) => (
                <button
                  key={`c-${c}`}
                  type="button"
                  onClick={() => toggleCategory(c)}
                  className="inline-flex items-center gap-1 rounded-full bg-surface border border-border-strong px-2.5 py-0.5 text-xs text-ink hover:border-gerua cursor-pointer"
                >
                  {c} <X className="h-3 w-3" />
                </button>
              ))}
            </div>
          )}
        </div>

        {filteredMagazines.length === 0 ? (
          <div className="rounded-xl border border-border-subtle bg-surface p-12 text-center space-y-3">
            <p className="font-display text-2xl text-ink">{copy.catalog.noMagResults}</p>
            <p className="text-sm text-ink-secondary">{copy.catalog.noResultsHint}</p>
            <button
              type="button"
              onClick={resetAllFilters}
              className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-gerua px-4 py-2 text-xs font-semibold text-pure hover:bg-gerua-hover cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {copy.catalog.resetFilters}
            </button>
          </div>
        ) : (
          <>
            {/* Top 3 Featured Flipbook Cards */}
            {featuredMagazines.length > 0 && (
              <section className="space-y-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="font-display font-bold text-2xl md:text-3xl text-ink">
                    {copy.catalog.featuredHeading}{" "}
                    <span className="text-sm font-ui font-normal text-ink-muted">
                      {copy.catalog.featuredSub}
                    </span>
                  </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-7">
                  {featuredMagazines.map((mag) => {
                    const displayTitle = pickLocalizedTitle(locale, mag.title, mag.subtitle);
                    return (
                      <article
                        key={mag.id}
                        className="group rounded-xl border border-border-strong bg-surface overflow-hidden flex flex-col hover:border-gerua transition-colors shadow-sm"
                      >
                        <Link
                          href={`/magazines/${mag.slug}`}
                          className="relative block aspect-[16/11] bg-paper overflow-hidden border-b border-border-subtle"
                        >
                          <MagazineCoverImage
                            src={mag.coverImage}
                            alt={displayTitle}
                            issueNumber={mag.issueNumber}
                            issuePeriod={mag.issuePeriod}
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                          />
                          <div className="absolute top-3 left-3 flex flex-wrap gap-2">
                            {mag.isPaid ? (
                              <span className="inline-flex items-center gap-1 rounded bg-ink/90 text-haldi px-2.5 py-1 text-xs font-semibold">
                                <Lock className="h-3 w-3" />
                                ₹{mag.priceInr} · {mag.freePreviewPages} {copy.catalog.paidFreePages}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded bg-success text-pure px-2.5 py-1 text-xs font-semibold">
                                <Unlock className="h-3 w-3" />
                                {copy.catalog.freeBadge}
                              </span>
                            )}
                          </div>
                        </Link>

                        <div className="p-6 flex flex-col flex-1">
                          <div className="flex items-center justify-between text-xs text-ink-muted mb-2">
                            <span>
                              {mag.volume} {mag.issueNumber ? `· ${mag.issueNumber}` : ""}
                            </span>
                            <span>{mag.issuePeriod}</span>
                          </div>
                          <h3 className="font-display font-bold text-2xl leading-[1.35] text-ink group-hover:text-gerua transition-colors">
                            <Link href={`/magazines/${mag.slug}`}>{displayTitle}</Link>
                          </h3>
                          {mag.description && (
                            <p className="mt-2.5 text-sm leading-[1.7] text-ink-secondary line-clamp-3">
                              {mag.description}
                            </p>
                          )}

                          <div className="mt-auto pt-5 flex items-center justify-between border-t border-border-subtle">
                            <span className="text-xs text-ink-muted tabular-nums">
                              {mag.pageCount > 1
                                ? `${mag.pageCount} ${copy.catalog.digitalAnk}`
                                : copy.catalog.digitalIssue}
                            </span>
                            <Link
                              href={`/magazines/${mag.slug}`}
                              className="inline-flex items-center gap-1.5 rounded-md bg-gerua px-4 py-2 text-xs font-semibold text-pure hover:bg-gerua-hover transition-colors"
                            >
                              <BookOpen className="h-3.5 w-3.5" />
                              {copy.catalog.readBtn}
                            </Link>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Smaller Archive Download Cards (Title + Single Tag ONLY, No Description) */}
            {archiveMagazines.length > 0 && (
              <section ref={archiveSectionRef} className="space-y-5 scroll-mt-24">
                <div className="border-b border-border-strong pb-2.5 flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="font-display font-bold text-2xl md:text-3xl text-ink">
                    {copy.catalog.archiveHeading}{" "}
                    <span className="text-sm font-ui font-normal text-ink-muted">
                      {copy.catalog.archiveSub}
                    </span>
                  </h2>
                  <span className="text-xs text-ink-muted tabular-nums">
                    {rangeStart}–{rangeEnd} / {archiveMagazines.length} ·{" "}
                    {copy.catalog.clickToDownload}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-5">
                  {paginatedArchiveMagazines.map((mag) => {
                    const cardTag = mag.tags.find((t) => t.trim() !== "आखर");
                    const displayTitle = pickLocalizedTitle(locale, mag.title, mag.subtitle);
                    return (
                      <button
                        key={mag.id}
                        type="button"
                        onClick={() => setActiveDownloadMag(mag)}
                        className="group text-left rounded-lg border border-border-subtle bg-surface overflow-hidden flex flex-col hover:border-gerua transition-colors shadow-xs cursor-pointer"
                      >
                        <div className="relative w-full aspect-[3/4] bg-paper overflow-hidden border-b border-border-subtle">
                          <MagazineCoverImage
                            src={mag.coverImageThumb || mag.coverImage}
                            alt={displayTitle}
                            issueNumber={mag.issueNumber}
                            issuePeriod={mag.issuePeriod}
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                            compact
                          />
                          <span className="absolute bottom-2 right-2 inline-flex h-8 w-8 items-center justify-center rounded-full bg-ink/85 text-pure opacity-90 group-hover:bg-gerua transition-colors">
                            <Download className="h-3.5 w-3.5" />
                          </span>
                        </div>
                        <div className="p-3.5 flex flex-col gap-2 w-full">
                          <h3 className="font-display font-semibold text-sm sm:text-base leading-[1.35] text-ink group-hover:text-gerua line-clamp-2">
                            {displayTitle}
                          </h3>
                          {cardTag && (
                            <span className="self-start rounded bg-gerua-soft px-2 py-0.5 text-[11px] font-medium text-gerua">
                              {cardTag}
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {totalArchivePages > 1 && (
                  <nav
                    aria-label="Archive Pagination"
                    className="pt-4 border-t border-border-subtle flex flex-col sm:flex-row items-center justify-between gap-4"
                  >
                    <p className="text-xs text-ink-muted tabular-nums">
                      {copy.catalog.page}{" "}
                      <strong className="text-ink">{safeArchivePage}</strong> /{" "}
                      {totalArchivePages} · {rangeStart}–{rangeEnd} / {archiveMagazines.length}
                    </p>

                    <div className="flex flex-wrap items-center justify-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => goToArchivePage(safeArchivePage - 1)}
                        disabled={safeArchivePage <= 1}
                        className="inline-flex items-center gap-1 rounded-md border border-border-strong bg-pure px-3 py-1.5 text-xs font-medium text-ink hover:border-gerua hover:text-gerua disabled:opacity-45 disabled:pointer-events-none transition-colors cursor-pointer"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                        <span>{copy.catalog.prev}</span>
                      </button>

                      {paginationSlots.map((slot, idx) =>
                        slot === "ellipsis" ? (
                          <span
                            key={`ellipsis-${idx}`}
                            className="px-2 text-xs text-ink-muted select-none"
                          >
                            …
                          </span>
                        ) : (
                          <button
                            key={slot}
                            type="button"
                            onClick={() => goToArchivePage(slot)}
                            aria-current={slot === safeArchivePage ? "page" : undefined}
                            className={`min-w-8 h-8 px-2.5 rounded-md border text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                              slot === safeArchivePage
                                ? "bg-gerua text-pure border-gerua"
                                : "bg-pure text-ink-secondary border-border-strong hover:border-gerua hover:text-gerua"
                            }`}
                          >
                            {slot}
                          </button>
                        )
                      )}

                      <button
                        type="button"
                        onClick={() => goToArchivePage(safeArchivePage + 1)}
                        disabled={safeArchivePage >= totalArchivePages}
                        className="inline-flex items-center gap-1 rounded-md border border-border-strong bg-pure px-3 py-1.5 text-xs font-medium text-ink hover:border-gerua hover:text-gerua disabled:opacity-45 disabled:pointer-events-none transition-colors cursor-pointer"
                      >
                        <span>{copy.catalog.next}</span>
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </nav>
                )}
              </section>
            )}
          </>
        )}
      </div>

      <MagazineDownloadModal
        magazine={
          activeDownloadMag
            ? {
                ...activeDownloadMag,
                title: pickLocalizedTitle(
                  locale,
                  activeDownloadMag.title,
                  activeDownloadMag.subtitle
                ),
              }
            : null
        }
        initialUser={initialUser}
        onClose={() => setActiveDownloadMag(null)}
      />
    </div>
  );
}
