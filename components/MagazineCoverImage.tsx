"use client";

import { useEffect, useState } from "react";

interface MagazineCoverImageProps {
  src: string | null | undefined;
  alt: string;
  issueNumber?: string | null;
  issuePeriod?: string | null;
  className?: string;
  compact?: boolean;
}

export function MagazineCoverImage({
  src,
  alt,
  issueNumber,
  issuePeriod,
  className = "w-full h-full object-cover",
  compact = false,
}: MagazineCoverImageProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return (
      <div className="w-full h-full bg-surface flex flex-col items-center justify-between p-4 text-center select-none">
        <div className="w-full border-b border-border-strong pb-1.5 flex items-center justify-between text-[10px] font-medium text-ink-muted">
          <span className="truncate">{issueNumber || "आखर अंक"}</span>
          <span className="text-haldi">❖</span>
        </div>

        <div className="my-auto py-2 space-y-1">
          <p
            className={`font-display font-extrabold text-gerua leading-[1.15] ${
              compact ? "text-3xl sm:text-4xl" : "text-5xl"
            }`}
          >
            आखर
          </p>
          <p className="text-[11px] font-medium text-ink-secondary">
            भोजपुरी ई-पत्रिका
          </p>
        </div>

        <div className="w-full border-t border-border-strong pt-1.5 text-[10px] font-medium text-ink-muted truncate">
          {issuePeriod || "डिजिटल अभिलेखागार"}
        </div>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
