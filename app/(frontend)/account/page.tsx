import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BookOpen, Bookmark, Shield } from "lucide-react";
import { Masthead } from "@/components/Masthead";
import { Footer } from "@/components/Footer";
import { LogoutButton } from "@/components/LogoutButton";
import {
  getCurrentUser,
  getUserAccountLibrary,
  isStaffRole,
} from "@/lib/payload-queries";

async function AccountContent() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/account");

  const { savedPosts, unlockedMagazines } = await getUserAccountLibrary(user.id);

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-10 lg:py-14 space-y-10">
      <div className="rounded-xl border border-border-strong bg-surface p-6 md:p-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold text-gerua">पाठक खाता · My Account</span>
          <h1 className="font-display font-bold text-3xl text-ink mt-1">{user.name}</h1>
          <p className="text-sm text-ink-secondary">{user.email}</p>
        </div>
        <div className="flex items-center gap-3">
          {isStaffRole(user.role) && (
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-md bg-gerua px-4 py-2 text-xs font-semibold text-pure hover:bg-gerua-hover"
            >
              <Shield className="h-4 w-4" />
              Payload CMS प्रशासन
            </Link>
          )}
          <LogoutButton />
        </div>
      </div>

      {/* Unlocked Magazines */}
      <section className="space-y-4">
        <h2 className="font-display font-bold text-2xl text-ink border-b border-border-strong pb-2 inline-flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-gerua" />
          अनलॉक ई-पत्रिका संग्रह ({unlockedMagazines.length})
        </h2>
        {unlockedMagazines.length === 0 ? (
          <div className="rounded-lg border border-border-subtle bg-surface/60 p-6 text-sm text-ink-secondary">
            अभी कवनो सशुल्क ई-पत्रिका अनलॉक नइखे।{" "}
            <Link href="/magazines" className="text-gerua font-medium hover:underline">
              ई-पत्रिका संग्रह देखीं →
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {unlockedMagazines.map((mag) => (
              <Link
                key={mag.id}
                href={`/magazines/${mag.slug}`}
                className="group rounded-lg border border-border-subtle bg-paper overflow-hidden hover:border-gerua transition-colors flex items-center gap-4 p-4"
              >
                <img
                  src={mag.coverImage || "/brand/folk-aakhar-banner.jpg"}
                  alt={mag.title}
                  className="h-24 w-20 object-cover rounded border border-border-subtle shrink-0"
                />
                <div className="min-w-0">
                  <span className="text-xs font-medium text-success">अनलॉक · पूरा पहुंच</span>
                  <h3 className="font-display font-bold text-lg text-ink group-hover:text-gerua line-clamp-2">
                    {mag.title}
                  </h3>
                  <p className="text-xs text-ink-muted mt-1">
                    {mag.issuePeriod} · {mag.pageCount} पन्ना
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Bookmarks */}
      <section className="space-y-4">
        <h2 className="font-display font-bold text-2xl text-ink border-b border-border-strong pb-2 inline-flex items-center gap-2">
          <Bookmark className="h-5 w-5 text-haldi" />
          सहेजल रचना ({savedPosts.length})
        </h2>
        {savedPosts.length === 0 ? (
          <div className="rounded-lg border border-border-subtle bg-surface/60 p-6 text-sm text-ink-secondary">
            अभी कवनो रचना सहेजल नइखे।{" "}
            <Link href="/explore" className="text-gerua font-medium hover:underline">
              रचना खोजीं →
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {savedPosts.map((p) => (
              <Link
                key={p.id}
                href={`/read/${p.slug}`}
                className="rounded-lg border border-border-subtle bg-surface p-5 hover:border-gerua transition-colors"
              >
                <h3 className="font-display font-bold text-xl text-ink hover:text-gerua">
                  {p.title}
                </h3>
                <p className="text-sm text-ink-secondary mt-2 line-clamp-2">{p.excerpt}</p>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default function AccountPage() {
  return (
    <>
      <Masthead />
      <main className="flex-1 w-full">
        <Suspense
          fallback={
            <div className="mx-auto max-w-[1440px] px-6 py-16 text-ink-muted">लोड हो रहल बा…</div>
          }
        >
          <AccountContent />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
