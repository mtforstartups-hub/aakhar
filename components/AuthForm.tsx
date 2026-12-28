"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, LogIn, UserPlus } from "lucide-react";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get("next") || "/";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const endpoint =
        mode === "login" ? "/api/reader/auth/login" : "/api/reader/auth/register";
      const payload = mode === "login" ? { email, password } : { name, email, password };
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "समस्या आइल।");
        setLoading(false);
        return;
      }

      const safeNext = nextUrl.startsWith("/") ? nextUrl : "/";
      router.push(data.user?.role === "admin" && safeNext === "/" ? "/admin" : safeNext);
      router.refresh();
    } catch {
      setError("नेटवर्क में दिक्कत बा।");
      setLoading(false);
    }
  }

  return (
    <div className="w-full max-w-md rounded-xl border border-border-strong bg-surface p-7 md:p-8 shadow-sm">
      <div className="mb-6">
        <span className="text-xs font-semibold text-gerua">
          आखर भोजपुरी खाता · {mode === "login" ? "Sign In" : "Create Account"}
        </span>
        <h1 className="font-display font-bold text-3xl text-ink mt-1">
          {mode === "login" ? "लॉगिन करीं" : "नया खाता बनाईं"}
        </h1>
        <p className="text-sm text-ink-secondary mt-1">
          {mode === "login"
            ? "पसंदीदा रचना सहेजे आ ई-पत्रिका पढ़े खातिर प्रवेश करीं।"
            : "आखर पाठक परिवार से जुड़ के ई-पत्रिका आ बुकमार्क पायीं।"}
        </p>
      </div>

      <form onSubmit={onSubmit} className="space-y-4">
        {mode === "register" && (
          <div>
            <label className="block text-sm font-medium text-ink mb-1">पूरा नाव</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="राउर नाव"
              className="w-full rounded-md border border-border-strong bg-pure px-3.5 py-2.5 text-sm text-ink focus:border-gerua focus:outline-none"
            />
          </div>
        )}
        <div>
          <label className="block text-sm font-medium text-ink mb-1">ईमेल पता</label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-md border border-border-strong bg-pure px-3.5 py-2.5 text-sm text-ink focus:border-gerua focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-ink mb-1">पासवर्ड</label>
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full rounded-md border border-border-strong bg-pure px-3.5 py-2.5 text-sm text-ink focus:border-gerua focus:outline-none"
          />
        </div>

        {error && <p className="text-sm font-medium text-breaking">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-gerua px-5 py-2.5 text-sm font-semibold text-pure hover:bg-gerua-hover disabled:opacity-60 cursor-pointer"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : mode === "login" ? (
            <LogIn className="h-4 w-4" />
          ) : (
            <UserPlus className="h-4 w-4" />
          )}
          <span>{mode === "login" ? "प्रवेश करीं" : "खाता बनाईं"}</span>
        </button>
      </form>

      <div className="mt-6 pt-5 border-t border-border-subtle text-center text-sm text-ink-secondary">
        {mode === "login" ? (
          <>
            खाता नइखे?{" "}
            <Link
              href={`/register?next=${encodeURIComponent(nextUrl)}`}
              className="font-semibold text-gerua hover:underline"
            >
              नया खाता बनाईं
            </Link>
          </>
        ) : (
          <>
            पहिले से खाता बा?{" "}
            <Link
              href={`/login?next=${encodeURIComponent(nextUrl)}`}
              className="font-semibold text-gerua hover:underline"
            >
              लॉगिन करीं
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
