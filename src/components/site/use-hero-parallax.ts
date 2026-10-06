"use client";

import { useEffect, useRef } from "react";

/**
 * useHeroParallax — vie très légère de la photographie de hero.
 *
 * Le fond ne « bouge » jamais gratuitement. Le hook n'écrit QUE des
 * variables CSS sur le conteneur du hero, au plus une fois par frame ;
 * c'est le CSS qui décide ce qu'il en fait :
 *
 *   · `--hero-shift`    défilement — le fond retient ~26 px pendant toute
 *                       la traversée du hero (profondeur) ;
 *   · `--hero-progress` 0 → 1 sur la même traversée — le contenu s'efface
 *                       de quelques pour cent en sortant, jamais plus ;
 *   · `--hero-mx/--hero-my` pointeur — ±14 px au plus, lissés, réservés
 *                       aux écrans à pointeur fin (souris / trackpad).
 *
 * Quatre garde-fous :
 *   · `prefers-reduced-motion: reduce` → aucune parallaxe, aucune
 *     variable écrite ;
 *   · `(hover: hover) and (pointer: fine)` → la parallaxe au pointeur
 *     n'existe PAS sur téléphone et tablette (batterie, et aucun curseur
 *     à suivre) ; le doigt ne déclenche jamais rien ;
 *   · une seule écriture par frame via `requestAnimationFrame`, sur un
 *     conteneur (jamais sur le <img>, dont le cadrage `object-position`
 *     doit rester intact) ;
 *   · le calcul s'arrête dès que le hero quitte la fenêtre.
 *
 * @param max Travel maximal de défilement en pixels (défaut 26).
 */
export function useHeroParallax<T extends HTMLElement>(max = 26) {
  const ref = useRef<T | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const mm = typeof window.matchMedia === "function" ? window.matchMedia : null;
    const reduce = mm ? window.matchMedia("(prefers-reduced-motion: reduce)").matches : false;
    if (reduce) return;

    /* Pointeur fin uniquement : sur mobile, aucun suivi, aucun listener. */
    const finePointer = mm
      ? window.matchMedia("(hover: hover) and (pointer: fine) and (min-width: 1024px)").matches
      : false;
    /** Débattement du pointeur : la moitié de celui du défilement. */
    const POINTER_MAX = 14;

    let frame = 0;
    let visible = true;
    // Cible (position du curseur) et valeur rendue : l'écart est comblé
    // par interpolation — c'est ce qui rend le geste soyeux plutôt que
    // collé au curseur.
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let settling = false;

    const round = (v: number) => Math.round(v * 2) / 2; // demi-pixel : pas de scintillement

    const paintScroll = () => {
      const rect = el.getBoundingClientRect();
      if (rect.bottom < -80 || rect.top > window.innerHeight + 80) return false;
      // Progression 0 → 1 sur la hauteur du hero (bornée).
      const progress = Math.min(1, Math.max(0, -rect.top / Math.max(rect.height, 1)));
      el.style.setProperty("--hero-shift", `${round(progress * max)}px`);
      el.style.setProperty("--hero-progress", progress.toFixed(3));
      return true;
    };

    const apply = () => {
      frame = 0;
      paintScroll();
    };

    const request = () => {
      if (!visible || frame) return;
      frame = window.requestAnimationFrame(apply);
    };

    // --- Boucle du pointeur : elle ne tourne que tant qu'il reste de
    //     l'écart à combler, puis s'éteint d'elle-même. ---
    const settle = () => {
      const dx = targetX - currentX;
      const dy = targetY - currentY;
      if (!visible || (Math.abs(dx) < 0.1 && Math.abs(dy) < 0.1)) {
        settling = false;
        currentX = targetX;
        currentY = targetY;
      } else {
        currentX += dx * 0.08;
        currentY += dy * 0.08;
        window.requestAnimationFrame(settle);
      }
      el.style.setProperty("--hero-mx", `${round(currentX)}px`);
      el.style.setProperty("--hero-my", `${round(currentY)}px`);
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const rect = el.getBoundingClientRect();
      if (rect.height <= 0) return;
      // −1 → 1 depuis le centre du hero.
      const nx = (event.clientX - rect.left) / rect.width - 0.5;
      const ny = (event.clientY - rect.top) / rect.height - 0.5;
      targetX = Math.max(-1, Math.min(1, nx * 2)) * POINTER_MAX;
      targetY = Math.max(-1, Math.min(1, ny * 2)) * (POINTER_MAX * 0.6);
      if (!settling) {
        settling = true;
        window.requestAnimationFrame(settle);
      }
    };

    const onPointerLeave = () => {
      targetX = 0;
      targetY = 0;
      if (!settling) {
        settling = true;
        window.requestAnimationFrame(settle);
      }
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
    if (finePointer) {
      el.addEventListener("pointermove", onPointerMove, { passive: true });
      el.addEventListener("pointerleave", onPointerLeave, { passive: true });
    }
    request();

    return () => {
      window.removeEventListener("scroll", request);
      window.removeEventListener("resize", request);
      el.removeEventListener("pointermove", onPointerMove);
      el.removeEventListener("pointerleave", onPointerLeave);
      observer?.disconnect();
      if (frame) window.cancelAnimationFrame(frame);
      el.style.removeProperty("--hero-shift");
      el.style.removeProperty("--hero-progress");
      el.style.removeProperty("--hero-mx");
      el.style.removeProperty("--hero-my");
    };
  }, [max]);

  return ref;
}
