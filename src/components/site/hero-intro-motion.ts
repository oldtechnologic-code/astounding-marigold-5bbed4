/**
 * CHORÉGRAPHIE DU HERO CINÉMATIQUE — GSAP + ScrollTrigger.
 *
 * Module importé DYNAMIQUEMENT par `hero.tsx` : GSAP ne fait jamais partie
 * du bundle initial, il arrive après l'hydratation. Si le chargement échoue,
 * le hero reste parfaitement lisible (le composant applique son repli).
 *
 * Règles tenues ici :
 * · on n'anime QUE `transform`, `opacity` et `clip-path` (aucun reflow) ;
 * · aucune animation ne démarre si `prefers-reduced-motion: reduce` ;
 * · tout est rendu réversible via `context.revert()` (navigation client,
 *   changement de préférence, démontage).
 */

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const INTRO = {
  clip: 1.05,
  zoom: 1.75,
  eyebrow: 0.34,
  lines: 0.42,
  lineStagger: 0.08,
  sub: 0.78,
  bar: 0.9,
  cta: 1.0,
  cue: 1.1,
} as const;

export interface HeroMotionOptions {
  /** Appelé une fois l'intro terminée (le composant lève alors son état armé). */
  onIntroComplete?: () => void;
}

/** Retourne une fonction de nettoyage ; ne lève jamais. */
export function createHeroMotion(
  root: HTMLElement,
  { onIntroComplete }: HeroMotionOptions = {},
): () => void {
  const media = root.querySelector<HTMLElement>(".arc-hero__media");
  const image = root.querySelector<HTMLElement>(".arc-hero__img");
  const copy = root.querySelector<HTMLElement>(".arc-hero__copy");
  const foot = root.querySelector<HTMLElement>(".arc-hero__foot");
  const lines = Array.from(root.querySelectorAll<HTMLElement>("[data-arc-line]"));
  const reveals = Array.from(root.querySelectorAll<HTMLElement>("[data-arc-reveal]"));

  const ctx = gsap.context(() => {
    /* ---------- 1. Intro (~1,6 s) ---------- */
    const intro = gsap.timeline({
      defaults: { ease: "power3.out" },
      onComplete: () => onIntroComplete?.(),
    });

    if (media) {
      /* Révélation de l'image par clip-path, sans jamais la redimensionner. */
      intro.fromTo(
        media,
        { clipPath: "inset(0% 0% 100% 0%)" },
        { clipPath: "inset(0% 0% 0% 0%)", duration: INTRO.clip, ease: "power4.inOut" },
        0,
      );
    }

    if (image) {
      /* Zoom lent 1,12 → 1 : la photo se pose au lieu d'apparaître. */
      intro.fromTo(
        image,
        { scale: 1.12 },
        { scale: 1, duration: INTRO.zoom, ease: "power2.out" },
        0,
      );
    }

    const eyebrow = root.querySelector<HTMLElement>(".arc-hero__eyebrow");
    if (eyebrow) {
      intro.from(
        eyebrow,
        { yPercent: 34, opacity: 0, duration: 0.62 },
        INTRO.eyebrow,
      );
    }

    if (lines.length > 0) {
      /* Ligne par ligne : chaque phrase monte depuis son masque. */
      intro.from(
        lines,
        { yPercent: 112, duration: 0.98, stagger: INTRO.lineStagger },
        INTRO.lines,
      );
    }

    if (copy) {
      const sub = copy.querySelector<HTMLElement>(".arc-hero__sub");
      if (sub) intro.from(sub, { yPercent: 26, opacity: 0, duration: 0.7 }, INTRO.sub);
    }

    if (foot) {
      const bar = foot.querySelector<HTMLElement>(".arc-hero__bar--sheet, .arc-hero__bar--glance");
      const cta = foot.querySelector<HTMLElement>(".arc-hero__cta");
      const cue = foot.querySelector<HTMLElement>(".arc-hero__cue");
      if (bar) intro.from(bar, { y: 18, opacity: 0, duration: 0.7 }, INTRO.bar);
      if (cta) intro.from(cta, { y: 16, opacity: 0, duration: 0.7 }, INTRO.cta);
      if (cue) intro.from(cue, { opacity: 0, duration: 0.6 }, INTRO.cue);
    }

    if (reveals.length > 0) {
      /* Le repli CSS ne doit plus pouvoir s'appliquer dès que la timeline
         a démarré : GSAP prend la main sur les mêmes propriétés. */
      root.dataset.intro = "playing";
    }

    /* ---------- 2. Parallaxe au défilement ---------- */
    if (media) {
      gsap.fromTo(
        media,
        { yPercent: 0 },
        {
          yPercent: -3.2,
          ease: "none",
          scrollTrigger: {
            trigger: root,
            start: "top top",
            end: "bottom top",
            scrub: 0.55,
            invalidateOnRefresh: true,
          },
        },
      );
    }

    /* ---------- 3. Fondu du texte vers la section suivante ---------- */
    const fadeOut = (target: HTMLElement | null, distance: number, end: string) => {
      if (!target) return;
      gsap.to(target, {
        opacity: 0,
        yPercent: distance,
        ease: "none",
        scrollTrigger: {
          trigger: root,
          start: "top top",
          end,
          scrub: 0.4,
        },
      });
    };

    fadeOut(copy, -7, "58% top");
    fadeOut(foot, -14, "50% top");

    /* ---------- 4. Bouton magnétique (pointeur fin uniquement) ----------
       Un déplacement de 6 px au maximum : le bouton « vient » vers le
       curseur sans jamais quitter sa place. Transform seul, aucune
       incidence sur la mise en page. Jamais sur écran tactile, jamais
       sous `prefers-reduced-motion` (testé par l'appelant). */
    const cta = root.querySelector<HTMLElement>(".arc-hero__cta");
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    if (cta && finePointer.matches) {
      const strength = 6;
      const xTo = gsap.quickTo(cta, "x", { duration: 0.45, ease: "power3.out" });
      const yTo = gsap.quickTo(cta, "y", { duration: 0.45, ease: "power3.out" });

      const onMove = (event: PointerEvent) => {
        const rect = cta.getBoundingClientRect();
        const dx = (event.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
        const dy = (event.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
        xTo(gsap.utils.clamp(-1, 1, dx) * strength);
        yTo(gsap.utils.clamp(-1, 1, dy) * strength * 0.6);
      };
      const onLeave = () => {
        xTo(0);
        yTo(0);
      };

      cta.addEventListener("pointermove", onMove);
      cta.addEventListener("pointerleave", onLeave);
      cta.addEventListener("blur", onLeave);
      return () => {
        cta.removeEventListener("pointermove", onMove);
        cta.removeEventListener("pointerleave", onLeave);
        cta.removeEventListener("blur", onLeave);
        ctx.revert();
        ScrollTrigger.refresh();
      };
    }
  }, root);

  return () => {
    ctx.revert();
    ScrollTrigger.refresh();
  };
}
