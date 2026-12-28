import Link from "next/link";
import { Clock } from "lucide-react";
import { getCopy, pickLocalizedName, type Locale } from "@/lib/i18n";
import type { PostWithRelations } from "@/lib/types";
import { formatBhojpuriDate } from "@/lib/utils";

interface PostCardProps {
  post: PostWithRelations;
  locale?: Locale;
  showImage?: boolean;
  compact?: boolean;
}

export function PostCard({
  post,
  locale = "bho",
  showImage = true,
  compact = false,
}: PostCardProps) {
  const copy = getCopy(locale);

  return (
    <article className="group flex flex-col h-full border-b border-border-subtle pb-5">
      {showImage && post.coverImage && (
        <Link
          href={`/read/${post.slug}`}
          className="block overflow-hidden rounded border border-border-subtle bg-surface mb-3.5 aspect-[16/10]"
        >
          <img
            src={post.coverImage}
            alt={post.title}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </Link>
      )}

      <div className="flex items-center gap-2 mb-2 flex-wrap">
        {post.isBreaking && (
          <span className="inline-flex items-center gap-1 rounded bg-breaking/10 px-2 py-0.5 text-xs font-medium text-breaking">
            <span className="h-1.5 w-1.5 rounded-full bg-breaking" />
            {copy.postCard.breaking}
          </span>
        )}
        {post.category && (
          <Link
            href={`/category/${post.category.slug}`}
            className="rounded bg-gerua-soft px-2 py-0.5 text-xs font-medium text-gerua hover:bg-gerua hover:text-pure transition-colors"
          >
            {pickLocalizedName(locale, post.category.name, post.category.nameEn)}
          </Link>
        )}
      </div>

      <h3
        className={`font-display font-semibold text-ink group-hover:text-gerua transition-colors leading-[1.42] ${
          compact ? "text-lg" : "text-xl md:text-[1.35rem]"
        }`}
      >
        <Link href={`/read/${post.slug}`}>{post.title}</Link>
      </h3>

      {!compact && (
        <p className="mt-2 font-ui text-sm leading-[1.65] text-ink-secondary line-clamp-3">
          {post.excerpt}
        </p>
      )}

      <div className="mt-auto pt-3 flex items-center justify-between gap-2 text-xs text-ink-muted">
        <div className="flex items-center gap-2 min-w-0">
          {post.author && (
            <Link
              href={`/authors/${post.author.slug}`}
              className="font-medium text-ink-secondary hover:text-gerua truncate"
            >
              {pickLocalizedName(locale, post.author.name, post.author.nameEn)}
            </Link>
          )}
          {post.publishedAt && (
            <>
              <span>·</span>
              <time className="shrink-0">{formatBhojpuriDate(post.publishedAt)}</time>
            </>
          )}
        </div>
        <span className="inline-flex items-center gap-1 shrink-0">
          <Clock className="h-3 w-3" />
          {post.readingTimeMin} {copy.postCard.minRead}
        </span>
      </div>
    </article>
  );
}
