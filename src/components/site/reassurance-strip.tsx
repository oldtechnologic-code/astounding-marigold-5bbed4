"use client";

import { useEffect, useRef, useState, type CSSProperties, Fragment } from "react";
import { ArrowUpRight } from "lucide-react";
import { HeroReviews } from "@/components/site/hero-reviews";
import { useI18n } from "@/components/site/i18n-provider";
import { Reveal } from "@/components/site/reveal";
import { fill } from "@/lib/messages";
import {
  REVIEW_BRAND,
  REVIEW_SCALE,
  getUsableReviewEntries,
  hasUsableReviewUrl,
  type ReviewProfile,
  type ReviewSource,
} from "@/lib/reviews";
import "./reassurance-mobile-panel.css";

const COUNT_DURATION_MS = 700;
const STAR_STEP_MS = 60;

function formatCommaRating(target: number, progress: number): string {
  const clamped = Math.max(0, Math.min(1, progress));
  const value = clamped >= 1 ? target : Math.round(target * clamped * 10) / 10;
  return value.toFixed(1).replace(".", ",");
}

/**
 * BANDE D'AVIS CLIENTS (Google & Trustpilot) — placée directement sous la
 * carte de réservation (`QuickBooking`).
 * - Desktop / tablette (>= 640 px) : conserve strictement le rendu existant.
 * - Mobile (< 640 px) : un panneau blanc unique partageant le style exact
 *   de `BookingCard` (`#reservation`).
 * Ne rend rien si `src/lib/reviews.ts` ne porte aucune note exploitable.
 */
export function ReassuranceStrip() {
  const { t } = useI18n();
  const entries = getUsableReviewEntries();
  if (entries.length === 0) return null;

  return (
    <section aria-label={t.hero.reviews.label} className="reassurance-strip">
      {/* Desktop / tablette (>= 640 px) : strictement identique à l'existant. */}
      <div className="reassurance-strip__desktop mx-auto max-w-7xl px-4 py-4 sm:px-6 md:py-5 lg:px-8 xl:px-10 2xl:max-w-[90rem] 2xl:px-12">
        <div className="reassurance-strip__inner">
          <Reveal variant="line">
            <HeroReviews variant="offwhite" />
          </Reveal>
        </div>
      </div>

      {/* Mobile (< 640 px) : panneau blanc unique aligné sur BookingCard. */}
      <ReassuranceMobilePanel entries={entries} />
    </section>
  );
}

