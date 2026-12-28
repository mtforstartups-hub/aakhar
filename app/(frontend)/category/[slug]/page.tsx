import { notFound } from "next/navigation";
import { Suspense } from "react";
import Link from "next/link";
import { Masthead } from "@/components/Masthead";
import { Footer } from "@/components/Footer";
import { PostCard } from "@/components/PostCard";
import { getCopy, pickLocalizedName } from "@/lib/i18n";
import { getServerLocale } from "@/lib/i18n-server";
import { getCategories, getCategoryBySlug, getPostsByCategory } from "@/lib/payload-queries";

interface CategoryPageProps {
  params: Promise<{ slug: string }>;
}

async function CategoryContent({ params }: CategoryPageProps) {
  const { slug } = await params;
  const [category, allCategories, locale] = await Promise.all([
    getCategoryBySlug(slug),
    getCategories(),
    getServerLocale(),
  ]);
  const copy = getCopy(locale);

  if (!category) notFound();
  const posts = await getPostsByCategory(category.id, 40);

  return (
    <div className="mx-auto max-w-[1560px] px-4 sm:px-6 lg:px-10 py-10 lg:py-12">
      <div className="border-b-2 border-ink pb-6 mb-8">
        <p className="text-xs font-semibold text-gerua">
          {copy.pages.categoryEyebrow} · {category.nameEn || category.section}
        </p>
        <h1 className="font-display font-bold text-3xl md:text-5xl text-ink mt-1">
          {pickLocalizedName(locale, category.name, category.nameEn)}
        </h1>
        {category.description && (
          <p className="font-reading text-lg text-ink-secondary mt-3 max-w-3xl">
            {category.description}
          </p>
        )}

        <div className="flex flex-wrap gap-2 mt-6">
          {allCategories.map((c) => (
            <Link
              key={c.id}
              href={`/category/${c.slug}`}
              className={`rounded-full px-3.5 py-1 text-xs font-medium border transition-colors ${
                c.slug === category.slug
                  ? "bg-gerua text-pure border-gerua"
                  : "bg-surface text-ink-secondary border-border-subtle hover:border-gerua"
              }`}
            >
              {pickLocalizedName(locale, c.name, c.nameEn)}
            </Link>
          ))}
        </div>
      </div>

      {posts.length === 0 ? (
        <div className="rounded-lg border border-border-subtle bg-surface p-12 text-center">
          <p className="font-display text-xl text-ink">{copy.pages.categoryEmpty}</p>
          <Link
            href="/submit"
            className="mt-4 inline-flex items-center rounded-md bg-gerua px-5 py-2 text-sm font-medium text-pure hover:bg-gerua-hover"
          >
            {copy.topBar.submitWork}
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-7">
          {posts.map((post) => (
            <PostCard key={post.id} post={post} locale={locale} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function CategoryPage({ params }: CategoryPageProps) {
  return (
    <>
      <Masthead />
      <main className="flex-1 w-full">
        <Suspense
          fallback={
            <div className="mx-auto max-w-[1560px] px-6 py-16 text-ink-muted">लोड हो रहल बा…</div>
          }
        >
          <CategoryContent params={params} />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
