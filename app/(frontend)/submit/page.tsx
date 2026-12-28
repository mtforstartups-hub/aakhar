import { Masthead } from "@/components/Masthead";
import { Footer } from "@/components/Footer";
import { SubmitForm } from "@/components/SubmitForm";
import { getCopy } from "@/lib/i18n";
import { getServerLocale } from "@/lib/i18n-server";
import { getCategories } from "@/lib/payload-queries";

export default async function SubmitPage() {
  const [categories, locale] = await Promise.all([getCategories(), getServerLocale()]);
  const copy = getCopy(locale);

  return (
    <>
      <Masthead />
      <main className="flex-1 w-full">
        <div className="mx-auto max-w-[1160px] px-4 sm:px-6 lg:px-10 py-10 lg:py-14">
          <div className="border-b-2 border-ink pb-5 mb-8">
            <span className="text-xs font-semibold text-gerua">{copy.pages.submitEyebrow}</span>
            <h1 className="font-display font-bold text-3xl md:text-4xl text-ink mt-1">
              {copy.pages.submitTitle}
            </h1>
            <p className="font-reading text-lg text-ink-secondary mt-2 max-w-3xl">
              {copy.pages.submitDesc}
            </p>
          </div>

          <div className="rounded-xl border border-border-strong bg-surface p-6 md:p-9">
            <SubmitForm categories={categories} />
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
