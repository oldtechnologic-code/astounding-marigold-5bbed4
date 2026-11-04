"use client";

import { memo, useCallback, useEffect, useRef, useState } from "react";
import { useI18n } from "@/components/site/i18n-provider";
import "./hero-scroll-cue.css";

/** Seuil de défilement (px) au-delà duquel l'indicateur s'efface en douceur. */
const SCROLL_HIDE_THRESHOLD_PX = 60;

/**
 * Résout la cible de défilement sous le Hero :
 * 1. Si l'action secondaire active (« Voir la flotte ») pointe vers une ancre
 *    interne (`#...`), réutilise exactement cette même cible.
 * 2. Sinon, vise la première section visible située immédiatement après le Hero
 *    (et après la barre horizontale `.hbb-section` posée à cheval sur le Hero).
 */
function resolveNextSectionTarget(buttonEl: HTMLElement): HTMLElement | null {
  const hero = buttonEl.closest<HTMLElement>(".hero-slider");
  if (!hero) return null;

  const activeSecondaryLink = hero.querySelector<HTMLAnchorElement>(
    '.hero-slide[data-active="true"] .hero-slide__link',
  );
  const rawHref = activeSecondaryLink?.getAttribute("href") ?? "";
  if (rawHref.startsWith("#") && rawHref.length > 1) {
    const anchorTarget = document.getElementById(
      decodeURIComponent(rawHref.slice(1)),
    );
    if (anchorTarget && anchorTarget.offsetHeight > 0) {
      return anchorTarget;
    }
  }

  let cursor: Element | null = hero.nextElementSibling;
  while (cursor) {
    if (
      cursor instanceof HTMLElement &&
      !cursor.classList.contains("hbb-section") &&
      cursor.id !== "reservation" &&
      cursor.offsetHeight > 0
    ) {
      return cursor;
    }
    cursor = cursor.nextElementSibling;
  }

  return null;
}

function getHeaderOffsetPx(): number {
  const header = document.querySelector<HTMLElement>(".arc-header");
  if (header) {
    const rect = header.getBoundingClientRect();
    if (rect.height > 0) return rect.height;
  }
  const raw = getComputedStyle(document.documentElement)
    .getPropertyValue("--header-h")
    .trim();
  const parsed = Number.parseFloat(raw);
  if (!Number.isNaN(parsed) && parsed > 0) {
    return raw.endsWith("rem") ? parsed * 16 : parsed;
  }
  return 72;
}

/**
 * Indicateur de défilement centré en bas du Hero.
 * Mémoïsé et monté hors des slides : aucun re-rendu ni ré-animation lors du
 * passage d'un slide à l'autre.
 */
export const HeroScrollCue = memo(function HeroScrollCue() {
  const { t } = useI18n();
  const [hidden, setHidden] = useState(false);
  const hiddenRef = useRef(false);

  useEffect(() => {
    const sync = () => {
      const nextHidden = window.scrollY > SCROLL_HIDE_THRESHOLD_PX;
      if (nextHidden !== hiddenRef.current) {
        hiddenRef.current = nextHidden;
        setHidden(nextHidden);
      }
    };

    sync();
    window.addEventListener("scroll", sync, { passive: true });
    return () => {
      window.removeEventListener("scroll", sync);
    };
  }, []);

  const handleClick = useCallback(
    (event: React.MouseEvent<HTMLButtonElement>) => {
      const buttonEl = event.currentTarget;
      const hero = buttonEl.closest<HTMLElement>(".hero-slider");
      const target = resolveNextSectionTarget(buttonEl);
      const headerOffset = getHeaderOffsetPx();
      const reduced =
        typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

      const rawTop = target
        ? target.getBoundingClientRect().top + window.scrollY - headerOffset
        : hero
          ? hero.getBoundingClientRect().bottom + window.scrollY - headerOffset
          : window.innerHeight - headerOffset;

      window.scrollTo({
        top: Math.max(0, Math.round(rawTop)),
        behavior: reduced ? "auto" : "smooth",
      });
    },
    [],
  );

  return (
    <div
      className="hero-scroll"
      data-hidden={hidden ? "true" : undefined}
    >
      <button
        type="button"
        className="hero-scroll__btn"
        aria-label={t.hero.scrollCue.ariaLabel}
        tabIndex={hidden ? -1 : 0}
        onClick={handleClick}
      >
        <span className="hero-scroll__disc" aria-hidden="true">
          <svg
            className="hero-scroll__arrow"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 5v14" />
            <path d="m19 12-7 7-7-7" />
          </svg>
        </span>
        <span className="hero-scroll__label" aria-hidden="true">
          {t.hero.scrollCue.label}
        </span>
      </button>
    </div>
  );
});
