import { Masthead } from "@/components/Masthead";
import { Footer } from "@/components/Footer";
import { SubmitForm } from "@/components/SubmitForm";
import { getCategories } from "@/lib/payload-queries";

export default async function SubmitPage() {
  const categories = await getCategories();

  return (
    <>
      <Masthead />
      <main className="flex-1 w-full">
        <div className="mx-auto max-w-[1160px] px-4 sm:px-6 lg:px-10 py-10 lg:py-14">
          <div className="border-b-2 border-ink pb-5 mb-8">
            <span className="text-xs font-semibold text-gerua">
              आखर चौपाल · Submit Manuscript
            </span>
            <h1 className="font-display font-bold text-3xl md:text-4xl text-ink mt-1">
              आपन मौलिक रचना भेजीं
            </h1>
            <p className="font-reading text-lg text-ink-secondary mt-2 max-w-3xl">
              सुविधा खातिर रचना हिंदी/भोजपुरी यूनिकोड में भेजीं। राउर रचना पहिले से कहीं प्रकाशित ना
              होखे के चाहीं। ई सीधे आखर के संपादकीय CMS में समीक्षा खातिर पहुँच जाई।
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
