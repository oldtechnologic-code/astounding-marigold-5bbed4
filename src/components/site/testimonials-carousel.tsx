"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Quote, Star } from "lucide-react";
import { cn } from "@/lib/utils";

export type Testimonial = { name: string; role: string; quote: string };

const AUTO_ADVANCE_MS = 7000;
/** Après une action manuelle, on laisse le visiteur tranquille un moment. */
const RESUME_AFTER_MS = 12000;

function initials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
}

/**
 * CARROUSEL DE TÉMOIGNAGES — un seul avis à la fois, mis en scène.
 *
 * · rail à aimantation : le geste natif (swipe) reste la commande
 *   principale sur mobile, les flèches ne font que l'assister ;
 * · avance automatique toutes les 7 s, suspendue au survol, au focus,
 *   pendant une interaction, dans un onglet masqué, et définitivement
 *   lorsque `prefers-reduced-motion` est demandé ;
 * · l'index n'est jamais deviné : il est mesuré sur les positions
 *   réelles du rail (IntersectionObserver), donc il reste juste en RTL ;
 * · les commandes sont de vraies `<button>` avec libellés accessibles.
 */
export function TestimonialsCarousel({ items }: { items: Testimonial[] }) {
  const railRef = useRef<HTMLDivElement | null>(null);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [manualUntil, setManualUntil] = useState(0);
  const reduceMotion = useRef(false);

  const slides = useMemo(() => items.slice(0, 6), [items]);
  const [inView, setInView] = useState(false);

  // Scroll horizontal STRICTEMENT confiné au conteneur `rail` —
  // N'utilise JAMAIS `scrollIntoView` qui ferait défiler la page entière
  // verticalement vers la section témoignages lors du chargement.
  const scrollToSlide = useCallback(
    (next: number, smooth = true) => {
      const rail = railRef.current;
      if (!rail || slides.length === 0) return;
      const target = ((next % slides.length) + slides.length) % slides.length;
      const child = rail.children[target] as HTMLElement | undefined;
      if (!child) return;

      const rtl = typeof window !== "undefined" && getComputedStyle(rail).direction === "rtl";
      const railRect = rail.getBoundingClientRect();
      const childRect = child.getBoundingClientRect();

      const offset = rtl
        ? childRect.right - railRect.right + (rail.clientWidth - childRect.width) / 2
        : childRect.left - railRect.left - (rail.clientWidth - childRect.width) / 2;

      rail.scrollBy({
        left: offset,
        behavior: smooth && !reduceMotion.current ? "smooth" : "auto",
      });
      setIndex(target);
    },
    [slides.length],
  );

  // Détection de visibilité : l'avance automatique ne tourne QUE si la
  // section de témoignages est effectivement affichée dans l'écran de l'utilisateur.
  useEffect(() => {
    const rail = railRef.current;
    if (!rail || typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          setInView(entry.isIntersecting);
        }
      },
      { threshold: 0.15 },
    );
    observer.observe(rail);
    return () => observer.disconnect();
  }, []);

  // Suivi réel de la position : c'est le rail (geste, clavier, flèches)
  // qui fait foi, jamais un compteur parallèle.
  useEffect(() => {
    const rail = railRef.current;
    if (!rail || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio > 0.6) {
            const i = Array.from(rail.children).indexOf(entry.target);
            if (i >= 0) setIndex(i);
          }
        }
      },
      { root: rail, threshold: [0.6] },
    );
    for (const child of Array.from(rail.children)) observer.observe(child);
    return () => observer.disconnect();
  }, [slides.length]);

  useEffect(() => {
    reduceMotion.current =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion.current) return;

    const timer = window.setInterval(() => {
      if (document.visibilityState === "hidden") return;
      if (!inView) return;
      if (paused) return;
      if (Date.now() < manualUntil) return;

      scrollToSlide(index + 1);
    }, AUTO_ADVANCE_MS);
    return () => window.clearInterval(timer);
  }, [index, paused, manualUntil, inView, scrollToSlide]);

  const holdOff = useCallback(() => setManualUntil(Date.now() + RESUME_AFTER_MS), []);

  if (slides.length === 0) return null;

  const control =
    "flex h-10 w-10 items-center justify-center rounded-full border border-border bg-surface text-foreground-soft transition-all duration-300 hover:-translate-y-px hover:border-gold/50 hover:text-foreground hover:shadow-[0_10px_22px_-14px_rgba(22,21,26,0.5)] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-red/25 disabled:opacity-40 disabled:hover:translate-y-0";

  return (
    <div
      className="relative mt-5 sm:mt-6"
      role="group"
      aria-roledescription="carrousel"
      aria-label="Témoignages clients"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      onPointerDown={() => {
        setPaused(true);
        holdOff();
      }}
    >
      <div
        ref={railRef}
        className="snap-rail hide-scrollbar -mx-4 gap-4 px-4 pb-2 sm:-mx-6 sm:px-6 lg:mx-0 lg:gap-5 lg:px-0"
      >
        {slides.map((tm, i) => (
          <figure
            key={`${tm.name}-${i}`}
            className="group relative w-[86%] max-w-[26rem] shrink-0 overflow-hidden rounded-2xl border border-border bg-surface p-5 shadow-[var(--shadow-card)] transition-all duration-500 hover:-translate-y-0.5 hover:border-gold/40 hover:shadow-[var(--shadow-card-hover)] sm:w-[64%] sm:p-6 lg:w-[58%] lg:max-w-[40rem]"
            aria-label={`${i + 1} sur ${slides.length}`}
          >
            {/* Citation fantôme : la ponctuation éditoriale du bloc. */}
            <Quote
              className="pointer-events-none absolute -top-1 end-4 h-14 w-14 rotate-180 text-gold/20"
              strokeWidth={1.2}
              aria-hidden="true"
            />

            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-ink font-display text-[12.5px] font-bold tracking-[0.02em] text-ivory ring-1 ring-gold/35">
                {initials(tm.name)}
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-0.5" aria-hidden="true">
                  {Array.from({ length: 5 }).map((_, s) => (
                    <Star key={s} className="h-3.5 w-3.5 fill-gold text-gold" />
                  ))}
                </div>
                <figcaption className="mt-1 truncate text-[11px] font-semibold uppercase tracking-[0.12em] text-foreground-faint">
                  {tm.role}
                </figcaption>
              </div>
            </div>

            <blockquote className="relative mt-4 font-display text-[15px] font-medium leading-7 text-foreground-soft sm:text-[16.5px] sm:leading-8">
              « {tm.quote} »
            </blockquote>

            <div className="relative mt-4 flex items-center justify-between gap-4 border-t border-border pt-3.5">
              <span className="rule-gold absolute inset-x-0 -top-px h-px opacity-0 transition-opacity duration-500 group-hover:opacity-100" aria-hidden="true" />
              <p className="truncate text-[13.5px] font-semibold text-foreground">{tm.name}</p>
              <span className="flex h-[2px] w-12 shrink-0 overflow-hidden rounded-full" aria-hidden="true">
                <span className="h-full flex-1 bg-red-true" />
                <span className="h-full w-[30%] bg-gold/80" />
              </span>
            </div>
          </figure>
        ))}
      </div>

      {/* Commandes — sous le rail, alignées sur la gouttière de la page. */}
      <div className="mt-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-1.5" role="group" aria-label="Choisir un témoignage">
          {slides.map((tm, i) => (
            <button
              key={`dot-${tm.name}-${i}`}
              type="button"
              aria-current={i === index}
              aria-label={`Témoignage ${i + 1} sur ${slides.length}`}
              onClick={() => {
                holdOff();
                scrollToSlide(i);
              }}
              className={cn(
                "h-1.5 rounded-full transition-all duration-300 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-red/25",
                i === index ? "w-7 bg-red" : "w-1.5 bg-border-strong hover:bg-gold/60",
              )}
            />
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            className={control}
            onClick={() => {
              holdOff();
              scrollToSlide(index - 1);
            }}
            aria-label="Témoignage précédent"
          >
            <ChevronLeft className="rtl-flip h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
          </button>
          <button
            type="button"
            className={control}
            onClick={() => {
              holdOff();
              scrollToSlide(index + 1);
            }}
            aria-label="Témoignage suivant"
          >
            <ChevronRight className="rtl-flip h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
