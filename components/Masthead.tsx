import Link from "next/link";
import { Suspense } from "react";
import { BookOpen, Feather, Shield, User } from "lucide-react";
import { BrandMark } from "./BrandMark";
import { HeaderSearch } from "./HeaderSearch";
import { ThemeToggle } from "./ThemeToggle";
import { NavLinks } from "./NavLinks";
import { getCurrentUser, isStaffRole } from "@/lib/payload-queries";

async function AuthActionLinks() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <Link
        href="/login"
        className="inline-flex items-center gap-1.5 rounded-full border border-border-strong bg-pure px-2.5 sm:px-3 py-1 text-xs font-medium text-ink hover:border-gerua hover:text-gerua transition-colors whitespace-nowrap"
      >
        <User className="h-3.5 w-3.5 shrink-0" />
        <span>लॉगिन</span>
      </Link>
    );
  }

  return (
    <div className="inline-flex items-center gap-1.5 sm:gap-2 flex-wrap justify-end">
      {isStaffRole(user.role) && (
        <Link
          href="/admin"
          className="inline-flex items-center gap-1 rounded-full bg-gerua-soft border border-gerua/30 px-2.5 py-1 text-xs font-medium text-gerua hover:bg-gerua hover:text-pure transition-colors whitespace-nowrap"
        >
          <Shield className="h-3.5 w-3.5 shrink-0" />
          <span>
            CMS<span className="hidden sm:inline"> प्रशासन</span>
          </span>
        </Link>
      )}
      <Link
        href="/account"
        className="inline-flex items-center gap-1.5 rounded-full border border-border-strong bg-pure px-2.5 sm:px-3 py-1 text-xs font-medium text-ink hover:border-gerua hover:text-gerua transition-colors whitespace-nowrap"
      >
        <User className="h-3.5 w-3.5 shrink-0" />
        <span className="max-w-[88px] sm:max-w-[130px] truncate">{user.name}</span>
      </Link>
    </div>
  );
}

export function Masthead() {
  return (
    <header className="w-full bg-paper border-b border-border-subtle">
      {/* Top Literary Strip */}
      <div className="w-full border-b border-border-subtle bg-surface/70">
        <div className="mx-auto max-w-[1560px] px-4 sm:px-6 lg:px-10 py-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 text-xs text-ink-secondary">
          <div className="flex items-center gap-3 min-w-0">
            <span className="inline-flex items-center gap-1.5 font-medium text-ink shrink-0 whitespace-nowrap">
              <span className="h-1.5 w-1.5 rounded-full bg-haldi" />
              ISSN 2395-7255
            </span>
            <span className="hidden md:inline text-border-strong">|</span>
            <span className="hidden md:inline truncate">
              भोजपुरी साहित्य, लोकसंस्कृति आ ई-पत्रिका के समर्पित मंच · पंजवार, सिवान (बिहार)
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-1.5 sm:gap-2">
            <Link
              href="/submit"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-gerua px-3 py-1 text-xs font-medium text-pure hover:bg-gerua-hover transition-colors whitespace-nowrap"
            >
              <Feather className="h-3.5 w-3.5 shrink-0" />
              <span>रचना भेजीं</span>
            </Link>
            <ThemeToggle />
            <Suspense
              fallback={
                <span className="inline-block h-7 w-16 rounded-full bg-surface border border-border-subtle" />
              }
            >
              <AuthActionLinks />
            </Suspense>
          </div>
        </div>
      </div>

      {/* Main Masthead with Brand Logo */}
      <div className="mx-auto max-w-[1560px] px-4 sm:px-6 lg:px-10 py-4 md:py-5 flex flex-col sm:flex-row items-center justify-center sm:justify-between gap-4">
        <BrandMark size="md" />

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <Suspense
            fallback={
              <div className="flex-1 sm:w-64 md:w-80 h-9 rounded-full border border-border-subtle bg-surface" />
            }
          >
            <HeaderSearch />
          </Suspense>
          <Link
            href="/magazines"
            className="hidden lg:inline-flex items-center gap-2 rounded-md border border-gerua/40 bg-gerua-soft px-4 py-2 text-sm font-medium text-gerua hover:bg-gerua hover:text-pure transition-colors shrink-0"
          >
            <BookOpen className="h-4 w-4" />
            <span>ई-पत्रिका पढ़ीं</span>
          </Link>
        </div>
      </div>

      {/* Sticky Literary Navigation */}
      <nav
        aria-label="Primary Literary Navigation"
        className="w-full border-t border-border-subtle bg-paper/95 backdrop-blur-sm sticky top-0 z-40"
      >
        <div className="mx-auto max-w-[1560px] px-4 sm:px-6 lg:px-10">
          <NavLinks />
        </div>
      </nav>
    </header>
  );
}
