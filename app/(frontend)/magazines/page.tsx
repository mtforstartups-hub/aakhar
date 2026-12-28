import Link from "next/link";
import { BookOpen, Lock, Unlock } from "lucide-react";
import { Masthead } from "@/components/Masthead";
import { Footer } from "@/components/Footer";
import { getPublishedMagazines } from "@/lib/payload-queries";

export default async function MagazinesPage() {
  const mags = await getPublishedMagazines();

  return (
    <>
      <Masthead />
      <main className="flex-1 w-full">
        <div className="mx-auto max-w-[1560px] px-4 sm:px-6 lg:px-10 py-10 lg:py-14">
          <div className="border-b-2 border-ink pb-5 mb-10 flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="text-xs font-semibold text-gerua">
                आखर डिजिटल पुस्तकालय · E-Magazine & E-Books
              </span>
              <h1 className="font-display font-bold text-3xl md:text-5xl text-ink mt-1">
                ई-पत्रिका आ पुस्तक संग्रह
              </h1>
              <p className="font-reading text-lg text-ink-secondary mt-2 max-w-3xl">
                असली किताब खानी पन्ना पलट के पढ़ीं (Interactive Page-Flip Reader)। सशुल्क अंक के
                पहिला कुछ पन्ना फ्री झलक खातिर उपलब्ध बा।
              </p>
            </div>
          </div>

          {mags.length === 0 ? (
            <div className="rounded-lg border border-border-subtle bg-surface p-12 text-center">
              <p className="font-display text-2xl text-ink">अभी कवनो ई-पत्रिका प्रकाशित नइखे।</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {mags.map((mag) => (
                <article
                  key={mag.id}
                  className="group rounded-xl border border-border-strong bg-surface overflow-hidden flex flex-col hover:border-gerua transition-colors shadow-sm"
                >
                  <Link
                    href={`/magazines/${mag.slug}`}
                    className="relative block aspect-[16/11] bg-paper overflow-hidden border-b border-border-subtle"
                  >
                    <img
                      src={mag.coverImage || "/brand/folk-aakhar-banner.jpg"}
                      alt={mag.title}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                    />
                    <div className="absolute top-3 left-3 flex flex-wrap gap-2">
                      {mag.isPaid ? (
                        <span className="inline-flex items-center gap-1 rounded bg-ink/90 text-haldi px-2.5 py-1 text-xs font-semibold">
                          <Lock className="h-3 w-3" />
                          ₹{mag.priceInr} · {mag.freePreviewPages} फ्री पन्ना
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded bg-success text-pure px-2.5 py-1 text-xs font-semibold">
                          <Unlock className="h-3 w-3" />
                          निःशुल्क (Free)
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
                    <h2 className="font-display font-bold text-2xl leading-[1.35] text-ink group-hover:text-gerua transition-colors">
                      <Link href={`/magazines/${mag.slug}`}>{mag.title}</Link>
                    </h2>
                    {mag.description && (
                      <p className="mt-2.5 text-sm leading-[1.7] text-ink-secondary line-clamp-3">
                        {mag.description}
                      </p>
                    )}

                    <div className="mt-auto pt-5 flex items-center justify-between border-t border-border-subtle">
                      <span className="text-xs text-ink-muted tabular-nums">
                        {mag.pageCount} पन्ना · ISSN {mag.issn || "2395-7255"}
                      </span>
                      <Link
                        href={`/magazines/${mag.slug}`}
                        className="inline-flex items-center gap-1.5 rounded-md bg-gerua px-4 py-2 text-xs font-semibold text-pure hover:bg-gerua-hover transition-colors"
                      >
                        <BookOpen className="h-3.5 w-3.5" />
                        पढ़ीं
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