function ReassuranceMobilePanel({
  entries,
}: {
  entries: { source: ReviewSource; profile: ReviewProfile }[];
}) {
  const { t } = useI18n();
  const copy = t.hero.reviews;
  const shellRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const hasTriggeredRef = useRef(false);

  const [revealState, setRevealState] = useState<"idle" | "pending" | "visible">("idle");
  const [progress, setProgress] = useState(1);

  /* Synchronise dynamiquement fond, rayon, ombre, filet doré et marges
     latérales depuis `#reservation` (`.reservation-widget` de BookingCard)
     sans jamais recopier de valeurs approchées. */
  useEffect(() => {
    const syncFromBookingCard = () => {
      const shell = shellRef.current;
      const panel = panelRef.current;
      const booking = document.getElementById("reservation");
      if (!shell || !panel || !booking || booking.offsetHeight === 0) return;

      const cs = window.getComputedStyle(booking);
      const csBefore = window.getComputedStyle(booking, "::before");

      if (cs.backgroundColor) {
        panel.style.setProperty("--rp-card-bg", cs.backgroundColor);
      }
      if (cs.borderTopLeftRadius) {
        panel.style.setProperty("--rp-card-radius", cs.borderTopLeftRadius);
      }
      if (cs.boxShadow && cs.boxShadow !== "none") {
        panel.style.setProperty("--rp-card-shadow", cs.boxShadow);
      }
      if (csBefore.backgroundImage && csBefore.backgroundImage !== "none") {
        panel.style.setProperty("--rp-card-border-bg", csBefore.backgroundImage);
      }
      if (cs.maxInlineSize && cs.maxInlineSize !== "none") {
        shell.style.setProperty("--rp-max-w", cs.maxInlineSize);
      }

      const gutterHost = booking.closest(".reservation-section > div");
      if (gutterHost) {
        const gutterCs = window.getComputedStyle(gutterHost);
        if (gutterCs.paddingInlineStart) {
          shell.style.setProperty("--rp-gutter", gutterCs.paddingInlineStart);
        }
      }
    };

    syncFromBookingCard();
    window.addEventListener("resize", syncFromBookingCard, { passive: true });
    return () => window.removeEventListener("resize", syncFromBookingCard);
  }, []);

  /* Entrée dans l'écran (IntersectionObserver, threshold 0.4, une seule fois) :
     montée de 16 px en fondu, compteur 0,0 -> note finale (700 ms, virgule),
     étoiles remplies une à une (60 ms). Si l'animation est interrompue, les
     valeurs finales (4,9 et 4,7) sont immédiatement verrouillées. */
  useEffect(() => {
    if (hasTriggeredRef.current) return;
    const panel = panelRef.current;
    if (!panel || typeof window === "undefined") return;

    const mobileMq = window.matchMedia?.("(max-width: 639px)");
    const reducedMq = window.matchMedia?.("(prefers-reduced-motion: reduce)");

    let rafId = 0;
    let safetyTimer = 0;
    let observer: IntersectionObserver | null = null;
    let counting = false;

    const lockFinalValues = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (safetyTimer) {
        window.clearTimeout(safetyTimer);
        safetyTimer = 0;
      }
      counting = false;
      setProgress(1);
      setRevealState("visible");
    };

    const startEntrance = () => {
      if (hasTriggeredRef.current) return;
      hasTriggeredRef.current = true;
      observer?.disconnect();
      observer = null;

      if (reducedMq?.matches) {
        lockFinalValues();
        return;
      }

      counting = true;
      setRevealState("visible");
      const startTime = performance.now();

      const tick = (now: number) => {
        const ratio = Math.min(1, (now - startTime) / COUNT_DURATION_MS);
        if (ratio >= 1) {
          lockFinalValues();
          return;
        }
        const eased = 1 - Math.pow(1 - ratio, 3);
        setProgress(eased);
        rafId = window.requestAnimationFrame(tick);
      };

      rafId = window.requestAnimationFrame(tick);
      /* Filet de sécurité : garantit les valeurs finales même si rAF est suspendu. */
      safetyTimer = window.setTimeout(lockFinalValues, COUNT_DURATION_MS + 80);
    };

    const attachObserver = () => {
      if (hasTriggeredRef.current || observer) return;
      if (mobileMq && !mobileMq.matches) return;

      if (typeof IntersectionObserver !== "function") {
        hasTriggeredRef.current = true;
        lockFinalValues();
        return;
      }

      setRevealState("pending");
      setProgress(reducedMq?.matches ? 1 : 0);

      observer = new IntersectionObserver(
        (ioEntries) => {
          if (ioEntries.some((entry) => entry.isIntersecting)) {
            startEntrance();
          }
        },
        { threshold: 0.4 },
      );
      observer.observe(panel);
    };

    const onVisibilityChange = () => {
      if (document.hidden && counting) {
        lockFinalValues();
      }
    };

    const onReducedMotionChange = () => {
      if (reducedMq?.matches && (counting || hasTriggeredRef.current)) {
        lockFinalValues();
      }
    };

    attachObserver();
    mobileMq?.addEventListener?.("change", attachObserver);
    reducedMq?.addEventListener?.("change", onReducedMotionChange);
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      observer?.disconnect();
      mobileMq?.removeEventListener?.("change", attachObserver);
      reducedMq?.removeEventListener?.("change", onReducedMotionChange);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      if (counting) {
        lockFinalValues();
      } else {
        if (rafId) window.cancelAnimationFrame(rafId);
        if (safetyTimer) window.clearTimeout(safetyTimer);
      }
    };
  }, []);

  return (
    <div ref={shellRef} className="reassurance-strip__mobile">
      <div className="reassurance-strip__mobile-inner">
        <div
          ref={panelRef}
          className="reassurance-panel"
          data-reveal-state={revealState === "idle" ? undefined : revealState}
        >
          <p className="reassurance-panel__kicker">{copy.recommendedBy}</p>
          <div className="reassurance-panel__grid" data-count={entries.length}>
            {entries.map(({ source, profile }, colIdx) => {
              const brand = REVIEW_BRAND[source];
              const finalText = formatCommaRating(profile.rating, 1);
              const animatedText = formatCommaRating(profile.rating, progress);
              const safeUrl = hasUsableReviewUrl(profile.url) ? profile.url.trim() : null;

              const countText =
                profile.count !== null && profile.count > 0
                  ? fill(copy.count, { count: String(profile.count) })
                  : null;

              const ariaLabel = [
                fill(copy.ariaRating, { source: brand.name, rating: finalText }),
                countText,
                safeUrl ? copy.ariaSee : null,
              ]
                .filter(Boolean)
                .join(", ");

              const inner = (
                <>
                  {safeUrl && (
                    <ArrowUpRight
                      className="reassurance-panel__ext"
                      size={14}
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                  )}
                  <span className="reassurance-panel__head" dir="ltr">
                    <span className="reassurance-panel__logo" aria-hidden="true">
                      {source === "google" ? <GoogleLogo24 /> : <TrustpilotLogo24 />}
                    </span>
                    <span className="reassurance-panel__name" lang="en">
                      {brand.name}
                    </span>
                  </span>
                  <bdi className="reassurance-panel__score-row" dir="ltr" aria-hidden="true">
                    <span className="reassurance-panel__score">{animatedText}</span>
                    <span className="reassurance-panel__scale">/{REVIEW_SCALE}</span>
                  </bdi>
                  <PanelStars source={source} rating={profile.rating} />
                </>
              );

              return (
                <Fragment key={source}>
                  {colIdx > 0 && (
                    <span className="reassurance-panel__divider" aria-hidden="true" />
                  )}
                  {safeUrl ? (
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="reassurance-panel__col reassurance-panel__col--link"
                      aria-label={ariaLabel}
                    >
                      {inner}
                    </a>
                  ) : (
                    <div
                      className="reassurance-panel__col"
                      role="img"
                      aria-label={ariaLabel}
                    >
                      {inner}
                    </div>
                  )}
                </Fragment>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function PanelStars({ source, rating }: { source: ReviewSource; rating: number }) {
  return (
    <span className="reassurance-panel__stars" aria-hidden="true">
      {[0, 1, 2, 3, 4].map((index) => {
        const fillRatio = Math.max(0, Math.min(1, rating - index));
        const style = {
          "--star-target": `${(fillRatio * 100).toFixed(2)}%`,
          "--star-delay": `${index * STAR_STEP_MS}ms`,
        } as CSSProperties;

        if (source === "trustpilot") {
          return (
            <span className="reassurance-panel__tp-box" key={index} style={style}>
              <span className="reassurance-panel__tp-fill" />
              <StarSvg className="reassurance-panel__tp-star" />
            </span>
          );
        }

        return (
          <span className="reassurance-panel__star" key={index} style={style}>
            <StarSvg className="reassurance-panel__star-base" />
            <span className="reassurance-panel__star-fill">
              <StarSvg className="reassurance-panel__star-on" />
            </span>
          </span>
        );
      })}
    </span>
  );
}

function StarSvg({ className }: { className: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M12 2.6l2.95 6.36 6.96.66-5.27 4.6 1.55 6.78L12 17.45 5.81 21l1.55-6.78L2.09 9.62l6.96-.66L12 2.6z" />
    </svg>
  );
}

function GoogleLogo24() {
  const [blue, green, yellow, red] = REVIEW_BRAND.google.colors;
  return (
    <svg
      viewBox="0 0 48 48"
      className="reassurance-panel__mark"
      focusable="false"
      aria-hidden="true"
    >
      <path
        fill={blue}
        d="M45.12 24.5c0-1.56-.14-3.06-.4-4.5H24v8.51h11.84c-.51 2.75-2.06 5.08-4.39 6.64v5.52h7.11c4.16-3.83 6.56-9.47 6.56-16.17z"
      />
      <path
        fill={green}
        d="M24 46c5.94 0 10.92-1.97 14.56-5.33l-7.11-5.52c-1.97 1.32-4.49 2.1-7.45 2.1-5.73 0-10.58-3.87-12.31-9.07H4.34v5.7C7.96 41.07 15.4 46 24 46z"
      />
      <path
        fill={yellow}
        d="M11.69 28.18C11.25 26.86 11 25.45 11 24s.25-2.86.69-4.18v-5.7H4.34C2.85 17.09 2 20.45 2 24s.85 6.91 2.34 9.88l7.35-5.7z"
      />
      <path
        fill={red}
        d="M24 10.75c3.23 0 6.13 1.11 8.41 3.29l6.31-6.31C34.91 4.18 29.93 2 24 2 15.4 2 7.96 6.93 4.34 14.12l7.35-5.7c1.73-5.2 6.58-9.07 12.31-9.07z"
      />
    </svg>
  );
}

function TrustpilotLogo24() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="reassurance-panel__mark reassurance-panel__mark--tp"
      fill="currentColor"
      focusable="false"
      aria-hidden="true"
    >
      <path d="M12 2.6l2.95 6.36 6.96.66-5.27 4.6 1.55 6.78L12 17.45 5.81 21l1.55-6.78L2.09 9.62l6.96-.66L12 2.6z" />
    </svg>
  );
}
