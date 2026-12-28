"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import HTMLFlipBook from "react-pageflip";
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  FileText,
  List,
  Loader2,
  Lock,
  Mail,
  Maximize2,
  Minimize2,
  Unlock,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type { TocItem } from "@/lib/types";

interface FlipbookReaderProps {
  slug: string;
  title: string;
  totalPages: number;
  freePreviewPages: number;
  hasAccess: boolean;
  isPaid: boolean;
  priceInr: number;
  toc: TocItem[];
  isLoggedIn: boolean;
  allowDemoUnlock: boolean;
  editorialEmail: string;
}

interface FlipBookHandle {
  pageFlip: () => {
    flipNext: () => void;
    flipPrev: () => void;
    flip: (pageIndex: number) => void;
    getCurrentPageIndex: () => number;
  };
}

interface PdfDocLike {
  numPages: number;
  getPage: (pageNumber: number) => Promise<{
    getViewport: (opts: { scale: number }) => { width: number; height: number };
    render: (opts: {
      canvasContext: CanvasRenderingContext2D;
      viewport: { width: number; height: number };
    }) => { promise: Promise<void> };
  }>;
  destroy?: () => Promise<void>;
  cleanup?: () => Promise<void>;
}

interface PdfLoadingTaskLike {
  promise: Promise<PdfDocLike>;
  destroy?: () => Promise<void>;
}

function safeDisposePdf(
  doc: PdfDocLike | null,
  task?: PdfLoadingTaskLike | null
) {
  try {
    if (task && typeof task.destroy === "function") {
      void task.destroy().catch(() => {});
      return;
    }
    if (doc && typeof doc.destroy === "function") {
      void doc.destroy().catch(() => {});
    } else if (doc && typeof doc.cleanup === "function") {
      void doc.cleanup().catch(() => {});
    }
  } catch {
    // ignore disposal errors during React StrictMode double-mount
  }
}

const FlipPage = React.forwardRef<
  HTMLDivElement,
  { children: React.ReactNode; className?: string }
>(({ children, className = "" }, ref) => (
  <div
    ref={ref}
    className={`bg-[#FFFDF9] overflow-hidden shadow-inner select-none ${className}`}
  >
    {children}
  </div>
));
FlipPage.displayName = "FlipPage";

