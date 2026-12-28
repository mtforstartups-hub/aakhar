import Link from "next/link";
import { Mail, MapPin } from "lucide-react";
import { BrandMark } from "./BrandMark";

const SOCIALS = [
  {
    name: "Facebook",
    href: "https://www.facebook.com/Aakhar",
    icon: (
      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1v2.1H7.5v3h2.7V21h3.3z" />
      </svg>
    ),
  },
  {
    name: "Instagram",
    href: "https://www.instagram.com/aakharbhojpuri",
    icon: (
      <svg
        className="h-4 w-4"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <rect x="2.5" y="2.5" width="19" height="19" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    name: "X (Twitter)",
    href: "https://x.com/aakharbhojpuri",
    icon: (
      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    ),
  },
  {
    name: "YouTube",
    href: "https://www.youtube.com/@AakharBhojpuri",
    icon: (
      <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31.3 31.3 0 0 0 0 12a31.3 31.3 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31.3 31.3 0 0 0 24 12a31.3 31.3 0 0 0-.5-5.8zM9.6 15.6V8.4l6.2 3.6-6.2 3.6z" />
      </svg>
    ),
  },
];

export function Footer() {
  return (
    <footer className="w-full bg-surface border-t-2 border-ink mt-auto">
      <div className="mx-auto max-w-[1560px] px-4 sm:px-6 lg:px-10 py-12 lg:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10">
          {/* Brand Column */}
          <div className="lg:col-span-4 space-y-4">
            <BrandMark size="md" />
            <p className="font-reading text-base leading-[1.75] text-ink-secondary max-w-md">
              आखर भोजपुरी — माई भाखा, लोकसाहित्य, कविता, कथा-कहानी, सांस्कृतिक पत्रकारिता आ
              डिजिटल ई-पत्रिका के समर्पित अभिलेखागार।
            </p>
            <p className="inline-flex items-center gap-2 text-xs font-medium text-ink-muted">
              <span className="h-1.5 w-1.5 rounded-full bg-haldi" />
              ISSN 2395-7255 · एगो डेग भोजपुरी साहित्य खातिर
            </p>
          </div>

          {/* Sections Column */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="font-display text-lg font-semibold text-ink border-b border-border-strong pb-2">
              मुख्य स्तंभ <span className="text-xs font-ui font-normal text-ink-muted">Sections</span>
            </h3>
            <ul className="space-y-2 text-sm text-ink-secondary">
              <li><Link href="/category/aapan-baat" className="hover:text-gerua transition-colors">आपन बात (संपादकीय)</Link></li>
              <li><Link href="/category/kavita-ghazal" className="hover:text-gerua transition-colors">कविता आ ग़ज़ल</Link></li>
              <li><Link href="/category/loksahitya" className="hover:text-gerua transition-colors">लोकसाहित्य आ निर्गुण</Link></li>
              <li><Link href="/category/katha-kahani" className="hover:text-gerua transition-colors">कथा-कहानी / बतकूचन</Link></li>
              <li><Link href="/category/chintan" className="hover:text-gerua transition-colors">चिंतन आ निबंध</Link></li>
              <li><Link href="/category/dharohar" className="hover:text-gerua transition-colors">धरोहर आ अभिलेखागार</Link></li>
              <li><Link href="/category/samachar" className="hover:text-gerua transition-colors">गतिविधि</Link></li>
            </ul>
          </div>

          {/* Quick Links */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="font-display text-lg font-semibold text-ink border-b border-border-strong pb-2">
              उपयोगी कड़ी
            </h3>
            <ul className="space-y-2 text-sm text-ink-secondary">
              <li><Link href="/magazines" className="hover:text-gerua transition-colors">ई-पत्रिका संग्रह</Link></li>
              <li><Link href="/authors" className="hover:text-gerua transition-colors">रचनाकार मंडल</Link></li>
              <li><Link href="/explore" className="hover:text-gerua transition-colors">सब रचना खोजीं</Link></li>
              <li><Link href="/submit" className="hover:text-gerua transition-colors">आपन रचना भेजीं</Link></li>
              <li><Link href="/about" className="hover:text-gerua transition-colors">हमनी के परिचय</Link></li>
              <li><Link href="/admin" className="hover:text-gerua transition-colors">संपादकीय CMS</Link></li>
            </ul>
          </div>

          {/* Contact & Socials Column */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="font-display text-lg font-semibold text-ink border-b border-border-strong pb-2">
              संपर्क आ सोशल <span className="text-xs font-ui font-normal text-ink-muted">Contact</span>
            </h3>
            <div className="space-y-2.5 text-sm text-ink-secondary pt-1">
              <p className="flex items-start gap-2">
                <MapPin className="h-4 w-4 text-gerua shrink-0 mt-1" />
                <span>ग्राम पोस्ट- पंजवार (पोखरी), सिवान, बिहार — 841509</span>
              </p>
              <p className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-gerua shrink-0" />
                <a
                  href="mailto:aakharbhojpuri@gmail.com"
                  className="hover:text-gerua transition-colors"
                >
                  aakharbhojpuri@gmail.com
                </a>
              </p>
            </div>
            <div className="pt-2 space-y-2">
              <p className="text-xs font-medium text-ink-muted">सोशल मीडिया पर जुड़ीं</p>
              <div className="flex items-center gap-2.5">
                {SOCIALS.map((social) => (
                  <a
                    key={social.name}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={social.name}
                    title={social.name}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border-strong bg-pure text-ink-secondary hover:border-gerua hover:bg-gerua hover:text-pure transition-colors"
                  >
                    {social.icon}
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-border-subtle flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-ink-muted">
          <p>© {new Date().getFullYear()} आखर भोजपुरी (ISSN 2395-7255) · सर्वाधिकार सुरक्षित।</p>
          <p>एगो डेग भोजपुरी साहित्य खातिर — सब पद अवैतनिक बा।</p>
        </div>
      </div>
    </footer>
  );
}
