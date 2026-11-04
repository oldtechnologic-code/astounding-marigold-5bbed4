/**
 * CHORÉGRAPHIE DU HERO CINÉMATIQUE — GSAP + ScrollTrigger.
 *
 * Module importé DYNAMIQUEMENT par `hero.tsx` : GSAP ne fait jamais partie
 * du bundle initial, il arrive après l'hydratation. Si le chargement échoue,
 * le hero reste parfaitement lisible (le composant applique son repli).
 *
 * Règles tenues ici :
 * · aucune animation au chargement : le hero est peint complet (LCP) ;
 * · on n'anime QUE `transform` et `opacity` (aucun reflow), et seulement
 *   à partir du défilement ;
 * · aucune animation ne démarre si `prefers-reduced-motion: reduce` ;
 * · tout est rendu réversible via `context.revert()` (navigation client,
 *   changement de préférence, démontage).
 */

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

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
    /* ---------- 1. AUCUNE INTRO ----------
       Le hero est peint complet par le serveur et ne bouge pas avant que
       le visiteur n'agisse. Une intro (clip-path sur la photo, lignes qui
       montent depuis leur masque, barre et bouton en fondu) masquait le
       plus grand élément de la page et repoussait le LCP de plusieurs
       secondes sur un téléphone en 4G. Le mouvement commence au
       défilement : parallaxe de la photo, fondu du texte, bouton
       magnétique. */
    void copy; void foot; void lines; void reveals; void image;
    onIntroComplete?.();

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
