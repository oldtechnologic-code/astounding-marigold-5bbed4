"use client";

import { useEffect, useLayoutEffect, useRef } from "react";

type Point = { x: number; y: number };

/**
 * A small presentation-only FLIP for surviving cards when the existing
 * filter/sort/view state rearranges them. New cards use Reveal; removed cards
 * are never kept alive or made clickable. No data, focus or URL is changed.
 */
export function useFleetGridMotion(items: readonly unknown[], view: string) {
  const gridRef = useRef<HTMLDivElement | null>(null);
  const previous = useRef(new Map<Element, Point>());
  const running = useRef<Animation[]>([]);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const stop = () => {
      if (preference.matches) {
        running.current.forEach((animation) => animation.cancel());
        running.current = [];
      }
    };
    preference.addEventListener("change", stop);
    return () => {
      preference.removeEventListener("change", stop);
      running.current.forEach((animation) => animation.cancel());
      running.current = [];
    };
  }, []);

  useLayoutEffect(() => {
    running.current.forEach((animation) => animation.cancel());
    running.current = [];
    const grid = gridRef.current;
    if (!grid) {
      previous.current.clear();
      return;
    }

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const gridRect = grid.getBoundingClientRect();
    const next = new Map<Element, Point>();
    const duration = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--arc-motion-interface")) || 0.42;

    for (const node of Array.from(grid.children)) {
      if (!(node instanceof HTMLElement)) continue;
      const rect = node.getBoundingClientRect();
      const position = { x: rect.left - gridRect.left, y: rect.top - gridRect.top };
      next.set(node, position);
      const before = previous.current.get(node);
      if (!before || reduced || rect.bottom < 0 || rect.top > window.innerHeight || node.contains(document.activeElement) || typeof node.animate !== "function") continue;
      const clamp = (distance: number) => Math.max(-160, Math.min(160, distance));
      const dx = clamp(before.x - position.x);
      const dy = clamp(before.y - position.y);
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) continue;
      try {
        running.current.push(node.animate(
          [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "translate(0, 0)" }],
          { duration: duration * 1000, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
        ));
      } catch {
        // Unsupported animation APIs must not interrupt filtering or sorting.
      }
    }
    previous.current = next;
  }, [items, view]);

  return gridRef;
}
