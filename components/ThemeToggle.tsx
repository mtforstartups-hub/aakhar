"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { useLocale } from "./LanguageProvider";

export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const { copy } = useLocale();
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const current = document.documentElement.getAttribute("data-theme");
    setTheme(current === "dark" ? "dark" : "light");
  }, []);

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    try {
      localStorage.setItem("aakhar-theme", next);
    } catch {
      // ignore storage errors
    }
  }

  const label = theme === "dark" ? copy.topBar.dayMode : copy.topBar.nightMode;

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={theme === "dark" ? "Switch to day mode" : "Switch to night mode"}
      title={theme === "dark" ? copy.topBar.dayMode : copy.topBar.nightMode}
      className="inline-flex items-center gap-1.5 rounded-full border border-border-strong bg-pure px-2.5 py-1 text-xs font-medium text-ink-secondary hover:border-gerua hover:text-gerua transition-colors cursor-pointer"
    >
      {mounted && theme === "dark" ? (
        <Sun className="h-3.5 w-3.5 text-haldi" />
      ) : (
        <Moon className="h-3.5 w-3.5 text-ink-secondary" />
      )}
      {!compact && <span className="hidden sm:inline">{mounted ? label : copy.topBar.nightMode}</span>}
    </button>
  );
}
