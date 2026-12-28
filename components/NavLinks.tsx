"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_LINKS = [
  { href: "/", label: "होम" },
  { href: "/magazines", label: "आखर ई-पत्रिका" },
  { href: "/kitab-ghar", label: "किताब-घर" },
  { href: "/patra-patrika", label: "पत्र-पत्रिका" },
  { href: "/category/kavita-ghazal", label: "कविता आ ग़ज़ल" },
  { href: "/category/loksahitya", label: "लोकसाहित्य" },
  { href: "/category/katha-kahani", label: "कथा-कहानी" },
  { href: "/category/chintan", label: "चिंतन आ निबंध" },
  { href: "/category/dharohar", label: "धरोहर" },
  { href: "/authors", label: "रचनाकार" },
  { href: "/category/samachar", label: "गतिविधि" },
  { href: "/about", label: "परिचय" },
];

export function NavLinks() {
  const pathname = usePathname();

  return (
    <ul className="flex items-center gap-1 md:gap-2 overflow-x-auto no-scrollbar py-2">
      {NAV_LINKS.map((item) => {
        const isActive =
          item.href === "/"
            ? pathname === "/"
            : pathname === item.href || pathname.startsWith(`${item.href}/`);

        return (
          <li key={item.href} className="shrink-0">
            <Link
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-sm font-medium transition-colors whitespace-nowrap border ${
                isActive
                  ? "bg-gerua text-pure border-gerua font-semibold shadow-sm"
                  : "text-ink-secondary border-transparent hover:text-gerua hover:bg-surface"
              }`}
            >
              <span>{item.label}</span>
            </Link>
          </li>
        );
      })}
      <li className="shrink-0 sm:hidden">
        <Link
          href="/submit"
          aria-current={pathname === "/submit" ? "page" : undefined}
          className={`inline-flex items-center gap-1 px-3 py-1.5 rounded text-sm font-medium whitespace-nowrap ${
            pathname === "/submit"
              ? "bg-gerua-hover text-pure font-semibold"
              : "bg-gerua text-pure"
          }`}
        >
          रचना भेजीं
        </Link>
      </li>
    </ul>
  );
}
