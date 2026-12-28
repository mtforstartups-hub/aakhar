import { notFound } from "next/navigation";
import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft, Clock, MapPin } from "lucide-react";
import type { SerializedEditorState } from "@payloadcms/richtext-lexical/lexical";
import { Masthead } from "@/components/Masthead";
import { Footer } from "@/components/Footer";
import { ReadingRoomClient } from "@/components/ReadingRoomClient";
import {
  getCurrentUser,
  getPostBySlug,
  getRelatedPosts,
  isPostBookmarked,
} from "@/lib/payload-queries";
import { renderMarkdownToSafeHtml } from "@/lib/markdown";
import { formatBhojpuriDate, getFormatLabel } from "@/lib/utils";

interface ReadPageProps {
  params: Promise<{ slug: string }>;
}

async function ReadBookmarkWrapper({
  postId,
  title,
  slug,
  isPoetry,
  lexicalContent,
  htmlContent,
  cardImage,
}: {
  postId: string;
  title: string;
  slug: string;
  isPoetry: boolean;
  lexicalContent: SerializedEditorState | null;
  htmlContent: string;
  cardImage: string | null;
}) {
  const user = await getCurrentUser();
  const initialBookmarked = user ? await isPostBookmarked(user.id, postId) : false;

  return (
    <ReadingRoomClient
      postId={postId}
      title={title}
      slug={slug}
      isPoetry={isPoetry}
      initialBookmarked={initialBookmarked}
      isLoggedIn={Boolean(user)}
      lexicalContent={lexicalContent}
      htmlContent={htmlContent}
      cardImage={cardImage}
    />
  );
}

