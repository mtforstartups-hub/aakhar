import { Masthead } from "@/components/Masthead";
import { Footer } from "@/components/Footer";
import { MagazinesCatalog } from "@/components/MagazinesCatalog";
import { getCurrentUser, getPublishedMagazines } from "@/lib/payload-queries";

export default async function MagazinesPage() {
  const [mags, user] = await Promise.all([getPublishedMagazines(), getCurrentUser()]);

  return (
    <>
      <Masthead />
      <main className="flex-1 w-full">
        <div className="mx-auto max-w-[1600px] px-4 sm:px-6 lg:px-10 py-10 lg:py-14">
          <div className="border-b-2 border-ink pb-5 mb-8">
            <span className="text-xs font-semibold text-gerua">
              आखर डिजिटल पुस्तकालय · Aakhar E-Patrika Archive
            </span>
            <h1 className="font-display font-bold text-3xl md:text-5xl text-ink mt-1">
              आखर ई-पत्रिका
            </h1>
            <p className="font-reading text-lg text-ink-secondary mt-2 max-w-3xl">
              नवीनतम 3 अंक के असली किताब खानी पन्ना पलट के पढ़ीं (Flipbook Reader) आ पुरान सब अंक
              PDF के रूप में डाउनलोड करीं।
            </p>
          </div>

          <MagazinesCatalog
            magazines={mags}
            initialUser={user ? { name: user.name, email: user.email } : null}
          />
        </div>
      </main>
      <Footer />
    </>
  );
}
