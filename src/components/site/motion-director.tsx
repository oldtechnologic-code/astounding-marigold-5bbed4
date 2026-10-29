"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * Loads the optional scroll choreography only on pages that contain its
 * chapters. Nothing is hidden while it loads, or if it fails. A live change
 * to reduced motion tears down the current GSAP context immediately.
 */
export function MotionDirector() {
  const pathname = usePathname();

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let generation = 0;
    let idleId: number | undefined;
    let timerId: number | undefined;
    let dispose: (() => void) | undefined;

    const stop = () => {
      generation += 1;
      if (idleId !== undefined && "cancelIdleCallback" in window) window.cancelIdleCallback(idleId);
      if (timerId !== undefined) window.clearTimeout(timerId);
      idleId = undefined;
      timerId = undefined;
      dispose?.();
      dispose = undefined;
    };

    const start = () => {
      if (
        preference.matches ||
        !document.querySelector(
          ".fleet-section, .airport-home, .vdm-section, .showroom, .arc-advisor, .atouts-section, .frise-section, .ch-section",
        )
      ) return;
      const current = ++generation;
      const load = () => {
        idleId = undefined;
        timerId = undefined;
        import("./motion-sequences")
          .then(({ createMotionSequences }) => {
            if (current !== generation || preference.matches) return;
            dispose = createMotionSequences();
          })
          .catch((error: unknown) => {
            // This is decoration, not a prerequisite for reading or booking.
            // Keep failures diagnosable in development without blocking content.
            if (process.env.NODE_ENV !== "production") console.warn("Motion choreography unavailable", error);
          });
      };
      const requestIdle = window.requestIdleCallback as typeof window.requestIdleCallback | undefined;
      if (requestIdle) {
        idleId = requestIdle(load, { timeout: 900 });
      } else {
        timerId = window.setTimeout(load, 150);
      }
    };

    const onPreferenceChange = () => {
      stop();
      start();
    };
    start();
    preference.addEventListener("change", onPreferenceChange);
    return () => {
      preference.removeEventListener("change", onPreferenceChange);
      stop();
    };
  }, [pathname]);

  return null;
}
