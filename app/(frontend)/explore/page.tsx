import Link from "next/link";
import { Suspense } from "react";
import { BookOpen, MapPin, Search } from "lucide-react";
import { Masthead } from "@/components/Masthead";
import { Footer } from "@/components/Footer";
import { PostCard } from "@/components/PostCard";
import { getCopy, pickLocalizedName, pickLocalizedTitle } from "@/lib/i18n";
import { getServerLocale } from "@/lib/i18n-server";
import {
  getAuthors,
  getCategories,
  getPublishedMagazines,
  getPublishedPosts,
} from "@/lib/payload-queries";
import { parseToc } from "@/lib/utils";

interface ExploreProps {
  searchParams: Promise<{ q?: string; format?: string; category?: string }>;
}

function matchesAllTokens(haystack: string, tokens: string[]): boolean {
  if (tokens.length === 0) return true;
  const lower = haystack.toLowerCase();
  return tokens.every((tok) => lower.includes(tok));
}

async function ExploreResults({ searchParams }: ExploreProps) {
  const sp = await searchParams;
  const rawQuery = (sp.q || "").trim();
  const tokens = rawQuery.toLowerCase().split(/\s+/).filter(Boolean);
  const format = (sp.format || "").trim();
  const categorySlug = (sp.category || "").trim();

  const [posts, magazines, authors, categories, locale] = await Promise.all([
    getPublishedPosts(100),
    getPublishedMagazines(),
    getAuthors(),
    getCategories(),
    getServerLocale(),
  ]);
  const copy = getCopy(locale);

  const filteredPosts = posts.filter((post) => {
    if (format && post.format !== format) return false;
    if (categorySlug && post.category?.slug !== categorySlug) return false;
    if (tokens.length > 0) {
      const hay = [
        post.title,
        post.subtitle || "",
        post.excerpt,
        post.body,
        post.slug,
        post.format,
        post.author?.name || "",
        post.author?.nameEn || "",
        post.category?.name || "",
        post.category?.nameEn || "",
        post.category?.slug || "",
      ].join(" ");
      return matchesAllTokens(hay, tokens);
    }
    return true;
  });

  const matchedMagazines =
    tokens.length > 0
      ? magazines.filter((mag) => {
          const tocText = parseToc(mag.tocJson)
            .map((t) => `${t.title} ${t.author || ""} ${t.section || ""}`)
            .join(" ");
          const hay = [
            mag.title,
            mag.subtitle || "",
            mag.description || "",
            mag.issuePeriod || "",
            mag.slug,
            tocText,
          ].join(" ");
          return matchesAllTokens(hay, tokens);
        })
      : [];

  const matchedAuthors =
    tokens.length > 0
      ? authors.filter((a) => {
          const hay = [a.name, a.nameEn || "", a.location || "", a.bio || "", a.slug].join(" ");
          return matchesAllTokens(hay, tokens);
        })
      : [];

  const totalMatches = filteredPosts.length + matchedMagazines.length + matchedAuthors.length;

  const formats = [
    { key: "", label: copy.pages.exploreFormats.all },
    { key: "article", label: copy.pages.exploreFormats.article },
    { key: "poetry", label: copy.pages.exploreFormats.poetry },
    { key: "story", label: copy.pages.exploreFormats.story },
    { key: "news", label: copy.pages.exploreFormats.news },
  ];

  return (
    <div className="mx-auto max-w-[1560px] px-4 sm:px-6 lg:px-10 py-10 lg:py-12 space-y-10">
      <div className="border-b-2 border-ink pb-5 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div>
          <span className="text-xs font-semibold text-gerua">
            {copy.pages.exploreEyebrow}
          </span>
          <h1 className="font-display font-bold text-3xl md:text-4xl text-ink mt-1">
            {rawQuery
              ? `“${rawQuery}” ${copy.pages.exploreQuerySuffix}`
              : copy.pages.exploreDefaultTitle}
          </h1>
          <p className="text-sm text-ink-secondary mt-1.5">
            {locale === "en"
              ? rawQuery
                ? `${totalMatches} results (${filteredPosts.length} works, ${matchedMagazines.length} issues, ${matchedAuthors.length} authors).`
                : `${filteredPosts.length} published works.`
              : rawQuery
                ? `कुल ${totalMatches} परिणाम मिलल (${filteredPosts.length} रचना, ${matchedMagazines.length} ई-पत्रिका, ${matchedAuthors.length} रचनाकार)।`
                : `कुल ${filteredPosts.length} प्रकाशित रचना।`}
          </p>
        </div>

        <form action="/explore" method="GET" className="w-full lg:w-96 relative flex items-center">
          <input
            type="text"
            name="q"
            defaultValue={rawQuery}
            placeholder={copy.pages.explorePlaceholder}
            className="w-full rounded-md border border-border-strong bg-pure pl-4 pr-12 py-2.5 text-sm text-ink focus:border-gerua focus:outline-none"
          />
          <button
            type="submit"
            aria-label={copy.header.searchSubmit}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 h-8 w-8 rounded bg-gerua text-pure inline-flex items-center justify-center hover:bg-gerua-hover cursor-pointer"
          >
            <Search className="h-4 w-4" />
          </button>
        </form>
      </div>

      {/* Filters */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-ink-muted mr-1">
            {copy.pages.exploreFormatLabel}
          </span>
          {formats.map((f) => {
            const active = format === f.key;
            const qs = new URLSearchParams();
            if (rawQuery) qs.set("q", rawQuery);
            if (categorySlug) qs.set("category", categorySlug);
            if (f.key) qs.set("format", f.key);
            return (
              <Link
                key={f.key || "all"}
                href={`/explore${qs.toString() ? `?${qs.toString()}` : ""}`}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium border transition-colors ${
                  active
                    ? "bg-gerua text-pure border-gerua"
                    : "bg-pure text-ink-secondary border-border-strong hover:border-gerua hover:text-gerua"
                }`}
              >
                {f.label}
              </Link>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-ink-muted mr-1">
            {copy.pages.exploreCategoryLabel}
          </span>
          <Link
            href={`/explore${
              rawQuery || format
                ? `?${new URLSearchParams({
                    ...(rawQuery ? { q: rawQuery } : {}),
                    ...(format ? { format } : {}),
                  }).toString()}`
                : ""
            }`}
            className={`rounded-full px-3.5 py-1 text-xs font-medium border transition-colors ${
              !categorySlug
                ? "bg-ink text-paper border-ink"
                : "bg-surface text-ink-secondary border-border-subtle hover:border-gerua"
            }`}
          >
            {copy.pages.exploreAllCategories}
          </Link>
          {categories.map((cat) => {
            const qs = new URLSearchParams({ category: cat.slug });
            if (format) qs.set("format", format);
            if (rawQuery) qs.set("q", rawQuery);
            return (
              <Link
                key={cat.id}
                href={`/explore?${qs.toString()}`}
                className={`rounded-full px-3.5 py-1 text-xs font-medium border transition-colors ${
                  categorySlug === cat.slug
                    ? "bg-ink text-paper border-ink"
                    : "bg-surface text-ink-secondary border-border-subtle hover:border-gerua"
                }`}
              >
                {pickLocalizedName(locale, cat.name, cat.nameEn)}
              </Link>
            );
          })}
        </div>
      </div>

      {/* Matching E-Magazines */}
      {matchedMagazines.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display font-bold text-2xl text-ink border-b border-border-strong pb-2 inline-flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-gerua" />
            {copy.pages.exploreMagResults} ({matchedMagazines.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {matchedMagazines.map((mag) => (
              <Link
                key={mag.id}
                href={`/magazines/${mag.slug}`}
                className="group rounded-lg border border-border-strong bg-surface p-4 hover:border-gerua transition-colors flex items-center gap-4"
              >
                <img
                  src={mag.coverImage || "/brand/folk-aakhar-banner.jpg"}
                  alt={pickLocalizedTitle(locale, mag.title, mag.subtitle)}
                  className="h-24 w-20 object-cover rounded border border-border-subtle shrink-0"
                />
                <div className="min-w-0">
                  <span className="text-xs font-medium text-gerua">{mag.issuePeriod}</span>
                  <h3 className="font-display font-bold text-lg text-ink group-hover:text-gerua line-clamp-2">
                    {pickLocalizedTitle(locale, mag.title, mag.subtitle)}
                  </h3>
                  <p className="text-xs text-ink-muted mt-1">
                    {mag.pageCount} {copy.home.pagesSuffix} (Flipbook)
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Matching Authors */}
      {matchedAuthors.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-display font-bold text-2xl text-ink border-b border-border-strong pb-2">
            {copy.pages.exploreAuthorResults} ({matchedAuthors.length})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {matchedAuthors.map((author) => {
              const displayName = pickLocalizedName(locale, author.name, author.nameEn);
              return (
                <Link
                  key={author.id}
                  href={`/authors/${author.slug}`}
                  className="group rounded-lg border border-border-subtle bg-surface p-4 hover:border-gerua transition-colors flex items-center gap-3"
                >
                  <div className="h-11 w-11 rounded-full bg-gerua-soft text-gerua font-display font-bold text-lg flex items-center justify-center shrink-0 overflow-hidden">
                    {author.avatarUrl ? (
                      <img
                        src={author.avatarUrl}
                        alt={displayName}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      displayName.slice(0, 1)
                    )}
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-display font-semibold text-base text-ink group-hover:text-gerua truncate">
                      {displayName}
                    </h3>
                    {author.location && (
                      <p className="text-xs text-ink-muted inline-flex items-center gap-1 truncate">
                        <MapPin className="h-3 w-3 shrink-0" />
                        {author.location}
                      </p>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Posts Results */}
      <section className="space-y-4">
        {rawQuery && (
          <h2 className="font-display font-bold text-2xl text-ink border-b border-border-strong pb-2">
            {copy.pages.explorePostResults} ({filteredPosts.length})
          </h2>
        )}
        {filteredPosts.length === 0 && matchedMagazines.length === 0 && matchedAuthors.length === 0 ? (
          <div className="rounded-lg border border-border-subtle bg-surface p-12 text-center">
            <p className="font-display text-2xl text-ink">{copy.pages.exploreEmpty}</p>
            <p className="text-sm text-ink-secondary mt-2">{copy.pages.exploreEmptyHint}</p>
            <Link
              href="/explore"
              className="mt-5 inline-flex items-center rounded-md bg-gerua px-5 py-2 text-sm font-medium text-pure hover:bg-gerua-hover"
            >
              {copy.pages.exploreResetBtn}
            </Link>
          </div>
        ) : filteredPosts.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-7">
            {filteredPosts.map((post) => (
              <PostCard key={post.id} post={post} locale={locale} />
            ))}
          </div>
        ) : null}
      </section>
    </div>
  );
}

export default function ExplorePage({ searchParams }: ExploreProps) {
  return (
    <>
      <Masthead />
      <main className="flex-1 w-full">
        <Suspense
          fallback={
            <div className="mx-auto max-w-[1560px] px-6 py-16 text-ink-muted">
              रचना लोड हो रहल बा…
            </div>
          }
        >
          <ExploreResults searchParams={searchParams} />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
