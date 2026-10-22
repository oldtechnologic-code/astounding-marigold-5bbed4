"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BadgeCheck, ChevronLeft, ChevronRight, Quote, Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { useI18n } from "@/components/site/i18n-provider";
import { fill } from "@/lib/messages";

export type Testimonial = {
  name: string;
  role?: string;
  quote: string;
  vehicle?: string;
  rating: number;
  avatarUrl?: string;
};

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

/** Les photos sont facultatives ; une image indisponible revient aux initiales. */
function TestimonialAvatar({ name, avatarUrl }: Pick<Testimonial, "name" | "avatarUrl">) {
  const [failedUrl, setFailedUrl] = useState<string>();
  return (
    <span className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border border-gold bg-ink font-sans text-sm font-medium text-ivory" aria-hidden="true">
      {initials(name)}
      {avatarUrl && failedUrl !== avatarUrl && (
        <img
          src={avatarUrl}
          alt=""
          width={48}
          height={48}
          loading="lazy"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover"
          onError={() => setFailedUrl(avatarUrl)}
        />
      )}
    </span>
  );
}

/** Icône Google locale : aucun script ni traceur Elfsight n'est chargé. */
function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
      <path fill="#4285F4" d="M21.6 12.23c0-.71-.06-1.39-.18-2.05H12v3.88h5.38a4.6 4.6 0 0 1-1.99 3.02v2.51h3.23c1.89-1.74 2.98-4.3 2.98-7.36Z" />
      <path fill="#34A853" d="M12 22c2.7 0 4.96-.9 6.62-2.41l-3.23-2.51c-.9.6-2.04.96-3.39.96-2.6 0-4.81-1.76-5.6-4.12H3.06v2.59A10 10 0 0 0 12 22Z" />
      <path fill="#FBBC05" d="M6.4 13.92a6 6 0 0 1 0-3.84V7.49H3.06a10 10 0 0 0 0 9.02l3.34-2.59Z" />
      <path fill="#EA4335" d="M12 5.96c1.47 0 2.79.51 3.82 1.51l2.87-2.87A9.6 9.6 0 0 0 12 2a10 10 0 0 0-8.94 5.49l3.34 2.59C7.19 7.72 9.4 5.96 12 5.96Z" />
    </svg>
  );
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
  const { t } = useI18n();
  const ui = t.testimonialsUi;
  const railRef = useRef<HTMLDivElement | null>(null);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [manualUntil, setManualUntil] = useState(0);
  const reduceMotion = useRef(false);

  const slides = items;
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
    "flex h-10 w-10 items-center justify-center rounded-full border border-border bg-surface text-foreground-soft transition-all duration-300 hover:-translate-y-px hover:border-gold/50 hover:text-foreground hover:shadow-[0_10px_22px_-14px_rgba(22,21,26,0.5)] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ink/25 disabled:opacity-40 disabled:hover:translate-y-0";

  return (
    <div
      className="section-gap relative"
      role="group"
      aria-roledescription={t.a11y.carousel}
      aria-label={ui.region}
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
        className="snap-rail hide-scrollbar mx-0 gap-4 pb-2 lg:gap-5"
      >
        {slides.map((tm, i) => (
          <figure
            key={`${tm.name}-${i}`}
            className="group relative flex w-[86%] flex-col max-w-[26rem] shrink-0 overflow-hidden rounded-2xl border border-border bg-surface p-5 shadow-[var(--shadow-card)] transition-all duration-500 hover:-translate-y-0.5 hover:border-gold/40 hover:shadow-[var(--shadow-card-hover)] sm:w-[64%] sm:p-6 lg:w-[58%] lg:max-w-[40rem]"
            aria-label={fill(t.a11y.slideN, { n: i + 1, total: slides.length })}
          >
            {/* Citation fantôme : la ponctuation éditoriale du bloc. */}
            <Quote
              className="pointer-events-none absolute top-5 end-4 h-10 w-10 rotate-180 text-gold opacity-15"
              strokeWidth={1.2}
              aria-hidden="true"
            />

            <figcaption className="relative flex items-start gap-3 pe-10">
              <TestimonialAvatar name={tm.name} avatarUrl={tm.avatarUrl} />
              <div className="min-w-0">
                <p className="break-words text-sm font-medium leading-5 text-foreground">{tm.name}</p>
                <div className="mt-1.5 flex items-center gap-0.5" role="img" aria-label={fill(ui.starsN, { n: tm.rating })}>
                  {Array.from({ length: 5 }).map((_, s) => (
                    <Star
                      key={s}
                      className={cn("h-3.5 w-3.5", s < tm.rating ? "fill-gold text-gold" : "text-gold/30")}
                      aria-hidden="true"
                    />
                  ))}
                </div>
                {tm.role || tm.vehicle ? (
                  <p className="mt-1.5 break-words text-xs leading-5 text-foreground-faint">
                    {[tm.role, tm.vehicle].filter(Boolean).join(" · ")}
                  </p>
                ) : null}
              </div>
            </figcaption>

            <blockquote className="relative mt-5 flex-1 pb-5 font-sans text-[15px] font-medium leading-7 text-foreground-soft sm:text-[16.5px] sm:leading-8">
              {ui.quoteOpen}{tm.quote}{ui.quoteClose}
            </blockquote>

            {/* Provenance Google confirmée par le propriétaire ; présentation locale, sans widget tiers. */}
            <div className="relative flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
              <span className="rule-gold absolute inset-x-0 -top-px h-px opacity-0 transition-opacity duration-500 group-hover:opacity-100" aria-hidden="true" />
              <span className="flex items-center gap-2 text-xs font-medium text-foreground-soft">
                <GoogleIcon />
                {ui.source}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-gold/25 bg-gold-soft px-2 py-1 text-xs font-medium text-gold-deep">
                <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
                {ui.verified}
              </span>
            </div>
          </figure>
        ))}
      </div>

      {/* Commandes — sous le rail, alignées sur la gouttière de la page. */}
      <div className="mt-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-1.5" role="group" aria-label={ui.choose}>
          {slides.map((tm, i) => (
            <button
              key={`dot-${tm.name}-${i}`}
              type="button"
              aria-current={i === index}
              aria-label={fill(ui.itemN, { n: i + 1, total: slides.length })}
              onClick={() => {
                holdOff();
                scrollToSlide(i);
              }}
              className={cn(
                "h-1.5 rounded-full transition-all duration-300 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ink/25",
                i === index ? "w-7 bg-ink" : "w-1.5 bg-border-strong hover:bg-gold/60",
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
            aria-label={ui.prev}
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
            aria-label={ui.next}
          >
            <ChevronRight className="rtl-flip h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
