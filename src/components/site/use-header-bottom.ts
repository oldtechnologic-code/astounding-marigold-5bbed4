"use client";

import { useEffect, type RefObject } from "react";

export const HEADER_BOTTOM_EVENT = "arc:header-bottom";

/**
 * Mesure le bord inférieur réel du `<header>` via `ResizeObserver` et expose
 * `--header-bottom` sur `:root` (sans `px` codé en dur ni `transform` lié au scroll).
 */
export function useHeaderBottom(headerRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const header = headerRef.current;
    if (!header || typeof document === "undefined") return;

    const root = document.documentElement;
    let lastBottom = -1;
    let frame = 0;

    const commit = () => {
      frame = 0;
      const el = headerRef.current;
      if (!el) return;
      const next = Math.max(0, Math.round(el.getBoundingClientRect().bottom));
      if (next === lastBottom) return;
      lastBottom = next;
      root.style.setProperty("--header-bottom", `${next}px`);
      window.dispatchEvent(new CustomEvent<number>(HEADER_BOTTOM_EVENT, { detail: next }));
    };

    const schedule = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(commit);
    };

    commit();

    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(schedule) : null;
    ro?.observe(header);
    window.addEventListener("resize", schedule, { passive: true });
    window.visualViewport?.addEventListener("resize", schedule, { passive: true });

    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      ro?.disconnect();
      window.removeEventListener("resize", schedule);
      window.visualViewport?.removeEventListener("resize", schedule);
    };
  }, [headerRef]);
}
