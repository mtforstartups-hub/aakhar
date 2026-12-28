"use client";

import { useState } from "react";
import { Maximize2, X } from "lucide-react";

interface ImageLightboxProps {
  src: string;
  alt: string;
  caption?: string;
  className?: string;
  aspectClass?: string;
}

export function ImageLightbox({
  src,
  alt,
  caption,
  className = "",
  aspectClass = "aspect-[4/5]",
}: ImageLightboxProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`group relative block w-full overflow-hidden rounded border border-border-subtle bg-surface cursor-zoom-in ${aspectClass} ${className}`}
        aria-label={`${alt} के बड़ा रूप में देखीं`}
      >
        <img
          src={src}
          alt={alt}
          className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-[1.02]"
        />
        <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 rounded-full bg-ink/80 text-paper px-2.5 py-1 text-xs font-medium opacity-0 group-hover:opacity-100 transition-opacity">
          <Maximize2 className="h-3 w-3" />
          बड़ा देखीं
        </span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/85 p-4 backdrop-blur-sm"
          onClick={() => setOpen(false)}
        >
          <div
            className="relative max-w-4xl max-h-[92vh] flex flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="बंद करीं"
              className="absolute -top-3 -right-3 rounded-full bg-pure border border-border-strong p-2 text-ink hover:text-gerua shadow-lg cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
            <img
              src={src}
              alt={alt}
              className="max-h-[82vh] w-auto rounded border border-border-strong object-contain bg-paper"
            />
            {caption && (
              <p className="mt-3 text-sm text-paper/90 text-center max-w-2xl">{caption}</p>
            )}
          </div>
        </div>
      )}
    </>
  );
}
