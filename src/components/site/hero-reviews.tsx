"use client";

import type { CSSProperties } from "react";
import { fill } from "@/lib/messages";
import {
  REVIEW_BRAND,
  REVIEW_SCALE,
  getUsableReviewEntries,
  hasUsableReviewUrl,
} from "@/lib/reviews";
import { useI18n } from "./i18n-provider";
import "./hero-reviews.css";

/**
 * BADGES D'AVIS CLIENTS (Google + Trustpilot)
 * ------------------------------------------------------------
 * Deux pastilles côte à côte, une par plateforme :
 *
 * · Les NOTES, VOLUMES et URL vivent dans `src/lib/reviews.ts` — une
 *   seule source. Tant qu'une entrée y vaut `null`, son badge n'existe
 *   pas ; si les deux valent `null`, RIEN n'est rendu (aucune note
 *   inventée, aucun espace réservé).
 * · Si l'URL publique n'est pas encore renseignée (`url: null`), la
 *   pastille s'affiche sans lien externe cassé.
 * · Aucune image externe, aucun script tiers : les logos sont des SVG
 *   inline, les étoiles sont dessinées en CSS (remplissage partiel
 *   exact, y compris en RTL).
 */
export function HeroReviews({
  variant = "dark",
}: {
  variant?: "dark" | "offwhite";
} = {}) {
  const { t, locale } = useI18n();
  const copy = t.hero.reviews;

  /* Formatage : virgule décimale en FR/AR, point en EN — mêmes
     conventions que le reste du site (`formatNumber`). */
  const numberLocale = locale === "en" ? "en-GB" : "fr-MA";
  const formatRating = (value: number) =>
    new Intl.NumberFormat(numberLocale, {
      minimumFractionDigits: Number.isInteger(value) ? 0 : 1,
      maximumFractionDigits: 1,
    }).format(value);
  const formatCount = (value: number) => new Intl.NumberFormat(numberLocale).format(value);

  const entries = getUsableReviewEntries();

  /* Les deux entrées absentes : la zone n'est pas rendue du tout. */
  if (entries.length === 0) return null;

  const listClassName =
    variant === "offwhite" ? "hero-reviews hero-reviews--offwhite" : "hero-reviews";

  return (
    <ul className={listClassName} data-count={entries.length} aria-label={copy.label}>
      {entries.map(({ source, profile }) => {
        const brand = REVIEW_BRAND[source];
        const ratingText = formatRating(profile.rating);
        const countText =
          profile.count !== null && profile.count > 0
            ? fill(copy.count, { count: formatCount(profile.count) })
            : null;
        const safeUrl = hasUsableReviewUrl(profile.url) ? profile.url.trim() : null;

        /* Libellé accessible complet — la note, le volume, et l'action si lien actif. */
        const ariaLabel = [
          fill(copy.ariaRating, { source: brand.name, rating: ratingText }),
          countText,
          safeUrl ? copy.ariaSee : null,
        ]
          .filter(Boolean)
          .join(", ");

        const style = { "--review-star": brand.star } as CSSProperties;

        const badgeContent = (
          <>
            <span className="hero-review__head">
              <span className="hero-review__logo" aria-hidden="true">
                {source === "google" ? <GoogleGlyph /> : <TrustpilotGlyph />}
              </span>
              <span className="hero-review__name" lang="en" dir="ltr">
                {brand.name}
              </span>
            </span>
            <span className="hero-review__meta">
              <Stars rating={profile.rating} />
              {/* Note et barème restent d'un seul bloc, jamais coupés
                  par la direction du document (RTL). */}
              <bdi className="hero-review__rating" dir="ltr">
                {ratingText}
                <span className="hero-review__scale">/{REVIEW_SCALE}</span>
              </bdi>
              {countText && <span className="hero-review__count">{countText}</span>}
            </span>
          </>
        );

        return (
          <li className="hero-reviews__item" key={source}>
            {safeUrl ? (
              <a
                className="hero-review"
                href={safeUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={ariaLabel}
                style={style}
              >
                {badgeContent}
              </a>
            ) : (
              <div
                className="hero-review"
                role="img"
                aria-label={ariaLabel}
                style={style}
              >
                {badgeContent}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** Étoile pleine — `currentColor` porte la couleur de la marque. */
function StarGlyph({ className }: { className: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">
      <path d="M12 2.6l2.95 6.36 6.96.66-5.27 4.6 1.55 6.78L12 17.45 5.81 21l1.55-6.78L2.09 9.62l6.96-.66L12 2.6z" />
    </svg>
  );
}

/**
 * Cinq étoiles, remplissage PARTIEL par étoile (4,7 → la dernière est
 * pleine à 70 %). Le sens du remplissage suit le document : de gauche à
 * droite en LTR, de droite à gauche en RTL.
 */
function Stars({ rating }: { rating: number }) {
  return (
    <span className="hero-review__stars" aria-hidden="true">
      {[0, 1, 2, 3, 4].map((index) => {
        const fillRatio = Math.max(0, Math.min(1, rating - index));
        return (
          <span className="hero-review__star" key={index}>
            <StarGlyph className="hero-review__star-base" />
            <span
              className="hero-review__star-fill"
              style={{ inlineSize: `${(fillRatio * 100).toFixed(2)}%` }}
            >
              <StarGlyph className="hero-review__star-on" />
            </span>
          </span>
        );
      })}
    </span>
  );
}

/** « G » de Google — quatre tracés, quatre couleurs de marque. */
function GoogleGlyph() {
  const [blue, green, yellow, red] = REVIEW_BRAND.google.colors;
  return (
    <svg viewBox="0 0 48 48" className="hero-review__mark" focusable="false" aria-hidden="true">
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
        d="M24 10.75c3.23 0 6.13 1.11 8.41 3.29l6.31-6.31C34.91 4.18 29.93 2 24 2 15.4 2 7.96 6.93 4.34 14.12l7.35 5.7c1.73-5.2 6.58-9.07 12.31-9.07z"
      />
    </svg>
  );
}

/** Étoile Trustpilot — une seule couleur, celle de la marque. */
function TrustpilotGlyph() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="hero-review__mark"
      fill={REVIEW_BRAND.trustpilot.colors[0]}
      focusable="false"
      aria-hidden="true"
    >
      <path d="M12 2.6l2.95 6.36 6.96.66-5.27 4.6 1.55 6.78L12 17.45 5.81 21l1.55-6.78L2.09 9.62l6.96-.66L12 2.6z" />
    </svg>
  );
}
