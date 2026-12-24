"use client";

import { useState } from "react";
import { getSafeImageUrl } from "@/lib/api";

interface ProductImageProps {
  src: string | null | undefined;
  alt: string;
  size?: "md" | "sm";
}

export function ProductImage({ src, alt, size = "md" }: ProductImageProps) {
  const safeSrc = getSafeImageUrl(src);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const showImage = safeSrc !== null && failedSrc !== safeSrc;
  const containerClass =
    size === "sm"
      ? "h-16 w-16 shrink-0 rounded-xl"
      : "h-52 w-full rounded-2xl";

  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br from-purple-100 via-white to-indigo-100 ${containerClass}`}
    >
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={safeSrc}
          alt={alt}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailedSrc(safeSrc)}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
      ) : (
        <div
          className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-purple-400"
          aria-label={alt}
        >
          <svg
            viewBox="0 0 24 24"
            className={size === "sm" ? "h-6 w-6" : "h-12 w-12"}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <rect x="3" y="3" width="18" height="18" rx="3" />
            <circle cx="8.5" cy="8.5" r="1.5" />
            <path d="m21 15-5-5L5 21" />
          </svg>
          {size === "md" && (
            <span className="text-[11px] font-medium text-purple-500">
              SmartCart AI
            </span>
          )}
        </div>
      )}
    </div>
  );
}
