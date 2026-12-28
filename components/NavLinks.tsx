"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLocale } from "./LanguageProvider";

export function NavLinks() {
  const pathname = usePathname();
  const { copy } = useLocale();

  const navLinks = [
    { href: "/", label: copy.nav.home },
    { href: "/magazines", label: copy.nav.epatrika },
    { href: "/kitab-ghar", label: copy.nav.kitabGhar },
    { href: "/patra-patrika", label: copy.nav.patraPatrika },
    { href: "/category/kavita-ghazal", label: copy.nav.kavita },
    { href: "/category/loksahitya", label: copy.nav.loksahitya },
    { href: "/category/katha-kahani", label: copy.nav.katha },
    { href: "/category/chintan", label: copy.nav.chintan },
    { href: "/category/dharohar", label: copy.nav.dharohar },
    { href: "/authors", label: copy.nav.authors },
    { href: "/category/samachar", label: copy.nav.news },
    { href: "/about", label: copy.nav.about },
  ];

  return (
    <ul className="flex items-center gap-1 md:gap-2 overflow-x-auto no-scrollbar py-2">
      {navLinks.map((item) => {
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
          {copy.topBar.submitWork}
        </Link>
      </li>
    </ul>
  );
}
