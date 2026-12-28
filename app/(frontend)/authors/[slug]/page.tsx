import { notFound } from "next/navigation";
import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft, MapPin } from "lucide-react";
import { Masthead } from "@/components/Masthead";
import { Footer } from "@/components/Footer";
import { PostCard } from "@/components/PostCard";
import { getAuthorBySlug, getPostsByAuthor } from "@/lib/payload-queries";

interface AuthorDetailProps {
  params: Promise<{ slug: string }>;
}

async function AuthorContent({ params }: AuthorDetailProps) {
  const { slug } = await params;
  const author = await getAuthorBySlug(slug);
  if (!author) notFound();

  const works = await getPostsByAuthor(author.id);

  return (
    <div className="mx-auto max-w-[1560px] px-4 sm:px-6 lg:px-10 py-10 lg:py-14">
      <Link
        href="/authors"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-gerua mb-6"
      >
        <ArrowLeft className="h-4 w-4" />
        सब रचनाकार देखीं
      </Link>

      <div className="rounded-xl border border-border-strong bg-surface p-6 md:p-10 mb-10 flex flex-col md:flex-row items-start md:items-center gap-6">
        <div className="h-24 w-24 rounded-full bg-gerua-soft border-2 border-gerua/30 text-gerua font-display font-bold text-4xl flex items-center justify-center shrink-0 overflow-hidden">
          {author.avatarUrl ? (
            <img src={author.avatarUrl} alt={author.name} className="h-full w-full object-cover" />
          ) : (
            author.name.slice(0, 1)
          )}
        </div>
        <div className="space-y-2 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="font-display font-bold text-3xl md:text-4xl text-ink">
              {author.name}
            </h1>
            {author.isEditorialBoard && (
              <span className="rounded bg-haldi/20 text-haldi px-2.5 py-0.5 text-xs font-semibold">
                आखर संपादन मंडल
              </span>
            )}
          </div>
          {author.location && (
            <p className="text-sm text-ink-secondary inline-flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-gerua" />
              {author.location}
            </p>
          )}
          {author.bio && (
            <p className="font-reading text-lg leading-[1.75] text-ink-secondary pt-1">
              {author.bio}
            </p>
          )}
        </div>
      </div>

      <h2 className="font-display font-bold text-2xl text-ink border-b border-border-strong pb-3 mb-7">
        प्रकाशित रचना ({works.length})
      </h2>

      {works.length === 0 ? (
        <p className="text-ink-secondary">अभी कवनो प्रकाशित रचना नइखे।</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-7">
          {works.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function AuthorDetailPage({ params }: AuthorDetailProps) {
  return (
    <>
      <Masthead />
      <main className="flex-1 w-full">
        <Suspense
          fallback={
            <div className="mx-auto max-w-[1560px] px-6 py-16 text-ink-muted">लोड हो रहल बा…</div>
          }
        >
          <AuthorContent params={params} />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
