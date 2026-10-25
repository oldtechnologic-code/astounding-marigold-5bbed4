"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { HEADER_BOTTOM_EVENT } from "@/components/site/use-header-bottom";
import { cn } from "@/lib/utils";

const STICKY_GAP_PX = 8;

function readHeaderBottomPx(): number {
  if (typeof document === "undefined") return 72;
  const raw = document.documentElement.style.getPropertyValue("--header-bottom").trim();
  const parsed = Number.parseFloat(raw);
  if (Number.isFinite(parsed) && parsed > 0) return parsed;
  const header = document.querySelector<HTMLElement>(".arc-header");
  if (header) return Math.max(0, Math.round(header.getBoundingClientRect().bottom));
  return 72;
}

/**
 * Barre collante réutilisable (« Nos véhicules » & page de réservation).
 *
 * - `position: sticky` avec `top: calc(var(--header-bottom) + 8px)`
 * - Sentinelle + `IntersectionObserver` pour exposer `data-stuck="true"`
 * - Mesure sa hauteur dans `--sticky-pill-h` sur `:root` afin que
 *   `scroll-margin-top` des ancres vaille exactement `header + barre + 16px`.
 */
export function StickyPill({
  children,
  className,
  as: Tag = "div",
  ariaLabel,
}: {
  children: ReactNode;
  className?: string;
  as?: "div" | "nav" | "section";
  ariaLabel?: string;
}) {
  const sentinelRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const [stuck, setStuck] = useState(false);
  const [headerBottom, setHeaderBottom] = useState<number>(readHeaderBottomPx);

  useEffect(() => {
    setHeaderBottom(readHeaderBottomPx());
    const onHeaderBottom = (event: Event) => {
      const detail = (event as CustomEvent<number>).detail;
      if (typeof detail === "number" && Number.isFinite(detail)) {
        setHeaderBottom(detail);
      } else {
        setHeaderBottom(readHeaderBottomPx());
      }
    };
    window.addEventListener(HEADER_BOTTOM_EVENT, onHeaderBottom);
    return () => window.removeEventListener(HEADER_BOTTOM_EVENT, onHeaderBottom);
  }, []);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || typeof IntersectionObserver === "undefined") return;

    const topThreshold = Math.max(0, Math.round(headerBottom + STICKY_GAP_PX));
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        const isPastTop = !entry.isIntersecting && entry.boundingClientRect.top <= topThreshold + 1;
        setStuck((prev) => (prev === isPastTop ? prev : isPastTop));
      },
      {
        rootMargin: `-${topThreshold}px 0px 0px 0px`,
        threshold: 0,
      },
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [headerBottom]);

  useEffect(() => {
    const bar = barRef.current;
    if (!bar || typeof document === "undefined") return;
    const root = document.documentElement;
    let lastHeight = -1;

    const writeHeight = () => {
      const el = barRef.current;
      if (!el) return;
      const next = Math.max(0, Math.round(el.getBoundingClientRect().height));
      if (next === lastHeight) return;
      lastHeight = next;
      root.style.setProperty("--sticky-pill-h", `${next}px`);
    };

    writeHeight();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(writeHeight) : null;
    ro?.observe(bar);

    return () => {
      ro?.disconnect();
      root.style.setProperty("--sticky-pill-h", "0px");
    };
  }, []);

  return (
    <>
      <div ref={sentinelRef} aria-hidden="true" className="arc-sticky-pill__sentinel" />
      <Tag
        ref={barRef as never}
        aria-label={ariaLabel}
        data-stuck={stuck ? "true" : undefined}
        className={cn("arc-sticky-pill", className)}
      >
        {children}
      </Tag>
    </>
  );
}
