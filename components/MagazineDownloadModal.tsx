"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  ExternalLink,
  Loader2,
  Mail,
  MessageCircle,
  X,
} from "lucide-react";
import { MagazineCoverImage } from "./MagazineCoverImage";

export interface DownloadModalItem {
  id: string;
  slug: string;
  title: string;
  tags: string[];
  coverImage?: string | null;
  coverImageThumb?: string | null;
  issueNumber?: string | null;
  issuePeriod?: string | null;
}

interface MagazineDownloadModalProps {
  magazine: DownloadModalItem | null;
  initialUser?: { name: string; email: string } | null;
  apiBasePath?: string;
  skipTag?: string;
  onClose: () => void;
}

interface SavedReaderLead {
  name: string;
  email: string;
  phone: string;
  joinedNewsletter: boolean;
  joinedWhatsApp: boolean;
  savedAt: number;
}

type ModalStep = 1 | 2 | 3;

const STORAGE_KEY = "aakhar-reader-lead";
const LEAD_TTL_MS = 30 * 24 * 60 * 60 * 1000;

function readSavedLead(): SavedReaderLead | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedReaderLead>;
    if (
      !parsed ||
      typeof parsed.name !== "string" ||
      typeof parsed.email !== "string" ||
      typeof parsed.phone !== "string" ||
      typeof parsed.savedAt !== "number"
    ) {
      return null;
    }
    if (Date.now() - parsed.savedAt > LEAD_TTL_MS) {
      localStorage.removeItem(STORAGE_KEY);
      return null;
    }
    if (parsed.name.trim().length < 2 || !parsed.email.includes("@")) {
      return null;
    }
    return {
      name: parsed.name.trim(),
      email: parsed.email.trim().toLowerCase(),
      phone: parsed.phone.trim(),
      joinedNewsletter: Boolean(parsed.joinedNewsletter),
      joinedWhatsApp: Boolean(parsed.joinedWhatsApp),
      savedAt: parsed.savedAt,
    };
  } catch {
    return null;
  }
}

function writeSavedLead(lead: SavedReaderLead) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(lead));
  } catch {
    // ignore storage errors
  }
}

function clearSavedLead() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

