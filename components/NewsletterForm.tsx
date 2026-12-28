"use client";

import { useState } from "react";
import { Check, Loader2, Send } from "lucide-react";

export function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState("");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("loading");
    setMessage("");

    try {
      const res = await fetch("/api/reader/subscribers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus("error");
        setMessage(data.error || "कुछ गड़बड़ी भइल।");
        return;
      }
      setStatus("success");
      setMessage(data.message || "सदस्यता सफल भइल!");
      setEmail("");
    } catch {
      setStatus("error");
      setMessage("नेटवर्क में दिक्कत बा, फेर कोशिश करीं।");
    }
  }

  return (
    <form onSubmit={onSubmit} className="w-full max-w-lg space-y-2">
      <div className="flex flex-col sm:flex-row gap-2.5">
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="राउर ईमेल पता लिखीं (you@example.com)"
          className="flex-1 rounded-md border border-border-strong bg-pure px-4 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-gerua focus:outline-none"
        />
        <button
          type="submit"
          disabled={status === "loading"}
          className="inline-flex items-center justify-center gap-2 rounded-md bg-gerua px-5 py-2.5 text-sm font-medium text-pure hover:bg-gerua-hover disabled:opacity-60 transition-colors cursor-pointer shrink-0"
        >
          {status === "loading" ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : status === "success" ? (
            <Check className="h-4 w-4" />
          ) : (
            <Send className="h-4 w-4" />
          )}
          <span>जुड़ीं</span>
        </button>
      </div>
      {message && (
        <p
          className={`text-xs font-medium ${
            status === "error" ? "text-breaking" : "text-success"
          }`}
        >
          {message}
        </p>
      )}
    </form>
  );
}