async function ReadArticleContent({ params }: ReadPageProps) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) notFound();

  const related = await getRelatedPosts(post.id, post.categoryId, 4);
  const isPoetry = post.format === "poetry";

  let htmlContent = renderMarkdownToSafeHtml(post.body);
  if (!isPoetry) {
    htmlContent = htmlContent.replace(/^<p>/, '<p class="drop-cap">');
  }

  return (
    <article className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-8 lg:py-12">
      <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted mb-6">
        <Link href="/" className="hover:text-gerua inline-flex items-center gap-1">
          <ArrowLeft className="h-3.5 w-3.5" />
          मुख्य पन्ना
        </Link>
        <span>/</span>
        {post.category && (
          <>
            <Link href={`/category/${post.category.slug}`} className="hover:text-gerua">
              {post.category.name}
            </Link>
            <span>/</span>
          </>
        )}
        <span className="text-ink-secondary truncate max-w-xs">{post.title}</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12">
        <div className="lg:col-span-8">
          <header className="mb-8 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              {post.isBreaking && (
                <span className="rounded bg-breaking px-2.5 py-0.5 text-xs font-semibold text-pure">
                  खास खबर
                </span>
              )}
              {post.category && (
                <Link
                  href={`/category/${post.category.slug}`}
                  className="rounded bg-gerua-soft px-2.5 py-0.5 text-xs font-medium text-gerua hover:bg-gerua hover:text-pure transition-colors"
                >
                  {post.category.name}
                </Link>
              )}
              <span className="rounded border border-border-subtle bg-surface px-2.5 py-0.5 text-xs text-ink-muted">
                {getFormatLabel(post.format)}
              </span>
            </div>

            <h1 className="font-display font-bold text-3xl sm:text-4xl lg:text-[2.65rem] leading-[1.35] text-ink">
              {post.title}
            </h1>

            {post.subtitle && (
              <p className="font-reading text-xl text-ink-secondary leading-[1.6]">
                {post.subtitle}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-3 border-t border-border-subtle text-sm text-ink-muted">
              {post.author && (
                <Link
                  href={`/authors/${post.author.slug}`}
                  className="font-semibold text-ink hover:text-gerua"
                >
                  लेखक: {post.author.name}
                </Link>
              )}
              {post.publishedAt && <time>{formatBhojpuriDate(post.publishedAt)}</time>}
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                {post.readingTimeMin} मिनट पाठ
              </span>
            </div>
          </header>

          {post.coverImage && !isPoetry && (
            <figure className="mb-8 rounded-lg overflow-hidden border border-border-subtle bg-surface max-w-[780px]">
              <img
                src={post.coverImage}
                alt={post.title}
                className="w-full h-auto max-h-[520px] object-cover"
              />
            </figure>
          )}

          <Suspense
            fallback={
              <div
                className={isPoetry ? "editorial-poetry" : "editorial-prose"}
                dangerouslySetInnerHTML={{ __html: htmlContent }}
              />
            }
          >
            <ReadBookmarkWrapper
              postId={post.id}
              title={post.title}
              slug={post.slug}
              isPoetry={isPoetry}
              lexicalContent={(post.lexicalContent as SerializedEditorState | null) ?? null}
              htmlContent={htmlContent}
              cardImage={post.cardImage || post.coverImage}
            />
          </Suspense>

          {isPoetry && post.cardImage && (
            <div className="mt-10 pt-8 border-t border-border-subtle">
              <p className="text-xs font-semibold text-ink-muted mb-3">
                मूल साझा चित्र कार्ड (Visual Poetry Card):
              </p>
              <img
                src={post.cardImage}
                alt={post.title}
                className="w-full max-w-[520px] rounded-lg border border-border-strong"
              />
            </div>
          )}
        </div>

        <aside className="lg:col-span-4 space-y-7 lg:sticky lg:top-20 self-start">
          {post.author && (
            <div className="rounded-lg border border-border-strong bg-surface p-6 space-y-3">
              <p className="text-xs font-semibold text-gerua">रचनाकार परिचय</p>
              <div className="flex items-center gap-3.5">
                <div className="h-14 w-14 rounded-full bg-gerua-soft border border-gerua/30 text-gerua font-display font-bold text-2xl flex items-center justify-center shrink-0 overflow-hidden">
                  {post.author.avatarUrl ? (
                    <img
                      src={post.author.avatarUrl}
                      alt={post.author.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    post.author.name.slice(0, 1)
                  )}
                </div>
                <div>
                  <h2 className="font-display font-bold text-xl text-ink">
                    <Link href={`/authors/${post.author.slug}`} className="hover:text-gerua">
                      {post.author.name}
                    </Link>
                  </h2>
                  {post.author.location && (
                    <p className="text-xs text-ink-muted inline-flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      {post.author.location}
                    </p>
                  )}
                </div>
              </div>
              <Link
                href={`/authors/${post.author.slug}`}
                className="inline-flex text-sm font-medium text-gerua hover:underline pt-1"
              >
                एह लेखक के सब रचना देखीं →
              </Link>
            </div>
          )}

          <div className="rounded-lg border border-border-subtle bg-surface/60 p-6">
            <h2 className="font-display font-bold text-xl text-ink border-b border-border-strong pb-2 mb-4">
              आउर पढ़े लायक रचना
            </h2>
            <div className="divide-y divide-border-subtle">
              {related.map((item) => (
                <div key={item.id} className="py-3.5 first:pt-0 last:pb-0">
                  {item.category && (
                    <span className="text-[11px] font-medium text-gerua block mb-0.5">
                      {item.category.name}
                    </span>
                  )}
                  <Link
                    href={`/read/${item.slug}`}
                    className="font-display font-semibold text-base leading-[1.4] text-ink hover:text-gerua transition-colors block"
                  >
                    {item.title}
                  </Link>
                  {item.author && (
                    <p className="text-xs text-ink-muted mt-1">{item.author.name}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </article>
  );
}

export default function ReadPage({ params }: ReadPageProps) {
  return (
    <>
      <Masthead />
      <main className="flex-1 w-full">
        <Suspense
          fallback={
            <div className="mx-auto max-w-[1440px] px-6 py-16 text-ink-muted">
              रचना खुल रहल बा…
            </div>
          }
        >
          <ReadArticleContent params={params} />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
