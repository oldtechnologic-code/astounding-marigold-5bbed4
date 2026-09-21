"use client";

import { useEffect, useRef } from "react";

/**
 * useHeroParallax — vie très légère de la photographie de hero.
 *
 * Le fond ne « bouge » jamais gratuitement : il se décale d'un maximum
 * de ~26 px pendant toute la traversée du hero, et se met à l'échelle une
 * fois pour laisser de la marge au déplacement (aucun bord n'apparaît).
 *
 * Trois garde-fous :
 *   · `prefers-reduced-motion: reduce` → aucune parallaxe ;
 *   · une seule écriture de transform par frame, via `requestAnimationFrame`
 *     et une variable CSS appliquée à un conteneur (jamais au <img>, dont
 *     le cadrage `object-position` doit rester intact) ;
 *   · le calcul s'arrête dès que le hero quitte la fenêtre.
 *
 * @param max Travel maximal en pixels (défaut 26).
 */
export function useHeroParallax<T extends HTMLElement>(max = 26) {
  const ref = useRef<T | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const reduce =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;

    let frame = 0;
    let visible = true;

    const apply = () => {
      frame = 0;
      const rect = el.getBoundingClientRect();
      if (rect.bottom < -80 || rect.top > window.innerHeight + 80) return;
      // Progression 0 → 1 sur la hauteur du hero (bornée).
      const progress = Math.min(1, Math.max(0, -rect.top / Math.max(rect.height, 1)));
      // Arrondi au demi-pixel : évite le scintillement de sous-pixel.
      const shift = Math.round(progress * max * 2) / 2;
      el.style.setProperty("--hero-shift", `${shift}px`);
    };

    const request = () => {
      if (!visible || frame) return;
      frame = window.requestAnimationFrame(apply);
    };

    // On ne calcule que lorsque le hero est à l'écran.
    const observer =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            ([entry]) => {
              visible = entry.isIntersecting;
              if (visible) request();
            },
            { rootMargin: "120px 0px 120px 0px" },
          )
        : null;
    observer?.observe(el);

    window.addEventListener("scroll", request, { passive: true });
    window.addEventListener("resize", request, { passive: true });
    request();

    return () => {
      window.removeEventListener("scroll", request);
      window.removeEventListener("resize", request);
      observer?.disconnect();
      if (frame) window.cancelAnimationFrame(frame);
      el.style.removeProperty("--hero-shift");
    };
  }, [max]);

  return ref;
}
