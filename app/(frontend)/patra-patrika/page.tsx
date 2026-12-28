import type { Metadata } from "next";
import Link from "next/link";
import { Archive, BookOpen } from "lucide-react";
import { Masthead } from "@/components/Masthead";
import { Footer } from "@/components/Footer";

export const metadata: Metadata = {
  title: "पत्र-पत्रिका | आखर भोजपुरी",
  description: "भोजपुरी भाषा के प्रमुख पत्र-पत्रिका आ ऐतिहासिक प्रकाशन के अभिलेखागार।",
};

export default function PatraPatrikaPage() {
  return (
    <>
      <Masthead />
      <main className="flex-1 w-full">
        <div className="mx-auto max-w-[1560px] px-4 sm:px-6 lg:px-10 py-14 lg:py-20">
          <section className="max-w-3xl mx-auto rounded-xl border border-border-strong bg-surface p-8 sm:p-12 text-center space-y-6">
            <div className="inline-flex h-14 w-14 items-center justify-center rounded-full border border-gerua/30 bg-gerua-soft text-gerua mx-auto">
              <Archive className="h-7 w-7" />
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-gerua">
                जल्द आ रहल बा · Patra-Patrika (Coming Soon)
              </p>
              <h1 className="font-display font-bold text-3xl md:text-5xl text-ink leading-[1.3]">
                पत्र-पत्रिका
              </h1>
            </div>

            <p className="font-reading text-lg leading-[1.85] text-ink-secondary max-w-[60ch] mx-auto">
              भोजपुरी के प्रतिष्ठित साहित्यिक पत्र-पत्रिका आ पुरान अंक सबके एगो समर्पित अभिलेखागार
              इहाँ तैयार कइल जा रहल बा।
            </p>

            <div className="editorial-double-rule max-w-xs mx-auto" />

            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <Link
                href="/magazines"
                className="inline-flex items-center gap-2 rounded-md bg-gerua px-5 py-2.5 text-sm font-semibold text-pure hover:bg-gerua-hover transition-colors"
              >
                <BookOpen className="h-4 w-4" />
                <span>आखर ई-पत्रिका पढ़ीं</span>
              </Link>
              <Link
                href="/category/dharohar"
                className="rounded-md border border-border-strong bg-pure px-5 py-2.5 text-sm font-medium text-ink hover:border-gerua hover:text-gerua transition-colors"
              >
                धरोहर देखीं
              </Link>
            </div>
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