export function FlipbookReader({
  slug,
  title,
  totalPages,
  freePreviewPages,
  hasAccess: initialHasAccess,
  isPaid,
  priceInr,
  toc,
  isLoggedIn,
  allowDemoUnlock,
  editorialEmail,
}: FlipbookReaderProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const flipBookRef = useRef<FlipBookHandle | null>(null);
  const pdfDocRef = useRef<PdfDocLike | null>(null);
  const loadingTaskRef = useRef<PdfLoadingTaskLike | null>(null);
  const renderingRef = useRef<Set<number>>(new Set());

  const [hasAccess, setHasAccess] = useState(initialHasAccess);
  const [pdfVersion, setPdfVersion] = useState(0);
  const [numLoadedPages, setNumLoadedPages] = useState(0);
  const [pageImages, setPageImages] = useState<Record<number, string>>({});
  const [currentPage, setCurrentPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [tocOpen, setTocOpen] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [unlocking, setUnlocking] = useState(false);
  const [unlockMessage, setUnlockMessage] = useState("");
  const [isMobile, setIsMobile] = useState(false);
  const [singlePageMode, setSinglePageMode] = useState(false);
  const [stageWidth, setStageWidth] = useState(1280);
  const [viewportHeight, setViewportHeight] = useState(900);
  const [pageAspect, setPageAspect] = useState(0.715);

  useEffect(() => {
    function handleResize() {
      setIsMobile(window.innerWidth < 900);
      setViewportHeight(window.innerHeight);
    }
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect?.width;
      if (!width) return;
      // Round to 20px buckets so small window jitters don't remount the flipbook
      const bucketed = Math.max(300, Math.round(width / 20) * 20);
      setStageWidth((prev) => (prev === bucketed ? prev : bucketed));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    function onFsChange() {
      setIsFullscreen(Boolean(document.fullscreenElement));
    }
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  const renderPageToDataUrl = useCallback(async (pageNum: number) => {
    const doc = pdfDocRef.current;
    if (!doc || pageNum < 1 || pageNum > doc.numPages) return;
    if (renderingRef.current.has(pageNum)) return;

    renderingRef.current.add(pageNum);
    try {
      const page = await doc.getPage(pageNum);
      const viewport = page.getViewport({ scale: 2.1 });
      const canvas = document.createElement("canvas");
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      await page.render({ canvasContext: ctx, viewport }).promise;
      const dataUrl = canvas.toDataURL("image/jpeg", 0.92);
      setPageImages((prev) => (prev[pageNum] ? prev : { ...prev, [pageNum]: dataUrl }));
    } catch (err) {
      console.error(`Failed rendering PDF page ${pageNum}:`, err);
    } finally {
      renderingRef.current.delete(pageNum);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError("");
    setPageImages({});
    renderingRef.current.clear();

    async function loadPdf() {
      let localTask: PdfLoadingTaskLike | null = null;
      try {
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

        const url = `/api/reader/magazines/${encodeURIComponent(slug)}/file?v=${pdfVersion}`;
        const res = await fetch(url);
        if (!res.ok) {
          let errMessage = "ई-पत्रिका लोड करे में समस्या आइल। कृपया पन्ना रिफ्रेश करीं।";
          try {
            const errJson = (await res.json()) as { error?: string };
            if (errJson?.error) errMessage = errJson.error;
          } catch {
            // ignore non-JSON errors
          }
          if (!cancelled) {
            setLoadError(errMessage);
            setLoading(false);
          }
          return;
        }
        const pdfBytes = new Uint8Array(await res.arrayBuffer());
        if (cancelled) return;

        localTask = pdfjs.getDocument({
          data: pdfBytes,
          verbosity: pdfjs.VerbosityLevel?.ERRORS ?? 0,
        }) as unknown as PdfLoadingTaskLike;
        loadingTaskRef.current = localTask;

        const doc = await localTask.promise;

        if (cancelled) {
          safeDisposePdf(doc, localTask);
          return;
        }

        if (pdfDocRef.current && pdfDocRef.current !== doc) {
          safeDisposePdf(pdfDocRef.current);
        }

        pdfDocRef.current = doc;
        setNumLoadedPages(doc.numPages);

        const firstPage = await doc.getPage(1);
        const vp = firstPage.getViewport({ scale: 1 });
        if (vp.height > 0) {
          setPageAspect(vp.width / vp.height);
        }

        const initialCount = Math.min(doc.numPages, 4);
        for (let i = 1; i <= initialCount; i++) {
          await renderPageToDataUrl(i);
        }

        if (!cancelled) {
          setLoading(false);
        }
      } catch (err) {
        if (cancelled) return;
        console.error("PDF load error:", err);
        setLoadError("ई-पत्रिका लोड करे में समस्या आइल। कृपया पन्ना रिफ्रेश करीं।");
        setLoading(false);
      }
    }

    loadPdf();
    return () => {
      cancelled = true;
      safeDisposePdf(pdfDocRef.current, loadingTaskRef.current);
      loadingTaskRef.current = null;
    };
  }, [slug, pdfVersion, renderPageToDataUrl]);

  useEffect(() => {
    return () => {
      safeDisposePdf(pdfDocRef.current, loadingTaskRef.current);
      pdfDocRef.current = null;
      loadingTaskRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!numLoadedPages) return;
    const center = currentPage + 1;
    const start = Math.max(1, center - 2);
    const end = Math.min(numLoadedPages, center + 4);
    for (let i = start; i <= end; i++) {
      if (!pageImages[i]) {
        void renderPageToDataUrl(i);
      }
    }
  }, [currentPage, numLoadedPages, pageImages, renderPageToDataUrl]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === "ArrowRight") flipBookRef.current?.pageFlip()?.flipNext();
      if (e.key === "ArrowLeft") flipBookRef.current?.pageFlip()?.flipPrev();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  function goToPage(pageNumber1Indexed: number) {
    const maxReadable = numLoadedPages;
    if (!hasAccess && pageNumber1Indexed > maxReadable) {
      flipBookRef.current?.pageFlip()?.flip(maxReadable);
      setTocOpen(false);
      return;
    }
    const targetIdx = Math.max(0, Math.min(pageNumber1Indexed - 1, maxReadable - 1));
    flipBookRef.current?.pageFlip()?.flip(targetIdx);
    setTocOpen(false);
  }

  async function toggleFullscreen() {
    if (!containerRef.current) return;
    try {
      if (!document.fullscreenElement) {
        await containerRef.current.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // ignore unsupported fullscreen
    }
  }

  async function handleDemoUnlock() {
    setUnlocking(true);
    setUnlockMessage("");
    try {
      const res = await fetch(`/api/reader/magazines/${encodeURIComponent(slug)}/unlock`, {
        method: "POST",
      });
      const data = await res.json();
      if (!res.ok) {
        setUnlockMessage(data.error || "अनलॉक में दिक्कत आइल।");
        setUnlocking(false);
        return;
      }
      setHasAccess(true);
      setPdfVersion((v) => v + 1);
      setUnlockMessage(data.message || "पूरा अंक अनलॉक हो गइल!");
    } catch {
      setUnlockMessage("नेटवर्क में दिक्कत बा।");
    } finally {
      setUnlocking(false);
    }
  }

  const effectiveTotalPages = hasAccess ? Math.max(totalPages, numLoadedPages) : totalPages;
  const lockedCount = Math.max(0, totalPages - numLoadedPages);
  const showPaywallSlide = !hasAccess && isPaid && lockedCount > 0;
  const totalBookLeaves = numLoadedPages + (showPaywallSlide ? 1 : 0);

  const isSingleView = isMobile || singlePageMode;
  const safeAspect = Math.min(1.2, Math.max(0.55, pageAspect));
  const maxStageHeight = isFullscreen
    ? Math.max(520, viewportHeight - 130)
    : isMobile
      ? 600
      : Math.min(880, Math.max(680, viewportHeight - 180));

  let pageWidth: number;
  let pageHeight: number;

  if (isSingleView) {
    const availW = isMobile ? Math.max(280, stageWidth - 24) : Math.min(stageWidth - 140, 760);
    pageWidth = Math.floor(availW);
    pageHeight = Math.round(pageWidth / safeAspect);
    if (pageHeight > maxStageHeight) {
      pageHeight = Math.floor(maxStageHeight);
      pageWidth = Math.round(pageHeight * safeAspect);
    }
  } else {
    const spreadAvailW = Math.min(Math.max(620, stageWidth - 150), 1440);
    pageWidth = Math.floor(spreadAvailW / 2);
    pageHeight = Math.round(pageWidth / safeAspect);
    if (pageHeight > maxStageHeight) {
      pageHeight = Math.floor(maxStageHeight);
      pageWidth = Math.round(pageHeight * safeAspect);
    }
  }

  const lockedTocHighlights = toc.filter((t) => t.page > numLoadedPages).slice(0, 5);

  // Build flat array of real React elements only — react-pageflip crashes if given false/null children
  const bookPages: React.ReactElement[] = Array.from({ length: numLoadedPages }, (_, idx) => {
    const pageNum = idx + 1;
    const imgSrc = pageImages[pageNum];
    return (
      <FlipPage key={`pdf-page-${pageNum}`}>
        <div className="relative w-full h-full bg-[#FFFDF9] flex items-center justify-center">
          {imgSrc ? (
            <img
              src={imgSrc}
              alt={`पन्ना ${pageNum}`}
              draggable={false}
              className="w-full h-full object-contain"
            />
          ) : (
            <div className="flex flex-col items-center gap-2 text-[#786F63]">
              <Loader2 className="h-5 w-5 animate-spin text-[#B33A22]" />
              <span className="text-xs">पन्ना {pageNum} लोड हो रहल बा…</span>
            </div>
          )}
          <span className="absolute bottom-2 right-3 text-[10px] text-[#786F63] bg-[#FAF7F2]/80 px-1.5 py-0.5 rounded tabular-nums">
            {pageNum} / {effectiveTotalPages}
          </span>
        </div>
      </FlipPage>
    );
  });

  if (showPaywallSlide) {
    bookPages.push(
      <FlipPage key="paywall-spread">
        <div className="w-full h-full bg-[#FAF7F2] text-[#1E1B18] p-5 md:p-7 flex flex-col justify-between border-l-4 border-[#B33A22] overflow-y-auto">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#F6E3DD] px-3 py-1 text-xs font-semibold text-[#B33A22]">
              <Lock className="h-3.5 w-3.5" />
              बाकी के {lockedCount} पन्ना लॉक बा
            </div>

            <h3 className="font-display font-bold text-2xl leading-[1.32] text-[#1E1B18]">
              पूरा अंक पढ़े खातिर अनलॉक करीं
            </h3>

            <p className="font-reading text-sm leading-[1.65] text-[#4E473E]">
              रउआ पहिला {numLoadedPages} पन्ना के फ्री झलक देख लिहनी। बाकी{" "}
              {lockedCount} पन्ना सुरक्षित बा — अनलॉक कइला के बाद पूरा {totalPages} पन्ना
              इहाँ तुरंत खुल जाई।
            </p>

            {lockedTocHighlights.length > 0 && (
              <div className="rounded border border-[#E4DCCF] bg-[#F3EDE2] p-3 space-y-1.5">
                <p className="text-[11px] font-semibold text-[#786F63]">
                  आगा के खास रचना:
                </p>
                <ul className="space-y-1 text-xs">
                  {lockedTocHighlights.map((item, i) => (
                    <li key={i} className="flex justify-between gap-2">
                      <span className="truncate font-medium">{item.title}</span>
                      <span className="text-[#B33A22] shrink-0">पृ. {item.page}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="space-y-2.5 pt-4 border-t border-[#E4DCCF]">
            <div className="flex items-baseline justify-between">
              <span className="text-xs text-[#786F63]">संपूर्ण डिजिटल अंक</span>
              <span className="font-display font-bold text-2xl text-[#B33A22]">
                ₹{priceInr}
              </span>
            </div>

            {!isLoggedIn ? (
              <Link
                href={`/login?next=${encodeURIComponent(`/magazines/${slug}`)}`}
                className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-[#B33A22] px-4 py-2.5 text-sm font-semibold text-[#FFFDF9] hover:bg-[#8F2B17] transition-colors"
              >
                <Lock className="h-4 w-4" />
                लॉगिन / खाता बनाईं आ अनलॉक करीं
              </Link>
            ) : allowDemoUnlock ? (
              <button
                type="button"
                onClick={handleDemoUnlock}
                disabled={unlocking}
                className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-[#B33A22] px-4 py-2.5 text-sm font-semibold text-[#FFFDF9] hover:bg-[#8F2B17] disabled:opacity-60 cursor-pointer"
              >
                {unlocking ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Unlock className="h-4 w-4" />
                )}
                डेमो अनलॉक करीं (Test Unlock)
              </button>
            ) : null}

            <p className="text-[11px] leading-[1.5] text-[#4E473E] flex items-start gap-1.5">
              <Mail className="h-3.5 w-3.5 text-[#B33A22] shrink-0 mt-0.5" />
              <span>
                ऑनलाइन पेमेंट गेटवे जल्द चालू होई। मैनुअल पहुँच खातिर{" "}
                <strong>{editorialEmail}</strong> पर संपर्क करीं।
              </span>
            </p>

            {unlockMessage && (
              <p className="text-xs font-medium text-[#2E6B47]">{unlockMessage}</p>
            )}
          </div>
        </div>
      </FlipPage>
    );
  }

  return (
    <div
      ref={containerRef}
      className="relative w-full bg-[#1C1916] text-[#EFECE6] rounded-xl border border-[#332E29] overflow-hidden flex flex-col min-h-[680px]"
    >
      {/* Top Reader Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-[#161412] border-b border-[#332E29]">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setTocOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded border border-[#4A433B] bg-[#211E1B] px-3 py-1.5 text-xs font-medium text-[#EFECE6] hover:border-[#D95B43] cursor-pointer shrink-0"
          >
            <List className="h-3.5 w-3.5" />
            <span>विषय-सूची</span>
          </button>
          <span className="text-sm font-display font-semibold truncate">{title}</span>
        </div>

        <div className="flex items-center gap-2 text-xs">
          {!hasAccess && isPaid ? (
            <span className="inline-flex items-center gap-1 rounded bg-[#D9A738]/20 text-[#D9A738] border border-[#D9A738]/40 px-2.5 py-1 font-medium">
              <Lock className="h-3 w-3" />
              फ्री झलक: {freePreviewPages} / {totalPages} पन्ना
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded bg-[#2E6B47]/25 text-[#7DD19E] border border-[#2E6B47]/50 px-2.5 py-1 font-medium">
              <Unlock className="h-3 w-3" />
              पूरा अंक: {effectiveTotalPages} पन्ना
            </span>
          )}

          {!isMobile && (
            <button
              type="button"
              onClick={() => setSinglePageMode((s) => !s)}
              title={singlePageMode ? "Two-page book spread" : "Single page large view"}
              className="inline-flex items-center gap-1.5 rounded border border-[#4A433B] bg-[#211E1B] px-2.5 py-1.5 text-xs font-medium hover:border-[#D95B43] cursor-pointer"
            >
              {singlePageMode ? (
                <>
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>2-पन्ना</span>
                </>
              ) : (
                <>
                  <FileText className="h-3.5 w-3.5" />
                  <span>1-पन्ना</span>
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.8, Number((z - 0.1).toFixed(2))))}
            aria-label="Zoom out"
            className="rounded border border-[#4A433B] bg-[#211E1B] p-1.5 hover:border-[#D95B43] cursor-pointer"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <span className="hidden sm:inline w-10 text-center tabular-nums">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.4, Number((z + 0.1).toFixed(2))))}
            aria-label="Zoom in"
            className="rounded border border-[#4A433B] bg-[#211E1B] p-1.5 hover:border-[#D95B43] cursor-pointer"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label="Toggle fullscreen"
            className="rounded border border-[#4A433B] bg-[#211E1B] p-1.5 hover:border-[#D95B43] cursor-pointer"
          >
            {isFullscreen ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* TOC Slide-Over Drawer */}
      {tocOpen && (
        <div className="absolute top-[53px] bottom-[56px] left-0 z-30 w-80 max-w-[85vw] bg-[#161412]/95 border-r border-[#332E29] backdrop-blur-md flex flex-col">
          <div className="flex items-center justify-between px-4 py-3 border-b border-[#332E29]">
            <span className="font-display font-bold text-base">विषय-सूची (TOC)</span>
            <button
              type="button"
              onClick={() => setTocOpen(false)}
              className="p-1 text-[#B8B0A4] hover:text-[#EFECE6] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="flex-1 overflow-y-auto divide-y divide-[#332E29]">
            {toc.length === 0 ? (
              <p className="p-4 text-xs text-[#877F74]">विषय-सूची उपलब्ध नइखे।</p>
            ) : (
              toc.map((item, idx) => {
                const locked = !hasAccess && isPaid && item.page > numLoadedPages;
                return (
                  <button
                    key={`${item.title}-${idx}`}
                    type="button"
                    onClick={() => goToPage(item.page)}
                    className="w-full text-left px-4 py-3 hover:bg-[#211E1B] transition-colors flex items-start justify-between gap-3 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-sm text-[#EFECE6] font-medium leading-snug">
                        {item.title}
                      </p>
                      {item.author && (
                        <p className="text-xs text-[#877F74] mt-0.5">{item.author}</p>
                      )}
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs shrink-0 tabular-nums mt-0.5">
                      {locked && <Lock className="h-3 w-3 text-[#D9A738]" />}
                      <span className={locked ? "text-[#D9A738]" : "text-[#D95B43]"}>
                        पृ. {item.page}
                      </span>
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Flipbook Stage */}
      <div
        ref={stageRef}
        style={{ minHeight: `${isMobile ? 540 : pageHeight + 72}px` }}
        className={`relative flex-1 flex items-center justify-center p-4 md:py-9 md:px-16 ${
          zoom > 1 ? "overflow-auto" : "overflow-hidden"
        }`}
      >
        {loading ? (
          <div className="flex flex-col items-center gap-3 text-[#B8B0A4]">
            <Loader2 className="h-8 w-8 animate-spin text-[#D95B43]" />
            <p className="font-display text-lg">आखर ई-पत्रिका खुल रहल बा…</p>
            <p className="text-xs text-[#877F74]">पन्ना तैयार हो रहल बा</p>
          </div>
        ) : loadError ? (
          <div className="text-center space-y-3 max-w-md">
            <p className="font-display text-xl text-[#D95B43]">{loadError}</p>
            <button
              type="button"
              onClick={() => setPdfVersion((v) => v + 1)}
              className="rounded-md bg-[#D95B43] px-4 py-2 text-sm font-medium text-[#FFFDF9] cursor-pointer"
            >
              फेर कोशिश करीं
            </button>
          </div>
        ) : bookPages.length > 0 ? (
          <div
            className="flex items-center justify-center transition-transform duration-200 origin-center"
            style={{
              width: `${isSingleView ? pageWidth : pageWidth * 2}px`,
              height: `${pageHeight}px`,
              transform: `scale(${zoom})`,
            }}
          >
            {/* @ts-expect-error react-pageflip types omit some optional props */}
            <HTMLFlipBook
              key={`${pdfVersion}-${isSingleView ? "s" : "d"}-${pageWidth}x${pageHeight}-${bookPages.length}`}
              ref={flipBookRef}
              width={pageWidth}
              height={pageHeight}
              size="fixed"
              minWidth={pageWidth}
              maxWidth={pageWidth}
              minHeight={pageHeight}
              maxHeight={pageHeight}
              showCover={true}
              usePortrait={isSingleView}
              drawShadow={true}
              maxShadowOpacity={0.55}
              flippingTime={650}
              mobileScrollSupport={true}
              onFlip={(e: { data: number }) => setCurrentPage(e.data)}
              className="shadow-2xl"
            >
              {bookPages}
            </HTMLFlipBook>
          </div>
        ) : null}

        {!loading && !loadError && (
          <>
            <button
              type="button"
              onClick={() => flipBookRef.current?.pageFlip()?.flipPrev()}
              aria-label="पिछला पन्ना"
              className="hidden md:flex absolute left-3 top-1/2 -translate-y-1/2 h-11 w-11 items-center justify-center rounded-full bg-[#161412]/80 border border-[#4A433B] text-[#EFECE6] hover:border-[#D95B43] hover:text-[#D95B43] cursor-pointer"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => flipBookRef.current?.pageFlip()?.flipNext()}
              aria-label="अगला पन्ना"
              className="hidden md:flex absolute right-3 top-1/2 -translate-y-1/2 h-11 w-11 items-center justify-center rounded-full bg-[#161412]/80 border border-[#4A433B] text-[#EFECE6] hover:border-[#D95B43] hover:text-[#D95B43] cursor-pointer"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}
      </div>

      {/* Bottom Scrubber Bar */}
      <div className="px-4 py-3 bg-[#161412] border-t border-[#332E29] flex items-center gap-4">
        <button
          type="button"
          onClick={() => flipBookRef.current?.pageFlip()?.flipPrev()}
          className="inline-flex items-center gap-1 rounded border border-[#4A433B] px-2.5 py-1 text-xs hover:border-[#D95B43] cursor-pointer"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">पिछला</span>
        </button>

        <div className="flex-1 flex items-center gap-3">
          <input
            type="range"
            min={0}
            max={Math.max(0, totalBookLeaves - 1)}
            value={Math.min(currentPage, Math.max(0, totalBookLeaves - 1))}
            onChange={(e) => flipBookRef.current?.pageFlip()?.flip(Number(e.target.value))}
            aria-label="पन्ना चुनें"
            className="w-full accent-[#D95B43] cursor-pointer"
          />
          <span className="text-xs text-[#B8B0A4] tabular-nums shrink-0">
            पृ. {Math.min(currentPage + 1, totalPages)} / {totalPages}
          </span>
        </div>

        <button
          type="button"
          onClick={() => flipBookRef.current?.pageFlip()?.flipNext()}
          className="inline-flex items-center gap-1 rounded border border-[#4A433B] px-2.5 py-1 text-xs hover:border-[#D95B43] cursor-pointer"
        >
          <span className="hidden sm:inline">अगला</span>
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
