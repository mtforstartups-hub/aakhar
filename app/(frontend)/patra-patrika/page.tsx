import type { Metadata } from "next";
import { Masthead } from "@/components/Masthead";
import { Footer } from "@/components/Footer";
import { PeriodicalsCatalog } from "@/components/PeriodicalsCatalog";
import { getCurrentUser, getPublishedPeriodicals } from "@/lib/payload-queries";

export const metadata: Metadata = {
  title: "पत्र-पत्रिका | आखर भोजपुरी",
  description: "भोजपुरी भाषा के प्रमुख साहित्यिक पत्र-पत्रिका आ ऐतिहासिक प्रकाशन के डिजिटल PDF अभिलेखागार।",
};

export default async function PatraPatrikaPage() {
  const [periodicals, user] = await Promise.all([
    getPublishedPeriodicals(),
    getCurrentUser(),
  ]);

  return (
    <>
      <Masthead />
      <main className="flex-1 w-full">
        <div className="mx-auto max-w-[1600px] px-4 sm:px-6 lg:px-10 py-10 lg:py-14">
          <div className="border-b-2 border-ink pb-5 mb-8">
            <span className="text-xs font-semibold text-gerua">
              आखर डिजिटल पुस्तकालय · Patra-Patrika (Periodicals PDF Archive)
            </span>
            <h1 className="font-display font-bold text-3xl md:text-5xl text-ink mt-1">
              पत्र-पत्रिका
            </h1>
            <p className="font-reading text-lg text-ink-secondary mt-2 max-w-3xl">
              भोजपुरी जंक्शन, भोजपुरी सम्मेलन पत्रिका, भोजपुरी साहित्य सरिता, सिरिजन, आखर, पाती आ
              अन्य प्रतिष्ठित साहित्यिक पत्र-पत्रिका के PDF अभिलेखागार।
            </p>
          </div>

          <PeriodicalsCatalog
            periodicals={periodicals}
            initialUser={user ? { name: user.name, email: user.email } : null}
          />
        </div>
      </main>
      <Footer />
    </>
  );
}
