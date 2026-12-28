import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, Library } from "lucide-react";
import { Masthead } from "@/components/Masthead";
import { Footer } from "@/components/Footer";

export const metadata: Metadata = {
  title: "किताब-घर | आखर भोजपुरी",
  description: "भोजपुरी साहित्य के चुनिंदा पुस्तक, संग्रह आ दुर्लभ किताब के डिजिटल किताब-घर।",
};

export default function KitabGharPage() {
  return (
    <>
      <Masthead />
      <main className="flex-1 w-full">
        <div className="mx-auto max-w-[1560px] px-4 sm:px-6 lg:px-10 py-14 lg:py-20">
          <section className="max-w-3xl mx-auto rounded-xl border border-border-strong bg-surface p-8 sm:p-12 text-center space-y-6">
            <div className="inline-flex h-14 w-14 items-center justify-center rounded-full border border-gerua/30 bg-gerua-soft text-gerua mx-auto">
              <Library className="h-7 w-7" />
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-gerua">
                जल्द आ रहल बा · Kitab-Ghar (Coming Soon)
              </p>
              <h1 className="font-display font-bold text-3xl md:text-5xl text-ink leading-[1.3]">
                किताब-घर
              </h1>
            </div>

            <p className="font-reading text-lg leading-[1.85] text-ink-secondary max-w-[60ch] mx-auto">
              आखर के डिजिटल किताब-घर जल्दिए राउर सामने होई। इहाँ भोजपुरी साहित्य, कविता संग्रह,
              उपन्यास, लोकसाहित्य आ दुर्लभ पुस्तक एक जगह संजोवल जाई।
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
                href="/explore"
                className="rounded-md border border-border-strong bg-pure px-5 py-2.5 text-sm font-medium text-ink hover:border-gerua hover:text-gerua transition-colors"
              >
                सब रचना खोजीं
              </Link>
            </div>
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
