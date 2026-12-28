import Link from "next/link";
import { Mail, MapPin } from "lucide-react";
import { Masthead } from "@/components/Masthead";
import { Footer } from "@/components/Footer";

const EDITORIAL_BOARD = [
  { name: "संजय सिंह", place: "सिवान, बिहार" },
  { name: "देवेन्द्र नाथ तिवारी", place: "वर्धा, महाराष्ट्र" },
  { name: "शशि रंजन मिश्र", place: "नई दिल्ली" },
  { name: "नबीन कुमार", place: "दुबई" },
];

const TECH_TEAM = [
  { name: "असिनी रुद्र", place: "न्यूयॉर्क (तकनीकी संपादन)" },
  { name: "अनिमेष कुमार वर्मा", place: "अबू धाबी (कम्पोजिंग / आवरण)" },
  { name: "ललितेश्वर नाथ तिवारी", place: "पटना (कानूनी सलाहकार)" },
];

const ADVISORY_BOARD = [
  "प्रभाष मिश्र, नासिक",
  "अतुल कुमार राय, बनारस",
  "धनंजय तिवारी, मुंबई",
  "चंदन सिंह, पटना",
  "बृज किशोर तिवारी, सोनभद्र",
  "सुधीर पाण्डेय, दुबई",
  "पंडित राजीव, फ़रीदाबाद",
  "अजित तिवारी, दिल्ली",
  "अमित मिश्र, डुमराँव",
  "राजेश सिंह, ओमान",
];

export default function AboutPage() {
  return (
    <>
      <Masthead />
      <main className="flex-1 w-full">
        <div className="mx-auto max-w-[1560px] px-4 sm:px-6 lg:px-10 py-10 lg:py-14 space-y-12">
          <div className="overflow-hidden rounded-xl border-2 border-ink bg-paper">
            <img
              src="/brand/folk-aakhar-banner.jpg"
              alt="आखर भोजपुरी लोककला बैनर"
              className="w-full h-auto max-h-[340px] object-cover"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-7 space-y-5">
              <span className="text-xs font-semibold text-gerua">
                हमनी के परिचय · About Aakhar Bhojpuri
              </span>
              <h1 className="font-display font-bold text-3xl md:text-5xl text-ink leading-[1.3]">
                आखर भोजपुरी — एगो डेग भोजपुरी साहित्य खातिर
              </h1>
              <div className="editorial-prose">
                <p className="drop-cap">
                  आखर भोजपुरी (ISSN 2395-7255) भोजपुरी भाषा, साहित्य, लोकगीत, लोकसंस्कृति आ
                  सार्थक पत्रकारिता के संरक्षण आ संवर्धन खातिर समर्पित एगो स्वतंत्र सांस्कृतिक मंच
                  हऽ। हमनी के सब पद अवैतनिक बा — ई अभियान माई भाखा के प्रेम आ पाठकन के आशीर्वाद
                  से चल रहल बा।
                </p>
                <p>
                  सिवान (बिहार) के पंजवार गाँव से शुरू भइल ई साहित्यिक प्रयास आज दुनिया भर में
                  फइलल भोजपुरिया समाज — मुंबई, दिल्ली, बनारस, पटना से लेके दुबई, ओमान आ न्यूयॉर्क
                  तक — के लेखक, कवि आ पाठकन के एक सूत्र में जोड़ रहल बा।
                </p>
              </div>
              <div className="pt-2 flex flex-wrap gap-3">
                <Link
                  href="/magazines"
                  className="rounded-md bg-gerua px-5 py-2.5 text-sm font-semibold text-pure hover:bg-gerua-hover transition-colors"
                >
                  ई-पत्रिका पढ़ीं
                </Link>
                <Link
                  href="/submit"
                  className="rounded-md border border-border-strong bg-pure px-5 py-2.5 text-sm font-medium text-ink hover:border-gerua hover:text-gerua transition-colors"
                >
                  आपन रचना भेजीं
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <figure className="rounded-lg overflow-hidden border border-border-subtle bg-surface">
                <img
                  src="/uploads/seed/bhojpuri-rally.jpg"
                  alt="भोजपुरी भाषा जागरूकता रैली"
                  className="w-full aspect-[16/11] object-cover"
                />
                <figcaption className="p-4 text-sm text-ink-secondary">
                  “कहे पुरबिया अउर बिहारी — भोजपुरी हमनी सभके महतारी” — आखर जागरूकता अभियान।
                </figcaption>
              </figure>
            </div>
          </div>

          <section className="grid grid-cols-1 md:grid-cols-3 gap-6 border-t border-border-strong pt-10">
            <div className="rounded-lg border border-border-subtle bg-surface p-6 space-y-3">
              <h2 className="font-display font-bold text-xl text-ink border-b border-border-strong pb-2">
                प्रकाशन / संपादन मंडल
              </h2>
              <ul className="space-y-2 text-sm text-ink-secondary">
                {EDITORIAL_BOARD.map((m) => (
                  <li key={m.name} className="flex justify-between gap-2">
                    <span className="font-medium text-ink">{m.name}</span>
                    <span className="text-ink-muted">{m.place}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-lg border border-border-subtle bg-surface p-6 space-y-3">
              <h2 className="font-display font-bold text-xl text-ink border-b border-border-strong pb-2">
                तकनीकी आ कानूनी सहयोग
              </h2>
              <ul className="space-y-2 text-sm text-ink-secondary">
                {TECH_TEAM.map((m) => (
                  <li key={m.name}>
                    <span className="font-medium text-ink block">{m.name}</span>
                    <span className="text-xs text-ink-muted">{m.place}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-lg border border-border-subtle bg-surface p-6 space-y-3">
              <h2 className="font-display font-bold text-xl text-ink border-b border-border-strong pb-2">
                परामर्श मंडल
              </h2>
              <div className="flex flex-wrap gap-2">
                {ADVISORY_BOARD.map((p) => (
                  <span
                    key={p}
                    className="rounded border border-border-subtle bg-paper px-2.5 py-1 text-xs text-ink-secondary"
                  >
                    {p}
                  </span>
                ))}
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-border-strong bg-surface p-6 md:p-8 flex flex-col md:flex-row justify-between gap-6 items-start md:items-center">
            <div className="space-y-2">
              <h2 className="font-display font-bold text-2xl text-ink">संपर्क पता</h2>
              <p className="flex items-center gap-2 text-sm text-ink-secondary">
                <MapPin className="h-4 w-4 text-gerua" />
                ग्राम पोस्ट- पंजवार (पोखरी), सिवान, बिहार — 841509
              </p>
              <p className="flex items-center gap-2 text-sm text-ink-secondary">
                <Mail className="h-4 w-4 text-gerua" />
                aakharbhojpuri@gmail.com
              </p>
            </div>
            <p className="text-xs text-ink-muted max-w-md leading-[1.7]">
              आखर में प्रकाशित रचना लेखक के आपन हऽ आ ई जरूरी नइखे कि संपादक के विचार लेखक के
              विचार से मिले। लेख पर विवाद के जिम्मेदारी लेखक के बा।
            </p>
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
