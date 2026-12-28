import type { Metadata } from "next";
import { Eczar, Tiro_Devanagari_Hindi, IBM_Plex_Sans_Devanagari } from "next/font/google";
import { LanguageProvider } from "@/components/LanguageProvider";
import { getServerLocale } from "@/lib/i18n-server";
import "./globals.css";

const eczar = Eczar({
  subsets: ["devanagari", "latin"],
  weight: ["600", "700", "800"],
  variable: "--font-eczar",
  display: "swap",
});

const tiroDevanagari = Tiro_Devanagari_Hindi({
  subsets: ["devanagari", "latin"],
  weight: ["400"],
  style: ["normal", "italic"],
  variable: "--font-tiro",
  display: "swap",
});

const ibmPlexDevanagari = IBM_Plex_Sans_Devanagari({
  subsets: ["devanagari", "latin"],
  weight: ["400", "500", "600"],
  variable: "--font-plex-deva",
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "आखर भोजपुरी | एगो डेग भोजपुरी साहित्य खातिर — Aakhar Bhojpuri",
    template: "%s | आखर भोजपुरी",
  },
  description:
    "भोजपुरी साहित्य, लोकगीत, कविता, ग़ज़ल, कथा-कहानी, सांस्कृतिक समाचार आ डिजिटल ई-पत्रिका के समर्पित मंच — आखर भोजपुरी।",
  keywords: [
    "आखर",
    "आखर भोजपुरी",
    "Aakhar Bhojpuri",
    "Bhojpuri literature",
    "भोजपुरी साहित्य",
    "भोजपुरी ई-पत्रिका",
    "लोकसाहित्य",
    "भोजपुरी कविता",
    "भोजपुरी समाचार",
  ],
  openGraph: {
    title: "आखर भोजपुरी — एगो डेग भोजपुरी साहित्य खातिर",
    description:
      "भोजपुरी भाषा, साहित्य, लोकसंस्कृति, पत्रकारिता आ ई-पत्रिका के संग्रह।",
    type: "website",
    locale: "hi_IN",
    images: [{ url: "/brand/folk-aakhar-banner.jpg", width: 1200, height: 500 }],
  },
};

const themeInitScript = `
(function(){
  try {
    var saved = localStorage.getItem('aakhar-theme');
    if (saved === 'dark' || saved === 'light') {
      document.documentElement.setAttribute('data-theme', saved);
    } else if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      document.documentElement.setAttribute('data-theme', 'dark');
    }
  } catch(e) {}
})();
`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getServerLocale();

  return (
    <html
      lang={locale}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
      className={`${eczar.variable} ${tiroDevanagari.variable} ${ibmPlexDevanagari.variable}`}
    >
      <head suppressHydrationWarning>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-screen flex flex-col bg-paper text-ink antialiased">
        <LanguageProvider initialLocale={locale}>{children}</LanguageProvider>
      </body>
    </html>
  );
}
