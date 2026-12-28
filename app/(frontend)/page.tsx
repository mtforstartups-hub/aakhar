import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Feather,
  Library,
  Lock,
  ScrollText,
  Sparkles,
} from "lucide-react";
import { Masthead } from "@/components/Masthead";
import { Footer } from "@/components/Footer";
import { PostCard } from "@/components/PostCard";
import { NewsletterForm } from "@/components/NewsletterForm";
import { ImageLightbox } from "@/components/ImageLightbox";
import { getCopy, pickLocalizedName, pickLocalizedTitle } from "@/lib/i18n";
import { getServerLocale } from "@/lib/i18n-server";
import {
  getAuthors,
  getPublishedMagazines,
  getPublishedPosts,
} from "@/lib/payload-queries";
import { parseToc } from "@/lib/utils";

export default async function HomePage() {
  const [allPosts, allMagazines, allAuthors, locale] = await Promise.all([
    getPublishedPosts(40),
    getPublishedMagazines(),
    getAuthors(),
    getServerLocale(),
  ]);
  const copy = getCopy(locale);

  const genreShortcuts = [
    {
      href: "/magazines",
      title: copy.home.shortcuts.magTitle,
      sub: copy.home.shortcuts.magSub,
      icon: BookOpen,
    },
    {
      href: "/category/kavita-ghazal",
      title: copy.home.shortcuts.kavitaTitle,
      sub: copy.home.shortcuts.kavitaSub,
      icon: Feather,
    },
    {
      href: "/category/loksahitya",
      title: copy.home.shortcuts.lokTitle,
      sub: copy.home.shortcuts.lokSub,
      icon: ScrollText,
    },
    {
      href: "/category/katha-kahani",
      title: copy.home.shortcuts.kathaTitle,
      sub: copy.home.shortcuts.kathaSub,
      icon: Library,
    },
  ];

  const flagshipMag = allMagazines[0] || null;
  const flagshipToc = flagshipMag ? parseToc(flagshipMag.tocJson).slice(0, 6) : [];

  const poetryPosts = allPosts.filter((p) => p.format === "poetry").slice(0, 3);
  const featuredPoem = poetryPosts[0] || null;
  const featuredCouplet = featuredPoem
    ? featuredPoem.body.split(/\n\s*\n/)[0] || featuredPoem.excerpt
    : "";

  const kaithiStory = allPosts.find(
    (p) => p.slug === "bhojpuri-hamar-matribhasha-kaithi-devanagari"
  );
  const lukarStory = allPosts.find((p) => p.slug === "lukar-ke-hath-se-likhal-ank-1972");
  const ubuntuStory = allPosts.find(
    (p) => p.slug === "ubuntu-ham-bani-kahe-ki-hamani-ke-bani-ja"
  );
  const kenHaleStory = allPosts.find(
    (p) => p.slug === "sanskritik-aa-bauddhik-vividhata-ken-hale"
  );
  const rallyStory = allPosts.find(
    (p) => p.slug === "kahe-purabiya-aur-bihari-bhojpuri-hamani-sabhake-mahtari"
  );

  // Literary prose, editorial & stories shelf (excluding pure cultural rally event)
  const literaryProse = allPosts
    .filter(
      (p) =>
        (p.format === "article" || p.format === "story") &&
        p.slug !== "lukar-ke-hath-se-likhal-ank-1972"
    )
    .slice(0, 4);

  return (
    <>
      <Masthead />

      <main className="flex-1 w-full">
        {/* 1. Serene Literary Organization & E-Magazine Hero */}
        <section className="w-full border-b border-border-subtle bg-paper">
          <div className="mx-auto max-w-[1560px] px-4 sm:px-6 lg:px-10 py-10 lg:py-14">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              {/* Left: Literary Identity & Genre Discovery (7 cols) */}
              <div className="lg:col-span-7 space-y-6">
                <div className="inline-flex items-center gap-2 rounded-full border border-haldi/40 bg-surface px-3.5 py-1 text-xs font-semibold text-haldi">
                  <span>❖</span>
                  <span>{copy.home.heroBadge}</span>
                </div>

                <h1 className="font-display font-bold text-4xl sm:text-5xl lg:text-[3.45rem] leading-[1.28] text-ink">
                  {copy.home.heroTitle}
                </h1>

                <p className="font-reading text-xl leading-[1.75] text-ink-secondary max-w-2xl">
                  {copy.home.heroSubtitle}
                </p>

                <div className="flex flex-wrap items-center gap-3.5 pt-1">
                  {flagshipMag ? (
                    <Link
                      href={`/magazines/${flagshipMag.slug}`}
                      className="inline-flex items-center gap-2 rounded-md bg-gerua px-6 py-3 text-sm font-semibold text-pure hover:bg-gerua-hover transition-colors shadow-sm"
                    >
                      <BookOpen className="h-4 w-4" />
                      <span>{copy.home.heroPrimaryCta}</span>
                    </Link>
                  ) : (
                    <Link
                      href="/magazines"
                      className="inline-flex items-center gap-2 rounded-md bg-gerua px-6 py-3 text-sm font-semibold text-pure hover:bg-gerua-hover transition-colors shadow-sm"
                    >
                      <BookOpen className="h-4 w-4" />
                      <span>{copy.home.heroBrowseCta}</span>
                    </Link>
                  )}
                  <Link
                    href="/explore"
                    className="inline-flex items-center gap-2 rounded-md border border-border-strong bg-pure px-5 py-3 text-sm font-medium text-ink hover:border-gerua hover:text-gerua transition-colors"
                  >
                    <span>{copy.home.heroAllLitCta}</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>

                {/* 4-Card Literary Shelf Shortcuts */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4">
                  {genreShortcuts.map((item) => {
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className="group rounded-lg border border-border-subtle bg-surface/70 p-3.5 hover:border-gerua transition-colors flex flex-col gap-1.5"
                      >
                        <Icon className="h-4 w-4 text-gerua" />
                        <span className="font-display font-semibold text-sm text-ink group-hover:text-gerua leading-snug">
                          {item.title}
                        </span>
                        <span className="text-[11px] text-ink-muted">{item.sub}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>

              {/* Right: Flagship Magazine Cover + Couplet Card (5 cols) */}
              <div className="lg:col-span-5 flex flex-col gap-6 items-center lg:items-end">
                {flagshipMag && (
                  <Link
                    href={`/magazines/${flagshipMag.slug}`}
                    className="group relative block w-full max-w-[360px]"
                  >
                    <div className="absolute inset-0 translate-x-3 translate-y-3 rounded-md border border-border-strong bg-surface" />
                    <div className="relative overflow-hidden rounded-md border-2 border-ink bg-paper shadow-xl aspect-[3/4] flex flex-col">
                      <div className="bg-gerua text-pure px-4 py-2 flex items-center justify-between text-xs font-medium">
                        <span>{flagshipMag.issuePeriod}</span>
                        <span>
                          {flagshipMag.volume} · {flagshipMag.issueNumber}
                        </span>
                      </div>
                      <div className="p-4 text-center border-b border-border-subtle bg-[#FFFDF9]">
                        <p className="font-display font-extrabold text-5xl text-[#1E1B18] leading-[1.15]">
                          आखर
                        </p>
                        <p className="text-xs text-[#B33A22] font-medium mt-1">
                          एगो डेग भोजपुरी साहित्य खातिर
                        </p>
                      </div>
                      <div className="relative flex-1 overflow-hidden">
                        <img
                          src={flagshipMag.coverImage || "/brand/folk-aakhar-banner.jpg"}
                          alt={flagshipMag.title}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                        />
                        <div className="absolute bottom-3 left-3 right-3 rounded bg-ink/90 text-paper px-3 py-2 flex items-center justify-between text-xs">
                          <span>
                            {flagshipMag.pageCount} {copy.home.pagesSuffix}
                          </span>
                          <span className="inline-flex items-center gap-1 text-haldi font-medium">
                            <Lock className="h-3 w-3" />
                            {copy.home.freePagesLabel.replace(
                              "{n}",
                              String(flagshipMag.freePreviewPages)
                            )}
                          </span>
                        </div>
                      </div>
                      <div className="bg-surface px-4 py-2 text-[11px] text-ink-muted flex justify-between">
                        <span>{copy.home.digitalEpatrika}</span>
                        <span className="text-gerua font-semibold">
                          {flagshipMag.isPaid ? `₹${flagshipMag.priceInr} · ` : ""}
                          {copy.home.flipReadArrow}
                        </span>
                      </div>
                    </div>
                  </Link>
                )}

                {featuredPoem && (
                  <div className="w-full max-w-[360px] rounded-lg border border-border-strong bg-surface p-5 space-y-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-haldi">{copy.home.coupletLabel}</span>
                      <span className="text-ink-muted">{featuredPoem.title}</span>
                    </div>
                    <p className="font-reading text-lg leading-[1.9] text-ink whitespace-pre-line">
                      {featuredCouplet}
                    </p>
                    <div className="flex items-center justify-between text-xs pt-1 border-t border-border-subtle">
                      <span className="font-medium text-ink-secondary">
                        —{" "}
                        {featuredPoem.author
                          ? pickLocalizedName(
                              locale,
                              featuredPoem.author.name,
                              featuredPoem.author.nameEn
                            )
                          : ""}
                      </span>
                      <Link
                        href={`/read/${featuredPoem.slug}`}
                        className="font-semibold text-gerua hover:underline"
                      >
                        {copy.home.fullGhazal}
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* 2. Full-Bleed Digital Magazine, Books & Archival Heritage Band */}
        {flagshipMag && (
          <section className="w-full bg-surface border-b border-border-subtle">
            <div className="mx-auto max-w-[1560px] px-4 sm:px-6 lg:px-10 py-12 lg:py-16">
              <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border-strong pb-3 mb-8">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-gerua">
                    <BookOpen className="h-3.5 w-3.5" />
                    {copy.home.magSectionBadge}
                  </span>
                  <h2 className="font-display font-bold text-3xl md:text-4xl text-ink mt-1">
                    {copy.home.magSectionTitle}
                  </h2>
                </div>
                <Link
                  href="/magazines"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-gerua hover:underline"
                >
                  {copy.home.seeAllIssues} <ArrowRight className="h-4 w-4" />
                </Link>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                {/* Flagship Magazine TOC & CTA (6 cols) */}
                <div className="lg:col-span-6 rounded-xl border border-border-strong bg-paper p-6 md:p-8 space-y-5">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
                    <span className="rounded bg-gerua text-pure px-2.5 py-1">
                      {copy.home.latestIssue}
                    </span>
                    <span className="rounded bg-surface border border-border-subtle px-2.5 py-1 text-ink-secondary">
                      {flagshipMag.pageCount} {copy.home.pagesSuffix} (3D Flipbook)
                    </span>
                    <span className="rounded bg-haldi/15 text-haldi border border-haldi/30 px-2.5 py-1">
                      {copy.home.freePagesLabel.replace(
                        "{n}",
                        String(flagshipMag.freePreviewPages)
                      )}
                    </span>
                  </div>

                  <h3 className="font-display font-bold text-2xl md:text-3xl leading-[1.35] text-ink">
                    {pickLocalizedTitle(locale, flagshipMag.title, flagshipMag.subtitle)}
                  </h3>
                  <p className="font-reading text-lg leading-[1.75] text-ink-secondary">
                    {flagshipMag.description}
                  </p>

                  {flagshipToc.length > 0 && (
                    <div className="rounded border border-border-subtle bg-surface/60 p-4">
                      <p className="text-xs font-semibold text-ink-muted mb-2.5">
                        {copy.home.tocHeading}
                      </p>
                      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-sm">
                        {flagshipToc.map((entry, idx) => (
                          <li
                            key={`${entry.title}-${idx}`}
                            className="flex items-baseline justify-between gap-2 border-b border-border-subtle/70 pb-1"
                          >
                            <span className="text-ink truncate">{entry.title}</span>
                            <span className="text-xs text-gerua font-medium shrink-0 tabular-nums">
                              पृ. {entry.page}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <Link
                      href={`/magazines/${flagshipMag.slug}`}
                      className="inline-flex items-center gap-2 rounded-md bg-gerua px-6 py-3 text-sm font-semibold text-pure hover:bg-gerua-hover transition-colors"
                    >
                      <BookOpen className="h-4 w-4" />
                      <span>{copy.home.flipReadCta}</span>
                    </Link>
                    <Link
                      href="/magazines"
                      className="inline-flex items-center gap-2 rounded-md border border-border-strong bg-pure px-5 py-3 text-sm font-medium text-ink hover:border-gerua hover:text-gerua transition-colors"
                    >
                      {copy.home.allIssuesArchive}
                    </Link>
                  </div>
                </div>

                {/* Archival Companion: Lukar 1972 (3 cols) */}
                {lukarStory && (
                  <article className="lg:col-span-3 rounded-xl border border-border-subtle bg-paper p-4 flex flex-col h-full">
                    <span className="text-xs font-semibold text-haldi mb-2">
                      {copy.home.heritage1972}
                    </span>
                    {lukarStory.coverImage && (
                      <ImageLightbox
                        src={lukarStory.coverImage}
                        alt={lukarStory.title}
                        caption="लुकार — मनोरंजन स्मृति अंक 27 (साल 1972, हस्त लिखित)"
                        aspectClass="aspect-[4/5]"
                      />
                    )}
                    <h4 className="font-display font-semibold text-lg leading-[1.4] text-ink mt-3">
                      <Link href={`/read/${lukarStory.slug}`} className="hover:text-gerua">
                        {lukarStory.title}
                      </Link>
                    </h4>
                    <Link
                      href={`/read/${lukarStory.slug}`}
                      className="mt-auto pt-3 text-xs font-medium text-gerua hover:underline inline-flex items-center gap-1"
                    >
                      {copy.home.readHeritageStory} <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </article>
                )}

                {/* Heritage Companion: Kaithi Mother Tongue (3 cols) */}
                {kaithiStory && (
                  <article className="lg:col-span-3 rounded-xl border border-border-subtle bg-paper p-4 flex flex-col h-full">
                    <span className="text-xs font-semibold text-neel mb-2">
                      {copy.home.scriptKaithi}
                    </span>
                    {kaithiStory.coverImage && (
                      <ImageLightbox
                        src={kaithiStory.coverImage}
                        alt={kaithiStory.title}
                        caption="भोजपुरी हमार माई भाषा ह — कैथी आ देवनागरी"
                        aspectClass="aspect-[4/5]"
                      />
                    )}
                    <h4 className="font-display font-semibold text-lg leading-[1.4] text-ink mt-3">
                      <Link href={`/read/${kaithiStory.slug}`} className="hover:text-gerua">
                        {kaithiStory.title}
                      </Link>
                    </h4>
                    <Link
                      href={`/read/${kaithiStory.slug}`}
                      className="mt-auto pt-3 text-xs font-medium text-gerua hover:underline inline-flex items-center gap-1"
                    >
                      {copy.home.readFullArticle} <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </article>
                )}
              </div>
            </div>
          </section>
        )}

        {/* 3. Hindwi-Inspired Poetry, Ghazals & Nirgun Showcase */}
        {poetryPosts.length > 0 && (
          <section className="w-full border-b border-border-subtle">
            <div className="mx-auto max-w-[1560px] px-4 sm:px-6 lg:px-10 py-12 lg:py-16">
              <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border-strong pb-3 mb-8">
                <div>
                  <span className="text-xs font-semibold text-haldi">
                    {copy.home.poetryBadge}
                  </span>
                  <h2 className="font-display font-bold text-3xl md:text-4xl text-ink mt-1">
                    {copy.home.poetryTitle}
                  </h2>
                </div>
                <Link
                  href="/category/kavita-ghazal"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-gerua hover:underline"
                >
                  {copy.home.seeAllPoetry} <ArrowRight className="h-4 w-4" />
                </Link>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
                {poetryPosts.map((poem) => {
                  const firstStanza = poem.body.split(/\n\s*\n/)[0] || poem.excerpt;
                  return (
                    <article
                      key={poem.id}
                      className="rounded-lg border border-border-subtle bg-surface/65 p-5 flex flex-col hover:border-border-strong transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2 mb-3">
                        {poem.category && (
                          <span className="rounded bg-gerua-soft px-2.5 py-0.5 text-xs font-medium text-gerua">
                            {pickLocalizedName(locale, poem.category.name, poem.category.nameEn)}
                          </span>
                        )}
                        <span className="text-haldi text-sm">❖</span>
                      </div>

                      <h3 className="font-display font-bold text-2xl leading-[1.38] text-ink hover:text-gerua transition-colors">
                        <Link href={`/read/${poem.slug}`}>{poem.title}</Link>
                      </h3>

                      {poem.author && (
                        <Link
                          href={`/authors/${poem.author.slug}`}
                          className="text-sm font-medium text-ink-secondary hover:text-gerua mt-1"
                        >
                          — {pickLocalizedName(locale, poem.author.name, poem.author.nameEn)}
                        </Link>
                      )}

                      <blockquote className="mt-4 mb-5 border-l-2 border-haldi pl-4 font-reading text-lg leading-[2.0] text-ink whitespace-pre-line">
                        {firstStanza}
                      </blockquote>

                      {poem.cardImage && (
                        <div className="mb-4">
                          <ImageLightbox
                            src={poem.cardImage}
                            alt={`${poem.title} — ${poem.author?.name || ""}`}
                            caption={`${poem.title} · ${poem.author?.name || ""}`}
                            aspectClass="aspect-[4/3]"
                          />
                        </div>
                      )}

                      <Link
                        href={`/read/${poem.slug}`}
                        className="mt-auto inline-flex items-center gap-1.5 text-sm font-semibold text-gerua hover:underline"
                      >
                        {copy.home.readFullWork} <ArrowRight className="h-4 w-4" />
                      </Link>
                    </article>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* 4. Pratilipi-Inspired Stories, Essays & Editorial Reading Shelf */}
        <section className="w-full border-b border-border-subtle">
          <div className="mx-auto max-w-[1560px] px-4 sm:px-6 lg:px-10 py-12 lg:py-16">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border-strong pb-3 mb-8">
              <div>
                <span className="text-xs font-semibold text-gerua">
                  {copy.home.proseBadge}
                </span>
                <h2 className="font-display font-bold text-3xl md:text-4xl text-ink mt-1">
                  {copy.home.proseTitle}
                </h2>
              </div>
              <Link
                href="/explore"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-gerua hover:underline"
              >
                {copy.home.fullArchive} <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-7">
              {literaryProse.map((post) => (
                <PostCard key={post.id} post={post} locale={locale} />
              ))}
            </div>
          </div>
        </section>

        {/* 5. Full-Bleed Folk Art Banner + Literary Thought Cards */}
        <section className="w-full bg-surface border-b border-border-subtle">
          <div className="mx-auto max-w-[1560px] px-4 sm:px-6 lg:px-10 py-12 lg:py-16 space-y-10">
            <div className="overflow-hidden rounded-lg border-2 border-ink shadow-md bg-paper">
              <img
                src="/brand/folk-aakhar-banner.jpg"
                alt="लोककला शैली में आखर — Aakhar Folk Art Banner"
                className="w-full h-auto max-h-[380px] object-cover"
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              {kenHaleStory && (
                <div className="lg:col-span-6 rounded-lg border border-border-subtle bg-paper p-6 md:p-8 flex flex-col sm:flex-row gap-6 items-center">
                  {kenHaleStory.coverImage && (
                    <div className="w-full sm:w-44 shrink-0">
                      <ImageLightbox
                        src={kenHaleStory.coverImage}
                        alt={kenHaleStory.title}
                        caption="केन हाल (वर्ल्ड लिटरेचर टुडे, 2007) — भोजपुरी में उल्था"
                        aspectClass="aspect-[4/5]"
                      />
                    </div>
                  )}
                  <div>
                    <span className="text-xs font-semibold text-gerua">{copy.home.quoteLabel}</span>
                    <p className="font-reading text-xl leading-[1.85] text-ink mt-2">
                      “सांस्कृतिक आ बौद्धिक विविधता के बिनास के सबसे बाउर प्रभाव, भाषा सभ प पड़ि
                      रहल बा।”
                    </p>
                    <p className="text-sm text-ink-secondary mt-3">
                      — केन हाल, वर्ल्ड लिटरेचर टुडे (2007)
                    </p>
                    <Link
                      href={`/read/${kenHaleStory.slug}`}
                      className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-gerua hover:underline"
                    >
                      {copy.home.readDiscussion} <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              )}

              {ubuntuStory && (
                <div className="lg:col-span-6 rounded-lg border border-border-subtle bg-paper p-6 md:p-8 flex flex-col sm:flex-row gap-6 items-center">
                  {ubuntuStory.coverImage && (
                    <div className="w-full sm:w-44 shrink-0">
                      <ImageLightbox
                        src={ubuntuStory.coverImage}
                        alt={ubuntuStory.title}
                        caption="उबुंतू — हम बानी काहें कि हमनी के बानी जा (नबीन कुमार)"
                        aspectClass="aspect-[4/5]"
                      />
                    </div>
                  )}
                  <div>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-haldi">
                      <Sparkles className="h-3.5 w-3.5" />
                      {copy.home.thoughtBadge}
                    </span>
                    <h3 className="font-display font-bold text-2xl leading-[1.35] text-ink mt-2">
                      “हम बानी काहें कि हमनी के बानी जा”
                    </h3>
                    <p className="text-sm text-ink-secondary mt-2 leading-[1.7]">
                      {ubuntuStory.excerpt}
                    </p>
                    <Link
                      href={`/read/${ubuntuStory.slug}`}
                      className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-gerua hover:underline"
                    >
                      {copy.home.readAuthorArticle} <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 6. Authors Directory + Cultural Movement Spotlight */}
        <section className="w-full bg-paper border-b border-border-subtle">
          <div className="mx-auto max-w-[1560px] px-4 sm:px-6 lg:px-10 py-12 lg:py-16 space-y-12">
            <div>
              <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border-strong pb-3 mb-7">
                <h2 className="font-display font-bold text-2xl md:text-3xl text-ink">
                  {copy.home.authorsTitle}
                </h2>
                <Link
                  href="/authors"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-gerua hover:underline"
                >
                  {copy.home.seeAllAuthors} <ArrowRight className="h-4 w-4" />
                </Link>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {allAuthors.slice(0, 8).map((author) => {
                  const displayName = pickLocalizedName(locale, author.name, author.nameEn);
                  return (
                    <Link
                      key={author.id}
                      href={`/authors/${author.slug}`}
                      className="group rounded-lg border border-border-subtle bg-surface/60 p-4 hover:border-gerua transition-colors flex items-center gap-3.5"
                    >
                      <div className="h-12 w-12 rounded-full bg-gerua-soft border border-gerua/20 text-gerua font-display font-bold text-xl flex items-center justify-center shrink-0 overflow-hidden">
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
                        <p className="text-xs text-ink-muted truncate">
                          {author.location || copy.home.aakharFamily}
                        </p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>

            {rallyStory && (
              <div className="rounded-xl border border-border-subtle bg-surface p-6 md:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-5">
                  {rallyStory.coverImage && (
                    <img
                      src={rallyStory.coverImage}
                      alt={rallyStory.title}
                      className="w-full rounded-lg border border-border-strong aspect-[16/10] object-cover"
                    />
                  )}
                </div>
                <div className="lg:col-span-7 space-y-3">
                  <span className="text-xs font-semibold text-gerua">
                    {copy.home.campaignBadge}
                  </span>
                  <h2 className="font-display font-bold text-2xl md:text-3xl text-ink leading-[1.35]">
                    {rallyStory.title}
                  </h2>
                  <p className="font-reading text-lg leading-[1.75] text-ink-secondary">
                    {rallyStory.excerpt}
                  </p>
                  <div className="pt-1 flex flex-wrap gap-4">
                    <Link
                      href={`/read/${rallyStory.slug}`}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-gerua hover:underline"
                    >
                      {copy.home.readCampaign} <ArrowRight className="h-4 w-4" />
                    </Link>
                    <Link
                      href="/about"
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-gerua"
                    >
                      {copy.home.aboutAakhar}
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* 7. Call for Manuscripts & Newsletter Strip */}
        <section className="w-full">
          <div className="mx-auto max-w-[1560px] px-4 sm:px-6 lg:px-10 py-14 lg:py-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 rounded-xl border border-border-strong bg-surface p-7 md:p-10">
              <div className="lg:col-span-6 space-y-4 lg:border-r lg:border-border-subtle lg:pr-8">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-gerua">
                  <Feather className="h-4 w-4" />
                  {copy.home.submitBadge}
                </span>
                <h2 className="font-display font-bold text-2xl md:text-3xl text-ink">
                  {copy.home.submitTitle}
                </h2>
                <p className="font-reading text-lg leading-[1.7] text-ink-secondary">
                  {copy.home.submitDesc}
                </p>
                <Link
                  href="/submit"
                  className="inline-flex items-center gap-2 rounded-md bg-gerua px-5 py-2.5 text-sm font-semibold text-pure hover:bg-gerua-hover transition-colors"
                >
                  <Feather className="h-4 w-4" />
                  <span>{copy.topBar.submitWork}</span>
                </Link>
              </div>

              <div className="lg:col-span-6 space-y-4 flex flex-col justify-center">
                <span className="text-xs font-semibold text-haldi">
                  {copy.home.newsletterBadge}
                </span>
                <h2 className="font-display font-bold text-2xl md:text-3xl text-ink">
                  {copy.home.newsletterTitle}
                </h2>
                <p className="text-sm leading-[1.7] text-ink-secondary">
                  {copy.home.newsletterDesc}
                </p>
                <NewsletterForm />
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
