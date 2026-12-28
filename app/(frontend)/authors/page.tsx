import Link from "next/link";
import { MapPin } from "lucide-react";
import { Masthead } from "@/components/Masthead";
import { Footer } from "@/components/Footer";
import { getCopy, pickLocalizedName } from "@/lib/i18n";
import { getServerLocale } from "@/lib/i18n-server";
import { getAuthors, getPublishedPosts } from "@/lib/payload-queries";

export default async function AuthorsPage() {
  const [authors, posts, locale] = await Promise.all([
    getAuthors(),
    getPublishedPosts(200),
    getServerLocale(),
  ]);
  const copy = getCopy(locale);

  const countMap = new Map<string, number>();
  for (const p of posts) {
    countMap.set(p.authorId, (countMap.get(p.authorId) || 0) + 1);
  }

  return (
    <>
      <Masthead />
      <main className="flex-1 w-full">
        <div className="mx-auto max-w-[1560px] px-4 sm:px-6 lg:px-10 py-10 lg:py-14">
          <div className="border-b-2 border-ink pb-5 mb-10">
            <span className="text-xs font-semibold text-gerua">
              {copy.pages.authorsEyebrow}
            </span>
            <h1 className="font-display font-bold text-3xl md:text-5xl text-ink mt-1">
              {copy.pages.authorsTitle}
            </h1>
            <p className="font-reading text-lg text-ink-secondary mt-2 max-w-3xl">
              {copy.pages.authorsDesc}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {authors.map((author) => {
              const count = countMap.get(author.id) || 0;
              const displayName = pickLocalizedName(locale, author.name, author.nameEn);
              return (
                <Link
                  key={author.id}
                  href={`/authors/${author.slug}`}
                  className="group rounded-lg border border-border-subtle bg-surface/60 p-6 hover:border-gerua transition-colors flex flex-col"
                >
                  <div className="flex items-center gap-4">
                    <div className="h-16 w-16 rounded-full bg-gerua-soft border border-gerua/30 text-gerua font-display font-bold text-2xl flex items-center justify-center shrink-0 overflow-hidden">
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
                      <h2 className="font-display font-bold text-xl text-ink group-hover:text-gerua transition-colors truncate">
                        {displayName}
                      </h2>
                      {author.location && (
                        <p className="text-xs text-ink-muted inline-flex items-center gap-1 mt-0.5">
                          <MapPin className="h-3 w-3 shrink-0" />
                          <span className="truncate">{author.location}</span>
                        </p>
                      )}
                    </div>
                  </div>
                  {author.bio && (
                    <p className="mt-4 text-sm leading-[1.65] text-ink-secondary line-clamp-3">
                      {author.bio}
                    </p>
                  )}
                  <div className="mt-auto pt-4 flex items-center justify-between text-xs">
                    <span className="font-medium text-gerua">
                      {count} {copy.pages.publishedWorks}
                    </span>
                    {author.isEditorialBoard && (
                      <span className="rounded bg-haldi/15 text-haldi px-2 py-0.5 font-medium">
                        {copy.pages.editorialBoard}
                      </span>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