function triggerBrowserDownload(url: string, filename: string) {
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

export function MagazineDownloadModal({
  magazine,
  initialUser,
  apiBasePath = "/api/reader/magazines",
  skipTag = "आखर",
  onClose,
}: MagazineDownloadModalProps) {
  const [step, setStep] = useState<ModalStep>(1);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [leadId, setLeadId] = useState("");
  const [joinedNewsletter, setJoinedNewsletter] = useState(true);
  const [joinedWhatsApp, setJoinedWhatsApp] = useState(true);
  const [isReturningUser, setIsReturningUser] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [downloadUrl, setDownloadUrl] = useState("");
  const [directUrl, setDirectUrl] = useState("");
  const [whatsappUrl, setWhatsappUrl] = useState(
    process.env.NEXT_PUBLIC_WHATSAPP_CHANNEL_URL || ""
  );
  const [downloadState, setDownloadState] = useState<
    "idle" | "checking" | "started" | "private" | "error"
  >("idle");
  const [downloadMessage, setDownloadMessage] = useState("");

  useEffect(() => {
    if (!magazine) return;

    let cancelled = false;
    const activeItem = magazine;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);

    setLeadId("");
    setSubmitting(false);
    setError("");
    setDownloadUrl("");
    setDirectUrl("");
    setDownloadMessage("");

    async function probeAndStartDownload(url: string, slug: string) {
      try {
        const probe = await fetch(url, { method: "HEAD" });
        if (cancelled) return;
        if (probe.ok) {
          setDownloadState("started");
          triggerBrowserDownload(url, `${slug}.pdf`);
        } else if (probe.status === 403) {
          setDownloadState("private");
          setDownloadMessage(
            "ई PDF फाइल अभी Google Drive पर प्राइवेट (Restricted) बा। कृपया Drive फोल्डर के शेयरिंग 'Anyone with the link' करीं।"
          );
        } else {
          setDownloadState("error");
          setDownloadMessage("डाउनलोड शुरू ना हो पावल। नीचे दिहल लिंक से कोशिश करीं।");
        }
      } catch {
        if (cancelled) return;
        setDownloadState("error");
        setDownloadMessage("डाउनलोड शुरू ना हो पावल। नीचे दिहल लिंक से कोशिश करीं।");
      }
    }

    const saved = readSavedLead();
    if (saved) {
      setName(saved.name);
      setEmail(saved.email);
      setPhone(saved.phone);
      setJoinedNewsletter(saved.joinedNewsletter);
      setJoinedWhatsApp(saved.joinedWhatsApp);
      setIsReturningUser(true);
      setStep(3);
      setDownloadState("checking");

      (async () => {
        try {
          const res = await fetch(
            `${apiBasePath}/${encodeURIComponent(activeItem.slug)}/lead`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                step: "repeat",
                name: saved.name,
                email: saved.email,
                phone: saved.phone,
                joinedNewsletter: saved.joinedNewsletter,
                joinedWhatsApp: saved.joinedWhatsApp,
              }),
            }
          );
          if (cancelled) return;

          if (res.status === 400) {
            clearSavedLead();
            setIsReturningUser(false);
            setStep(1);
            setDownloadState("idle");
            setName(initialUser?.name || "");
            setEmail(initialUser?.email || "");
            setPhone("");
            setJoinedNewsletter(true);
            setJoinedWhatsApp(true);
            return;
          }

          const data = (await res.json()) as {
            ok?: boolean;
            downloadUrl?: string;
            directUrl?: string | null;
            directDriveUrl?: string | null;
            whatsappChannelUrl?: string;
            error?: string;
          };

          if (!res.ok || !data.ok || !data.downloadUrl) {
            setDownloadState("error");
            setDownloadMessage(data.error || "डाउनलोड लिंक बनावे में दिक्कत आइल।");
            return;
          }

          setDownloadUrl(data.downloadUrl);
          const resolvedDirect = data.directUrl || data.directDriveUrl || "";
          if (resolvedDirect) setDirectUrl(resolvedDirect);
          if (data.whatsappChannelUrl) setWhatsappUrl(data.whatsappChannelUrl);
          await probeAndStartDownload(data.downloadUrl, activeItem.slug);
        } catch {
          if (cancelled) return;
          setDownloadState("error");
          setDownloadMessage("नेटवर्क समस्या बा। कृपया फेर से कोशिश करीं।");
        }
      })();
    } else {
      setIsReturningUser(false);
      setStep(1);
      setDownloadState("idle");
      setName(initialUser?.name || "");
      setEmail(initialUser?.email || "");
      setPhone("");
      setJoinedNewsletter(true);
      setJoinedWhatsApp(true);
    }

    return () => {
      cancelled = true;
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [magazine, initialUser, apiBasePath, onClose]);

  if (!magazine) return null;

  const isDriveDirect = /drive\.google\.com|googleusercontent\.com/i.test(directUrl);
  const modalTag = magazine.tags.find((t) => t.trim() !== skipTag);

  function handleResetSavedProfile() {
    clearSavedLead();
    setIsReturningUser(false);
    setStep(1);
    setDownloadState("idle");
    setDownloadUrl("");
    setDirectUrl("");
    setDownloadMessage("");
    setError("");
    setLeadId("");
    setName(initialUser?.name || "");
    setEmail(initialUser?.email || "");
    setPhone("");
    setJoinedNewsletter(true);
    setJoinedWhatsApp(true);
  }

  async function handleStep1Submit(e: React.FormEvent) {
    e.preventDefault();
    if (!magazine) return;
    setError("");
    setSubmitting(true);

    try {
      const res = await fetch(
        `${apiBasePath}/${encodeURIComponent(magazine.slug)}/lead`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ step: 1, name, email, phone }),
        }
      );
      const data = (await res.json()) as { ok?: boolean; leadId?: string; error?: string };
      if (!res.ok || !data.ok || !data.leadId) {
        setError(data.error || "जानकारी सबमिट करे में दिक्कत आइल।");
        return;
      }
      setLeadId(data.leadId);
      setStep(2);
    } catch {
      setError("नेटवर्क समस्या बा। कृपया फेर से कोशिश करीं।");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStep2Submit(e: React.FormEvent) {
    e.preventDefault();
    if (!magazine) return;
    setError("");
    setSubmitting(true);

    try {
      const res = await fetch(
        `${apiBasePath}/${encodeURIComponent(magazine.slug)}/lead`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            step: 2,
            leadId,
            joinedNewsletter,
            joinedWhatsApp,
          }),
        }
      );
      const data = (await res.json()) as {
        ok?: boolean;
        downloadUrl?: string;
        directUrl?: string | null;
        directDriveUrl?: string | null;
        whatsappChannelUrl?: string;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.downloadUrl) {
        setError(data.error || "डाउनलोड लिंक बनावे में दिक्कत आइल।");
        return;
      }

      // Remember reader in browser for 30 days across both E-Patrika & Kitab-Ghar
      writeSavedLead({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        joinedNewsletter,
        joinedWhatsApp,
        savedAt: Date.now(),
      });

      setDownloadUrl(data.downloadUrl);
      const resolvedDirect = data.directUrl || data.directDriveUrl || "";
      if (resolvedDirect) setDirectUrl(resolvedDirect);
      if (data.whatsappChannelUrl) setWhatsappUrl(data.whatsappChannelUrl);
      setStep(3);
      setDownloadState("checking");

      try {
        const probe = await fetch(data.downloadUrl, { method: "HEAD" });
        if (probe.ok) {
          setDownloadState("started");
          triggerBrowserDownload(data.downloadUrl, `${magazine.slug}.pdf`);
        } else if (probe.status === 403) {
          setDownloadState("private");
          setDownloadMessage(
            "ई PDF फाइल अभी Google Drive पर प्राइवेट (Restricted) बा। कृपया Drive फोल्डर के शेयरिंग 'Anyone with the link' करीं।"
          );
        } else {
          setDownloadState("error");
          setDownloadMessage("डाउनलोड शुरू ना हो पावल। नीचे दिहल लिंक से कोशिश करीं।");
        }
      } catch {
        setDownloadState("error");
        setDownloadMessage("डाउनलोड शुरू ना हो पावल। नीचे दिहल लिंक से कोशिश करीं।");
      }
    } catch {
      setError("नेटवर्क समस्या बा। कृपया फेर से कोशिश करीं।");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-ink/60 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="download-modal-title"
    >
      <div
        className="w-full max-w-lg rounded-xl border-2 border-ink bg-paper shadow-2xl overflow-hidden max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-surface border-b border-border-subtle px-5 py-4 flex items-start gap-4">
          <div className="w-14 h-20 rounded border border-border-strong overflow-hidden shrink-0 bg-paper">
            <MagazineCoverImage
              src={magazine.coverImageThumb || magazine.coverImage}
              alt={magazine.title}
              issueNumber={magazine.issueNumber}
              issuePeriod={magazine.issuePeriod}
              compact
            />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 text-xs font-semibold text-gerua mb-1">
              <span>
                {step === 1 && "चरण 1 / 2 · पाठक जानकारी"}
                {step === 2 && "चरण 2 / 2 · सदस्यता विकल्प"}
                {step === 3 && (isReturningUser ? "तुरंत डाउनलोड" : "डाउनलोड तैयार बा")}
              </span>
            </div>
            <h2
              id="download-modal-title"
              className="font-display font-bold text-xl leading-[1.3] text-ink line-clamp-2"
            >
              {magazine.title}
            </h2>
            {modalTag && (
              <span className="mt-1.5 inline-block rounded bg-gerua-soft px-2 py-0.5 text-[11px] font-medium text-gerua">
                {modalTag}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="बंद करीं"
            className="h-8 w-8 rounded-full border border-border-strong bg-pure text-ink-secondary hover:border-gerua hover:text-gerua inline-flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5">
          {step === 1 && (
            <form onSubmit={handleStep1Submit} className="space-y-4">
              <p className="text-sm text-ink-secondary leading-[1.7]">
                ई पूरा PDF डाउनलोड करे खातिर एक बेर आपन नाम, ईमेल आ फ़ोन नंबर दीं। अगिला बेर
                से डाउनलोड तुरंत शुरू हो जाई।
              </p>

              <div className="space-y-1.5">
                <label htmlFor="lead-name" className="block text-xs font-semibold text-ink">
                  पूरा नाम (Name) *
                </label>
                <input
                  id="lead-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="जइसे: राजेश तिवारी"
                  className="w-full rounded-md border border-border-strong bg-pure px-3.5 py-2.5 text-sm text-ink focus:border-gerua focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="lead-email" className="block text-xs font-semibold text-ink">
                  ईमेल पता (Email) *
                </label>
                <input
                  id="lead-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-md border border-border-strong bg-pure px-3.5 py-2.5 text-sm text-ink focus:border-gerua focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="lead-phone" className="block text-xs font-semibold text-ink">
                  फ़ोन नंबर (Phone No.) *
                </label>
                <input
                  id="lead-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full rounded-md border border-border-strong bg-pure px-3.5 py-2.5 text-sm text-ink focus:border-gerua focus:outline-none"
                />
              </div>

              {error && (
                <p className="rounded-md border border-breaking/40 bg-breaking/10 px-3 py-2 text-xs font-medium text-breaking">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-gerua px-5 py-2.5 text-sm font-semibold text-pure hover:bg-gerua-hover disabled:opacity-60 transition-colors cursor-pointer"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>आगे बढ़ीं →</span>
              </button>
            </form>
          )}

          {step === 2 && (
            <form onSubmit={handleStep2Submit} className="space-y-4">
              <p className="text-sm text-ink-secondary leading-[1.7]">
                का रउआ नयका अंक, किताब, साहित्यिक आयोजन आ खास रचना के सूचना पावे खातिर आखर से
                जुड़ल चाहब?
              </p>

              <div className="space-y-3">
                <label className="flex items-start gap-3 rounded-lg border border-border-strong bg-surface p-3.5 cursor-pointer hover:border-gerua transition-colors">
                  <input
                    type="checkbox"
                    checked={joinedNewsletter}
                    onChange={(e) => setJoinedNewsletter(e.target.checked)}
                    className="mt-1 h-4 w-4 accent-[#B33A22]"
                  />
                  <div className="space-y-0.5">
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink">
                      <Mail className="h-4 w-4 text-gerua" />
                      आखर ईमेल समाचार पत्रिका (Newsletter) से जुड़ीं
                    </span>
                    <p className="text-xs text-ink-muted">
                      हर नयका अंक, पुस्तक आ चुनल भोजपुरी साहित्य सीधे ईमेल पर।
                    </p>
                  </div>
                </label>

                <label className="flex items-start gap-3 rounded-lg border border-border-strong bg-surface p-3.5 cursor-pointer hover:border-gerua transition-colors">
                  <input
                    type="checkbox"
                    checked={joinedWhatsApp}
                    onChange={(e) => setJoinedWhatsApp(e.target.checked)}
                    className="mt-1 h-4 w-4 accent-[#B33A22]"
                  />
                  <div className="space-y-0.5">
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink">
                      <MessageCircle className="h-4 w-4 text-success" />
                      आखर WhatsApp चैनल से जुड़ीं
                    </span>
                    <p className="text-xs text-ink-muted">
                      सीधे WhatsApp पर नयका पत्रिका आ साहित्यिक खबर पाईं।
                    </p>
                  </div>
                </label>
              </div>

              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-success hover:underline"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>WhatsApp चैनल अभी खोलीं</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}

              {error && (
                <p className="rounded-md border border-breaking/40 bg-breaking/10 px-3 py-2 text-xs font-medium text-breaking">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-gerua px-5 py-2.5 text-sm font-semibold text-pure hover:bg-gerua-hover disabled:opacity-60 transition-colors cursor-pointer"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Download className="h-4 w-4" />
                )}
                <span>सबमिट करीं आ PDF डाउनलोड करीं</span>
              </button>
            </form>
          )}

          {step === 3 && (
            <div className="space-y-4 text-center">
              {downloadState === "checking" && (
                <div className="py-4 space-y-2">
                  <Loader2 className="h-8 w-8 animate-spin text-gerua mx-auto" />
                  <p className="text-sm text-ink-secondary">
                    {isReturningUser
                      ? `स्वागत बा, ${name}! PDF डाउनलोड तैयार हो रहल बा…`
                      : "PDF डाउनलोड तैयार हो रहल बा…"}
                  </p>
                </div>
              )}

              {downloadState === "started" && (
                <div className="space-y-2">
                  <CheckCircle2 className="h-10 w-10 text-success mx-auto" />
                  <h3 className="font-display font-bold text-2xl text-ink">
                    {isReturningUser
                      ? `स्वागत बा, ${name}! डाउनलोड शुरू हो गइल`
                      : "धन्यवाद! डाउनलोड शुरू हो गइल"}
                  </h3>
                  <p className="text-sm text-ink-secondary">
                    अगर PDF अपने आप डाउनलोड ना भइल होखे त नीचे बटन पर क्लिक करीं।
                  </p>
                </div>
              )}

              {(downloadState === "private" || downloadState === "error") && (
                <div className="rounded-lg border border-warning/40 bg-warning/10 p-4 text-left space-y-1.5">
                  <div className="flex items-center gap-2 text-sm font-semibold text-warning">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    <span>
                      {downloadState === "private"
                        ? "Google Drive अनुमति जरूरी बा"
                        : "ऑटो-डाउनलोड में समस्या आइल"}
                    </span>
                  </div>
                  <p className="text-xs text-ink-secondary leading-[1.6]">{downloadMessage}</p>
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
                {downloadUrl && (
                  <a
                    href={downloadUrl}
                    download={`${magazine.slug}.pdf`}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-md bg-gerua px-4 py-2.5 text-sm font-semibold text-pure hover:bg-gerua-hover transition-colors"
                  >
                    <Download className="h-4 w-4" />
                    <span>PDF फेर से डाउनलोड करीं</span>
                  </a>
                )}

                {directUrl && (
                  <a
                    href={directUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-md border border-border-strong bg-pure px-4 py-2.5 text-sm font-medium text-ink hover:border-gerua hover:text-gerua transition-colors"
                  >
                    <ExternalLink className="h-4 w-4" />
                    <span>{isDriveDirect ? "Google Drive पर खोलीं" : "सीधे लिंक से खोलीं"}</span>
                  </a>
                )}
              </div>

              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 rounded-md border border-success/40 bg-success/10 px-4 py-2 text-xs font-semibold text-success hover:bg-success hover:text-pure transition-colors"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>
                    {!joinedWhatsApp
                      ? "नयका अंक खातिर WhatsApp चैनल से जुड़ीं"
                      : "आखर WhatsApp चैनल से जुड़ीं"}
                  </span>
                </a>
              )}

              {email && (
                <div className="pt-3 mt-2 border-t border-border-subtle flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs text-ink-muted">
                  <span>रउआ {email} के रूप में डाउनलोड कर रहल बानी</span>
                  <span>·</span>
                  <button
                    type="button"
                    onClick={handleResetSavedProfile}
                    className="font-semibold text-gerua hover:underline cursor-pointer"
                  >
                    विवरण बदलीं (Not you?)
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
