import { notFound } from "next/navigation";
import { Suspense } from "react";
import Link from "next/link";
import { ArrowLeft, Lock, Unlock } from "lucide-react";
import { Masthead } from "@/components/Masthead";
import { Footer } from "@/components/Footer";
import { FlipbookReader } from "@/components/FlipbookReader";
import {
  getCurrentUser,
  getMagazineBySlug,
  userHasMagazineAccess,
} from "@/lib/payload-queries";
import { parseToc } from "@/lib/utils";

interface MagazineDetailProps {
  params: Promise<{ slug: string }>;
}

async function MagazineReaderContent({ params }: MagazineDetailProps) {
  const { slug } = await params;
  const magazine = await getMagazineBySlug(slug);
  if (!magazine) notFound();

  const user = await getCurrentUser();
  const hasAccess = await userHasMagazineAccess(user?.id, user?.role, magazine);
  const toc = parseToc(magazine.tocJson);
  const allowDemoUnlock = process.env.ALLOW_DEMO_UNLOCK === "true";
  const editorialEmail = process.env.NEXT_PUBLIC_EDITORIAL_EMAIL || "aakharbhojpuri@gmail.com";

  return (
    <div className="mx-auto max-w-[1600px] px-3 sm:px-6 lg:px-8 py-6 lg:py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border-subtle pb-4">
        <div className="space-y-1">
          <Link
            href="/magazines"
            className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted hover:text-gerua"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            सब ई-पत्रिका देखीं
          </Link>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-ink">
            {magazine.title}
          </h1>
          <p className="text-xs sm:text-sm text-ink-secondary">
            {magazine.volume} · {magazine.issueNumber} · {magazine.issuePeriod} ·{" "}
            {magazine.pageCount <= 1 && magazine.drivePdfUrl
              ? "डिजिटल ई-पत्रिका"
              : `${magazine.pageCount} पन्ना`}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {hasAccess ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-success/15 border border-success/40 px-3.5 py-1.5 text-xs font-semibold text-success">
              <Unlock className="h-3.5 w-3.5" />
              पूरा अंक अनलॉक बा
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-haldi/15 border border-haldi/40 px-3.5 py-1.5 text-xs font-semibold text-haldi">
              <Lock className="h-3.5 w-3.5" />
              प्रीव्यू: पहिला {magazine.freePreviewPages} पन्ना फ्री · पूरा अंक ₹{magazine.priceInr}
            </span>
          )}
        </div>
      </div>

      <FlipbookReader
        slug={magazine.slug}
        title={magazine.title}
        totalPages={magazine.pageCount}
        freePreviewPages={magazine.freePreviewPages}
        hasAccess={hasAccess}
        isPaid={magazine.isPaid}
        priceInr={magazine.priceInr}
        toc={toc}
        isLoggedIn={Boolean(user)}
        allowDemoUnlock={allowDemoUnlock}
        editorialEmail={editorialEmail}
      />

      {magazine.description && (
        <div className="rounded-lg border border-border-subtle bg-surface p-6 max-w-4xl">
          <h2 className="font-display font-bold text-xl text-ink mb-2">एह अंक के परिचय</h2>
          <p className="font-reading text-lg leading-[1.75] text-ink-secondary">
            {magazine.description}
          </p>
          <p className="text-xs text-ink-muted mt-3">
            सलाह: पन्ना पलटे खातिर किताब के कोना के खींचीं, क्लिक करीं, भा कीबोर्ड के ← / → तीर
            बटन दबाईं।
          </p>
        </div>
      )}
    </div>
  );
}

export default function MagazineDetailPage({ params }: MagazineDetailProps) {
  return (
    <>
      <Masthead />
      <main className="flex-1 w-full">
        <Suspense
          fallback={
            <div className="mx-auto max-w-[1600px] px-6 py-20 text-center text-ink-muted">
              ई-पत्रिका रीडर तैयार हो रहल बा…
            </div>
          }
        >
          <MagazineReaderContent params={params} />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
