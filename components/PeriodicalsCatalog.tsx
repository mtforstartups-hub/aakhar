"use client";

import { useMemo, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { MagazineCoverImage } from "./MagazineCoverImage";
import { MagazineDownloadModal } from "./MagazineDownloadModal";
import { useLocale } from "./LanguageProvider";
import { pickLocalizedTitle } from "@/lib/i18n";
import type { PeriodicalRow } from "@/lib/types";

interface PeriodicalsCatalogProps {
  periodicals: PeriodicalRow[];
  initialUser?: { name: string; email: string } | null;
}

type SortOrder = "upload-newest" | "issue-newest" | "issue-oldest" | "title";

const PERIODICALS_PAGE_SIZE = 12;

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

export function PeriodicalsCatalog({ periodicals, initialUser }: PeriodicalsCatalogProps) {
  const { locale, copy } = useLocale();
  const [search, setSearch] = useState("");
  const [publicationSearch, setPublicationSearch] = useState("");
  const [categorySearch, setCategorySearch] = useState("");
  const [selectedPublications, setSelectedPublications] = useState<string[]>([]);
  const [selectedYear, setSelectedYear] = useState<string>("");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [sortOrder, setSortOrder] = useState<SortOrder>("upload-newest");
  const [page, setPage] = useState(1);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [activePeriodical, setActivePeriodical] = useState<PeriodicalRow | null>(null);
  const catalogTopRef = useRef<HTMLDivElement | null>(null);

  const publicationOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of periodicals) {
      if (item.publicationName) {
        counts.set(item.publicationName, (counts.get(item.publicationName) || 0) + 1);
      }
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [periodicals]);

  const visiblePublicationOptions = useMemo(() => {
    const q = publicationSearch.trim().toLowerCase();
    if (!q) return publicationOptions;
    return publicationOptions.filter(([pub]) => pub.toLowerCase().includes(q));
  }, [publicationOptions, publicationSearch]);

  const yearOptions = useMemo(() => {
    const counts = new Map<number, number>();
    for (const item of periodicals) {
      if (item.issueYear) {
        counts.set(item.issueYear, (counts.get(item.issueYear) || 0) + 1);
      }
    }
    return Array.from(counts.entries()).sort((a, b) => b[0] - a[0]);
  }, [periodicals]);

  const tagOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of periodicals) {
      for (const tag of item.tags) {
        counts.set(tag, (counts.get(tag) || 0) + 1);
      }
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [periodicals]);

  const categoryOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of periodicals) {
      for (const cat of item.categories) {
        counts.set(cat, (counts.get(cat) || 0) + 1);
      }
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  }, [periodicals]);

  const visibleCategoryOptions = useMemo(() => {
    const q = categorySearch.trim().toLowerCase();
    if (!q) return categoryOptions;
    return categoryOptions.filter(([cat]) => cat.toLowerCase().includes(q));
  }, [categoryOptions, categorySearch]);

  const filteredPeriodicals = useMemo(() => {
    const tokens = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const yearNum = selectedYear ? Number(selectedYear) : null;

    const list = periodicals.filter((item) => {
      if (
        selectedPublications.length > 0 &&
        (!item.publicationName || !selectedPublications.includes(item.publicationName))
      ) {
        return false;
      }

      if (yearNum && item.issueYear !== yearNum) {
        return false;
      }

      if (selectedTags.length > 0 && !selectedTags.some((tag) => item.tags.includes(tag))) {
        return false;
      }

      if (
        selectedCategories.length > 0 &&
        !selectedCategories.every((cat) => item.categories.includes(cat))
      ) {
        return false;
      }

      if (tokens.length > 0) {
        const hay = [
          item.title,
          item.publicationName || "",
          item.subtitle || "",
          item.editors || "",
          item.issuePeriod || "",
          item.issueNumber || "",
          item.issueYear ? String(item.issueYear) : "",
          ...item.categories,
          ...item.tags,
        ]
          .join(" ")
          .toLowerCase();
        if (!tokens.every((t) => hay.includes(t))) return false;
      }

      return true;
    });

    if (sortOrder === "issue-newest") {
      return [...list].sort((a, b) => (b.issueYear || 0) - (a.issueYear || 0));
    }
    if (sortOrder === "issue-oldest") {
      return [...list].sort((a, b) => (a.issueYear || 9999) - (b.issueYear || 9999));
    }
    if (sortOrder === "title") {
      return [...list].sort((a, b) => a.title.localeCompare(b.title, "hi"));
    }
    return list;
  }, [
    periodicals,
    selectedPublications,
    selectedYear,
    selectedTags,
    selectedCategories,
    search,
    sortOrder,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredPeriodicals.length / PERIODICALS_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * PERIODICALS_PAGE_SIZE;
  const paginatedPeriodicals = filteredPeriodicals.slice(
    startIdx,
    startIdx + PERIODICALS_PAGE_SIZE
  );
  const rangeStart = filteredPeriodicals.length > 0 ? startIdx + 1 : 0;
  const rangeEnd = Math.min(startIdx + PERIODICALS_PAGE_SIZE, filteredPeriodicals.length);
  const paginationSlots = getPaginationSlots(safePage, totalPages);

  function goToPage(nextPage: number) {
    const clamped = Math.max(1, Math.min(totalPages, nextPage));
    setPage(clamped);
    catalogTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const activeFilterCount =
    (search.trim() ? 1 : 0) +
    selectedPublications.length +
    (selectedYear ? 1 : 0) +
    selectedTags.length +
    selectedCategories.length +
    (sortOrder !== "upload-newest" ? 1 : 0);

  function resetAllFilters() {
    setSearch("");
    setPublicationSearch("");
    setCategorySearch("");
    setSelectedPublications([]);
    setSelectedYear("");
    setSelectedTags([]);
    setSelectedCategories([]);
    setSortOrder("upload-newest");
    setPage(1);
  }

  function togglePublication(pub: string) {
    setSelectedPublications((prev) =>
      prev.includes(pub) ? prev.filter((p) => p !== pub) : [...prev, pub]
    );
    setPage(1);
  }

  function toggleTag(tag: string) {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
    setPage(1);
  }

  function toggleCategory(cat: string) {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
    setPage(1);
  }

  const filterSidebarContent = (
    <div className="space-y-6">
      {/* Search */}
      <div className="space-y-2">
        <label htmlFor="periodical-search" className="block text-xs font-semibold text-ink">
          {copy.catalog.searchLabel}{" "}
          <span className="font-normal text-ink-muted">{copy.catalog.searchSub}</span>
        </label>
        <div className="relative">
          <Search className="h-4 w-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            id="periodical-search"
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder={copy.catalog.searchPeriodicalPlaceholder}
            className="w-full rounded-md border border-border-strong bg-pure pl-9 pr-3 py-2 text-sm text-ink focus:border-gerua focus:outline-none"
          />
        </div>
      </div>

      {/* Publications */}
      {publicationOptions.length > 0 && (
        <div className="space-y-2 border-t border-border-subtle pt-4">
          <p className="text-xs font-semibold text-ink">
            {copy.catalog.publicationLabel}{" "}
            <span className="font-normal text-ink-muted">{copy.catalog.publicationSub}</span>
          </p>
          <input
            type="text"
            value={publicationSearch}
            onChange={(e) => setPublicationSearch(e.target.value)}
            placeholder={copy.catalog.filterPubPlaceholder}
            className="w-full rounded-md border border-border-subtle bg-pure px-2.5 py-1.5 text-xs text-ink focus:border-gerua focus:outline-none"
          />
          <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
            {visiblePublicationOptions.map(([pub, count]) => {
              const checked = selectedPublications.includes(pub);
              return (
                <label
                  key={pub}
                  className="flex items-center justify-between gap-2 text-xs text-ink-secondary hover:text-ink cursor-pointer py-0.5"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => togglePublication(pub)}
                      className="h-3.5 w-3.5 accent-[#B33A22] shrink-0"
                    />
                    <span className="truncate">{pub}</span>
                  </span>
                  <span className="text-ink-muted tabular-nums shrink-0">{count}</span>
                </label>
              );
            })}
          </div>
        </div>
      )}

      {/* Issue Year dropdown (compact for 45 historical years) */}
      {yearOptions.length > 0 && (
        <div className="space-y-2 border-t border-border-subtle pt-4">
          <label htmlFor="periodical-year" className="block text-xs font-semibold text-ink">
            {copy.catalog.issueYearLabel}{" "}
            <span className="font-normal text-ink-muted">{copy.catalog.issueYearSub}</span>
          </label>
          <select
            id="periodical-year"
            value={selectedYear}
            onChange={(e) => {
              setSelectedYear(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-md border border-border-strong bg-pure px-3 py-2 text-xs font-medium text-ink focus:border-gerua focus:outline-none cursor-pointer"
          >
            <option value="">{copy.catalog.allYears}</option>
            {yearOptions.map(([year, count]) => (
              <option key={year} value={String(year)}>
                {year} ({count})
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Tags */}
      {tagOptions.length > 0 && (
        <div className="space-y-2 border-t border-border-subtle pt-4">
          <p className="text-xs font-semibold text-ink">
            {copy.catalog.tagsLabel}{" "}
            <span className="font-normal text-ink-muted">{copy.catalog.tagsSub}</span>
          </p>
          <div className="flex flex-wrap gap-1.5 max-h-44 overflow-y-auto pr-1">
            {tagOptions.map(([tag, count]) => {
              const active = selectedTags.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleTag(tag)}
                  className={`rounded-full px-2.5 py-1 text-xs font-medium border transition-colors cursor-pointer ${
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

      {/* Categories & Editors */}
      {categoryOptions.length > 0 && (
        <div className="space-y-2 border-t border-border-subtle pt-4">
          <p className="text-xs font-semibold text-ink">
            {copy.catalog.categoriesEditorsLabel}{" "}
            <span className="font-normal text-ink-muted">{copy.catalog.categoriesSub}</span>
          </p>
          <input
            type="text"
            value={categorySearch}
            onChange={(e) => setCategorySearch(e.target.value)}
            placeholder={copy.catalog.filterEditorPlaceholder}
            className="w-full rounded-md border border-border-subtle bg-pure px-2.5 py-1.5 text-xs text-ink focus:border-gerua focus:outline-none"
          />
          <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
            {visibleCategoryOptions.map(([cat, count]) => {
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
        <label htmlFor="periodical-sort" className="block text-xs font-semibold text-ink">
          {copy.catalog.sortLabel}{" "}
          <span className="font-normal text-ink-muted">{copy.catalog.sortSub}</span>
        </label>
        <select
          id="periodical-sort"
          value={sortOrder}
          onChange={(e) => {
            setSortOrder(e.target.value as SortOrder);
            setPage(1);
          }}
          className="w-full rounded-md border border-border-strong bg-pure px-3 py-2 text-xs font-medium text-ink focus:border-gerua focus:outline-none cursor-pointer"
        >
          <option value="upload-newest">{copy.catalog.sortRecent}</option>
          <option value="issue-newest">{copy.catalog.sortIssueNewest}</option>
          <option value="issue-oldest">{copy.catalog.sortIssueOldest}</option>
          <option value="title">{copy.catalog.sortTitle}</option>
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

      {/* Right Catalog Grid */}
      <div ref={catalogTopRef} className="flex-1 min-w-0 w-full space-y-6 scroll-mt-24">
        {/* Active Summary Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-3">
          <p className="text-sm text-ink-secondary tabular-nums">
            <strong className="text-ink">{filteredPeriodicals.length}</strong>{" "}
            {copy.catalog.showingIssuesLabel}{" "}
            {filteredPeriodicals.length > 0 &&
              `(${rangeStart}–${rangeEnd} ${copy.catalog.showingRangeSuffix})`}{" "}
            · {copy.catalog.clickToDownload}
          </p>

          {activeFilterCount > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {selectedPublications.map((p) => (
                <button
                  key={`p-${p}`}
                  type="button"
                  onClick={() => togglePublication(p)}
                  className="inline-flex items-center gap-1 rounded-full bg-gerua-soft border border-gerua/30 px-2.5 py-0.5 text-xs text-gerua cursor-pointer"
                >
                  {p} <X className="h-3 w-3" />
                </button>
              ))}
              {selectedYear && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedYear("");
                    setPage(1);
                  }}
                  className="inline-flex items-center gap-1 rounded-full bg-surface border border-border-strong px-2.5 py-0.5 text-xs text-ink hover:border-gerua cursor-pointer"
                >
                  {selectedYear} <X className="h-3 w-3" />
                </button>
              )}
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

        {filteredPeriodicals.length === 0 ? (
          <div className="rounded-xl border border-border-subtle bg-surface p-12 text-center space-y-3">
            <p className="font-display text-2xl text-ink">{copy.catalog.noPeriodicalResults}</p>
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
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-5">
              {paginatedPeriodicals.map((item) => {
                const cardTag =
                  item.tags.find((t) => t.trim() !== "पत्र-पत्रिका") ||
                  item.publicationName ||
                  null;
                const displayTitle = pickLocalizedTitle(locale, item.title, item.subtitle);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActivePeriodical(item)}
                    className="group text-left rounded-lg border border-border-subtle bg-surface overflow-hidden flex flex-col hover:border-gerua transition-colors shadow-xs cursor-pointer"
                  >
                    <div className="relative w-full aspect-[3/4] bg-paper overflow-hidden border-b border-border-subtle">
                      <MagazineCoverImage
                        src={item.coverImageThumb || item.coverImage}
                        alt={displayTitle}
                        issueNumber={item.issueNumber || (item.issueYear ? String(item.issueYear) : "अंक")}
                        issuePeriod={item.publicationName || item.issuePeriod || "पत्र-पत्रिका"}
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

            {totalPages > 1 && (
              <nav
                aria-label="Periodicals Pagination"
                className="pt-4 border-t border-border-subtle flex flex-col sm:flex-row items-center justify-between gap-4"
              >
                <p className="text-xs text-ink-muted tabular-nums">
                  {copy.catalog.page} <strong className="text-ink">{safePage}</strong> /{" "}
                  {totalPages} · {rangeStart}–{rangeEnd} / {filteredPeriodicals.length}
                </p>

                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => goToPage(safePage - 1)}
                    disabled={safePage <= 1}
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
                        onClick={() => goToPage(slot)}
                        aria-current={slot === safePage ? "page" : undefined}
                        className={`min-w-8 h-8 px-2.5 rounded-md border text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                          slot === safePage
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
                    onClick={() => goToPage(safePage + 1)}
                    disabled={safePage >= totalPages}
                    className="inline-flex items-center gap-1 rounded-md border border-border-strong bg-pure px-3 py-1.5 text-xs font-medium text-ink hover:border-gerua hover:text-gerua disabled:opacity-45 disabled:pointer-events-none transition-colors cursor-pointer"
                  >
                    <span>{copy.catalog.next}</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </nav>
            )}
          </>
        )}
      </div>

      <MagazineDownloadModal
        magazine={
          activePeriodical
            ? {
                id: activePeriodical.id,
                slug: activePeriodical.slug,
                title: pickLocalizedTitle(
                  locale,
                  activePeriodical.title,
                  activePeriodical.subtitle
                ),
                tags: activePeriodical.tags,
                coverImage: activePeriodical.coverImage,
                coverImageThumb: activePeriodical.coverImageThumb,
                issueNumber:
                  activePeriodical.issueNumber ||
                  (activePeriodical.issueYear ? String(activePeriodical.issueYear) : "अंक"),
                issuePeriod:
                  activePeriodical.publicationName ||
                  activePeriodical.issuePeriod ||
                  "पत्र-पत्रिका",
              }
            : null
        }
        initialUser={initialUser}
        apiBasePath="/api/reader/periodicals"
        skipTag="पत्र-पत्रिका"
        onClose={() => setActivePeriodical(null)}
      />
    </div>
  );
}
