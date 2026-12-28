"use client";

import { useState } from "react";
import { CheckCircle2, Feather, Loader2 } from "lucide-react";
import type { CategoryRow } from "@/lib/types";

export function SubmitForm({ categories }: { categories: CategoryRow[] }) {
  const [title, setTitle] = useState("");
  const [authorName, setAuthorName] = useState("");
  const [location, setLocation] = useState("");
  const [categoryId, setCategoryId] = useState(categories[0]?.id || "cat-chintan");
  const [format, setFormat] = useState("article");
  const [body, setBody] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [feedback, setFeedback] = useState("");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("loading");
    setFeedback("");

    try {
      const res = await fetch("/api/reader/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, authorName, location, categoryId, format, body }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus("error");
        setFeedback(data.error || "रचना भेजे में दिक्कत आइल।");
        return;
      }
      setStatus("success");
      setFeedback(data.message);
      setTitle("");
      setBody("");
    } catch {
      setStatus("error");
      setFeedback("नेटवर्क में समस्या बा।");
    }
  }

  if (status === "success") {
    return (
      <div className="rounded-xl border border-success/40 bg-success/10 p-8 text-center space-y-4">
        <CheckCircle2 className="h-12 w-12 text-success mx-auto" />
        <h2 className="font-display font-bold text-2xl text-ink">धन्यवाद! रचना मिल गइल</h2>
        <p className="font-reading text-lg text-ink-secondary">{feedback}</p>
        <button
          type="button"
          onClick={() => setStatus("idle")}
          className="rounded-md bg-gerua px-5 py-2.5 text-sm font-medium text-pure hover:bg-gerua-hover cursor-pointer"
        >
          एगो अउर रचना भेजीं
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div>
          <label className="block text-sm font-medium text-ink mb-1.5">रचना के शीर्षक *</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="उदा. गाँव के याद..."
            className="w-full rounded-md border border-border-strong bg-pure px-4 py-2.5 text-sm text-ink focus:border-gerua focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-ink mb-1.5">रचनाकार के नाव *</label>
          <input
            type="text"
            required
            value={authorName}
            onChange={(e) => setAuthorName(e.target.value)}
            placeholder="राउर पूरा नाव"
            className="w-full rounded-md border border-border-strong bg-pure px-4 py-2.5 text-sm text-ink focus:border-gerua focus:outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div>
          <label className="block text-sm font-medium text-ink mb-1.5">शहर / गाँव</label>
          <input
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="उदा. सिवान, बिहार"
            className="w-full rounded-md border border-border-strong bg-pure px-4 py-2.5 text-sm text-ink focus:border-gerua focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-ink mb-1.5">स्तंभ (Category)</label>
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="w-full rounded-md border border-border-strong bg-pure px-4 py-2.5 text-sm text-ink focus:border-gerua focus:outline-none"
          >
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-ink mb-1.5">विधा (Format)</label>
          <select
            value={format}
            onChange={(e) => setFormat(e.target.value)}
            className="w-full rounded-md border border-border-strong bg-pure px-4 py-2.5 text-sm text-ink focus:border-gerua focus:outline-none"
          >
            <option value="article">लेख / ब्लॉग</option>
            <option value="poetry">कविता / ग़ज़ल / गीत</option>
            <option value="story">कथा-कहानी</option>
            <option value="news">सांस्कृतिक समाचार</option>
          </select>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-ink mb-1.5">
          आपन मौलिक रचना (हिंदी / भोजपुरी यूनिकोड में) *
        </label>
        <textarea
          required
          rows={11}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="इहाँ आपन कविता, कहानी भा लेख लिखीं…"
          className="w-full rounded-md border border-border-strong bg-pure px-4 py-3 font-reading text-lg leading-[1.85] text-ink focus:border-gerua focus:outline-none"
        />
      </div>

      {status === "error" && (
        <p className="text-sm font-medium text-breaking">{feedback}</p>
      )}

      <button
        type="submit"
        disabled={status === "loading"}
        className="inline-flex items-center gap-2 rounded-md bg-gerua px-6 py-3 text-sm font-semibold text-pure hover:bg-gerua-hover disabled:opacity-60 cursor-pointer"
      >
        {status === "loading" ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Feather className="h-4 w-4" />
        )}
        <span>संपादन मंडल लगे भेजीं</span>
      </button>
    </form>
  );
}
