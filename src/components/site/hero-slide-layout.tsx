"use client";

import {
  cloneElement,
  Fragment,
  isValidElement,
  type CSSProperties,
  type MouseEvent,
  type ReactNode,
} from "react";
import Link from "next/link";
import { ArrowRight, MapPin } from "lucide-react";
import { WhatsAppGlyph } from "@/components/site/whatsapp-glyph";
import {
  HERO_MOTION,
  heroMotionBlobVars,
  heroMotionSlideVars,
  type HeroMotionSlide,
} from "./hero-motion";
import "./hero-slide-layout.css";
import "./hero-motion.css";

export type HeroSlideImage =
  | string
  | {
      src: string;
      width: number;
      height: number;
      mobileSrcSet?: string;
      mobileMedia?: string;
      mobileWidth?: number;
      mobileHeight?: number;
      desktopSrcSet?: string;
      desktopMedia?: string;
      desktopWidth?: number;
      desktopHeight?: number;
      sizes?: string;
    };

export type HeroSlideObjectPosition =
  | string
  | {
      mobile: string;
      tablet?: string;
      desktop: string;
    };

export interface HeroSlidePrimaryCta {
  label: string;
  href: string;
  onClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
}

export interface HeroSlideSecondaryLink {
  label: string;
  href: string;
}

export interface HeroSlideBlurConfig {
  /** Rayon du flou progressif haut/bas (`--hero-blur`, défaut CSS `12px` / `14px` ≥ 768 px). */
  blur?: string;
  /** Adoucissement optionnel sur la zone centrale (`--hero-blur-car`, défaut `0px`). */
  blurCar?: string;
  /** Fin du flou plein en haut (`--blur-top-end`, défaut `30%`). */
  topEnd?: string;
  /** Début de la fenêtre nette (`--blur-clear-start`, défaut `38%`). */
  clearStart?: string;
  /** Fin de la fenêtre nette (`--blur-clear-end`, défaut `66%`). */
  clearEnd?: string;
  /** Reprise du flou plein en bas (`--blur-bottom-start`, défaut `80%`). */
  bottomStart?: string;
  /** Surcharges optionnelles grand écran (≥ 1024 px). */
  desktop?: {
    topEnd?: string;
    clearStart?: string;
    clearEnd?: string;
    bottomStart?: string;
  };
}

export interface HeroSlideLayoutProps {
  slideKey?: string;
  chapterIndex?: number;
  chapterTotal?: number;
  image: HeroSlideImage;
  imageAlt: string;
  /** Position CSS `object-position` (`--pos` / `--hero-obj-pos`, défaut `\"50% 55%\"`). */
  pos?: HeroSlideObjectPosition;
  /** Alias rétrocompatible de `pos`. */
  objectPosition?: HeroSlideObjectPosition;
  /** Luminosité statique du filtre photo (`--bright`, défaut `0.68`). */
  brightness?: number;
  /** Réglages par slide du masque de flou progressif (posés sur `.hero-slide__media`). */
  blur?: HeroSlideBlurConfig;
  titleLine1: string;
  titleLine2: string;
  locationLine: string;
  pills: readonly [ReactNode, ReactNode];
  primaryCta: HeroSlidePrimaryCta;
  /** Barre de recherche compacte mobile (< 1024 px) sur les slides location. */
  mobileBookingSlot?: ReactNode;
  whatsappHref: string;
  secondaryLink: HeroSlideSecondaryLink;
  active?: boolean;
  mounted?: boolean;
  /** État de la chorégraphie : `idle` (masquée), `active`, `leaving`. */
  state?: HeroSlideState;
  /** Compteur d'activations : remonte la sous-arborescence animée (rejeu). */
  run?: number;
  priority?: boolean;
  headingAs?: "h1" | "p";
  titleScale?: number;
  desktopAlign?: "center" | "left";
  whatsappLabel: string;
  indicators: ReactNode;
  reserveCarZone?: boolean;
}

/** États de la chorégraphie (voir `hero-motion.css`). */
export type HeroSlideState = "idle" | "active" | "leaving";

const PROPER_NOUNS: Record<string, string> = {
  maroc: "Maroc",
  "maroc.": "Maroc.",
  morocco: "Morocco",
  "morocco.": "Morocco.",
  rabat: "Rabat",
  "rabat-salé": "Rabat-Salé",
  casablanca: "Casablanca",
};

/**
 * Convertit les titres tout-majuscules hérités en casse éditoriale mixte
 * (« DÉCOUVREZ LE MAROC. » -> « Découvrez le Maroc. ») sans toucher à l'arabe
 * ni aux chaînes déjà en casse mixte.
 */
function formatEditorialSentence(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return trimmed;
  const hasLatin = /[A-Za-zÀ-ÖØ-öø-ÿ]/.test(trimmed);
  if (!hasLatin || trimmed !== trimmed.toLocaleUpperCase("fr-FR")) {
    return trimmed;
  }

  let isFirstWord = true;
  return trimmed
    .toLocaleLowerCase("fr-FR")
    .split(/(\s+)/)
    .map((token) => {
      if (!token || /^\s+$/.test(token)) return token;
      const proper = PROPER_NOUNS[token];
      if (proper) {
        isFirstWord = false;
        return proper;
      }
      if (isFirstWord) {
        isFirstWord = false;
        return token.charAt(0).toLocaleUpperCase("fr-FR") + token.slice(1);
      }
      return token;
    })
    .join("");
}

/**
 * Isole le dernier mot de la seconde phrase pour l'accent éditorial
 * (« Prenez la *route.* » en latin, mot final doré gras en arabe).
 */
function splitAccentWord(raw: string): { prefix: string; accent: string } {
  const sentence = formatEditorialSentence(raw);
  const lastSpaceIndex = sentence.lastIndexOf(" ");
  if (lastSpaceIndex === -1) {
    return { prefix: "", accent: sentence };
  }
  return {
    prefix: sentence.slice(0, lastSpaceIndex + 1),
    accent: sentence.slice(lastSpaceIndex + 1),
  };
}

/**
 * Détecte si le cadrage horizontal desktop de l'image est centré (~50 %) :
 * si l'image est centrée, le texte reste centré sur ordinateur, sinon aligné à gauche.
 */
function isDesktopImageCentered(
  objectPosition: HeroSlideObjectPosition,
): boolean {
  const desktopPos =
    typeof objectPosition === "string" ? objectPosition : objectPosition.desktop
  ).trim();
  const firstToken = desktopPos.split(/\s+/)[0]?.toLowerCase() ?? "50%";
  if (firstToken === "center") return true;
  if (firstToken === "left" || firstToken === "right") return false;
  if (firstToken.endsWith("%")) {
    const pct = Number.parseFloat(firstToken);
    if (!Number.isNaN(pct)) {
      return pct >= 44 && pct <= 56;
    }
  }
  return true;
}

/**
 * Enveloppe la séquence numérique du tarif (« 300 ») afin d'en faire
 * le chiffre le plus lisible avec `tabular-nums`, sans modifier les textes.
 */
function highlightPriceDigits(node: ReactNode): ReactNode {
  if (typeof node === "string") {
    const parts = node.split(/(\d+)/);
    if (parts.length === 1) return node;
    return parts.map((part, idx) =>
      /^\d+$/.test(part) ? (
        <span key={idx} className="hero-slide__price-digits">
          {part}
        </span>
      ) : (
        part
      ),
    );
  }
  if (Array.isArray(node)) {
    return node.map((child, idx) => (
      <Fragment key={idx}>{highlightPriceDigits(child)}</Fragment>
    ));
  }
  if (
    isValidElement<{ children?: ReactNode }>(node) &&
    node.props.children !== undefined
  ) {
    return cloneElement(
      node,
      undefined,
      highlightPriceDigits(node.props.children),
    );
  }
  return node;
}

export function HeroSlideLayout({
  slideKey,
  chapterIndex,
  chapterTotal = 3,
  image,
  imageAlt,
  pos,
  objectPosition,
  brightness,
  blur,
  titleLine1,
  titleLine2,
  locationLine,
  pills,
  primaryCta,
  mobileBookingSlot,
  whatsappHref,
  secondaryLink,
  active = false,
  mounted = true,
  state = "idle",
  run = 0,
  priority = false,
  headingAs,
  titleScale,
  desktopAlign,
  whatsappLabel,
  indicators,
  reserveCarZone = false,
}: HeroSlideLayoutProps) {
  // Un seul <h1> actif dans le Hero, fusionnant les deux phrases à taille identique.
  // La slide qui sort garde son <h1> le temps du fondu : le permuter la
  // remonterait et couperait son animation de sortie.
  const HeadingTag = state === "idle" ? "p" : headingAs ?? "h1";
  const motion: HeroMotionSlide =
    HERO_MOTION.slides.find((slide) => slide.id === slideKey) ??
    HERO_MOTION.slides[0];
  const shouldRenderMedia = priority || mounted;
  const resolvedPosition = pos ?? objectPosition ?? "50% 55%";
  const resolvedDesktopAlign =
    desktopAlign ??
    (isDesktopImageCentered(resolvedPosition) ? "center" : "left");

  const editorialLine1 = formatEditorialSentence(titleLine1);
  const editorialLine2 = splitAccentWord(titleLine2);

  const locationParts = locationLine
    .split("·")
    .map((part) => part.trim())
    .filter(Boolean);

  // Ajustement mobile : décalage de 4 à 8 % vers le bas si le titre agrandi touche le sujet
  // (déterminé par slideKey et l'échelle du titre mobile)
  const mobilePos =
    typeof resolvedPosition === "string"
      ? resolvedPosition
      : resolvedPosition.mobile ?? resolvedPosition;

  const mobileObjectPosition =
    slideKey === "suv-rouge"
      ? "50% 59%" // +4% (55% -> 59%)
      : slideKey === "aeroport"
      ? "50% 53%" // -4% (49% -> 53%) ou ajustement selon le sujet
      : slideKey === "coming-soon"
      ? "50% 55%" // +4% (51% -> 55%)
      : mobilePos;

  const mediaVars: Record<string, string> =
    typeof resolvedPosition === "string"
      ? {
          "--pos": mobileObjectPosition,
          "--pos-tablet": resolvedPosition,
          "--pos-desktop": resolvedPosition,
          "--hero-obj-pos": mobileObjectPosition,
        }
      : {
          "--pos": mobileObjectPosition,
          "--pos-tablet": resolvedPosition.tablet ?? mobileObjectPosition,
          "--pos-desktop": resolvedPosition.desktop,
          "--hero-obj-pos": mobileObjectPosition,
          "--hero-obj-pos-sm": resolvedPosition.desktop,
        };
  if (typeof brightness === "number") {
    mediaVars["--bright"] = String(brightness);
  }
  if (blur?.blur) mediaVars["--hero-blur"] = blur.blur;
  if (blur?.blurCar) mediaVars["--hero-blur-car"] = blur.blurCar;
  if (blur?.topEnd) mediaVars["--blur-top-end"] = blur.topEnd;
  if (blur?.clearStart) mediaVars["--blur-clear-start"] = blur.clearStart;
  if (blur?.clearEnd) mediaVars["--blur-clear-end"] = blur.clearEnd;
  if (blur?.bottomStart) mediaVars["--blur-bottom-start"] = blur.bottomStart;
  if (blur?.desktop?.topEnd) mediaVars["--blur-top-end-lg"] = blur.desktop.topEnd;
  if (blur?.desktop?.clearStart) mediaVars["--blur-clear-start-lg"] = blur.desktop.clearStart;
  if (blur?.desktop?.clearEnd) mediaVars["--blur-clear-end-lg"] = blur.desktop.clearEnd;
  if (blur?.desktop?.bottomStart) mediaVars["--blur-bottom-start-lg"] = blur.desktop.bottomStart;

  const titleVars: CSSProperties | undefined =
    typeof titleScale === "number" && titleScale !== 1
      ? ({ "--hero-slide-title-scale": String(titleScale) } as CSSProperties)
      : undefined;

  const formattedChapter =
    typeof chapterIndex === "number"
      ? {
          current: String(chapterIndex).padStart(2, "0"),
          total: String(chapterTotal).padStart(2, "0"),
        }
      : null;

  const isHashPrimary = primaryCta.href.startsWith("#");

  const renderSlidePhoto = () => {
    const fetchPriority = priority ? "high" : undefined;

    if (typeof image === "string") {
      return (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={image}
          alt={imageAlt}
          loading={priority ? "eager" : "lazy"}
          fetchPriority={fetchPriority}
          decoding="async"
          className="hero-slide__img absolute inset-0 h-full w-full object-cover"
          style={mediaVars as CSSProperties}
        />
      );
    }

    if (image.mobileSrcSet || image.desktopSrcSet) {
      return (
        <picture>
          {image.mobileSrcSet ? (
            <source
              media={image.mobileMedia ?? "not all and (min-width: 640px)"}
              srcSet={image.mobileSrcSet}
              sizes={image.sizes ?? "100vw"}
              width={image.mobileWidth}
              height={image.mobileHeight}
            />
          ) : null}
          {image.desktopSrcSet ? (
            <source
              media={image.desktopMedia ?? "(min-width: 640px)"}
              srcSet={image.desktopSrcSet}
              sizes={image.sizes ?? "100vw"}
              width={image.desktopWidth}
              height={image.desktopHeight}
            />
          ) : null}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={image.src}
            sizes={image.sizes ?? "100vw"}
            alt={imageAlt}
            width={image.width}
            height={image.height}
            loading={priority ? "eager" : "lazy"}
            fetchPriority={fetchPriority}
            decoding="async"
            className="hero-slide__img absolute inset-0 h-full w-full object-cover"
            style={mediaVars as CSSProperties}
          />
        </picture>
      );
    }

    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={image.src}
        alt={imageAlt}
        width={image.width}
        height={image.height}
        loading={priority ? "eager" : "lazy"}
        fetchPriority={fetchPriority}
        decoding="async"
        className="hero-slide__img absolute inset-0 h-full w-full object-cover"
        style={mediaVars as CSSProperties}
      />
    );
  };

  return (
    <div
      className={`hero-slide hero-slide--progressive${reserveCarZone ? " hero-slide--ref" : ""}`}
      data-slide-id={slideKey}
      data-active={active ? "true" : "false"}
      data-state={state}
      data-desktop-align={resolvedDesktopAlign}
      style={heroMotionSlideVars(motion) as CSSProperties}
      aria-hidden={active ? undefined : "true"}
      inert={!active}
    >
      {shouldRenderMedia ? (
        <div
          className="hero-slider__slide hero-slide__media"
          data-active={active ? "true" : "false"}
          data-state={state}
          style={mediaVars as CSSProperties}
          aria-hidden="true"
        >
          {/* Enveloppe du zoom optique : remontée à chaque activation
              (clé `run`) pour rejouer le mouvement sans reflow forcé. */}
          <div className="hero-slide__kb" key={run}>
            {renderSlidePhoto()}
          </div>
          <span className="hero-slide__glint" key={`glint-${run}`} aria-hidden="true" />
          <span className="hero-slide__flare" key={`flare-${run}`} aria-hidden="true" />
          <span className="hero-slide__dust" key={`dust-${run}`} aria-hidden="true">
            {motion.effect === "dust"
              ? HERO_MOTION.dust.blobs.map((blob, index) => (
                  <i key={index} style={heroMotionBlobVars(blob) as CSSProperties} />
                ))
              : null}
          </span>
          <span className="hero-slide__blur" aria-hidden="true" />
          <span className="hero-slide__tone" aria-hidden="true" />
        </div>
      ) : null}

      <div
        className="hero-slider__content hero-slider__layer hero-slide__content z-20 mx-auto w-full max-w-7xl"
        data-active={active ? "true" : "false"}
        data-state={state}
      >
        <div className="hero-slide__upper" key={`upper-${run}`}>
          {formattedChapter ? (
            <div className="hero-slide__chapter" aria-hidden="true">
              <span className="hero-slide__chapter-rule" />
              <span className="hero-slide__chapter-num">
                <strong>{formattedChapter.current}</strong>
                <span>/</span>
                <span>{formattedChapter.total}</span>
              </span>
              <span className="hero-slide__chapter-rule" />
            </div>
          ) : null}

          <HeadingTag
            dir="auto"
            style={titleVars}
            className="hero-slider__title hero-slide__title font-display tracking-display"
          >
            <span className="hero-slide__phrase hero-slide__phrase--1">
              <span className="hero-slide__phrase-inner">
                {editorialLine1}
              </span>
            </span>{" "}
            <span className="hero-slide__phrase hero-slide__phrase--2">
              <span className="hero-slide__phrase-inner">
                {editorialLine2.prefix}
                <em className="hero-slide__accent">
                  {editorialLine2.accent}
                </em>
              </span>
            </span>
          </HeadingTag>
        </div>

        <div className="hero-slide__car-zone" aria-hidden="true" />

        <div className="hero-slider__lower hero-slide__lower">
          {indicators}

          <p className="hero-slide__location">
            {locationParts.length >= 3 ? (
              <>
                <span className="hero-slide__loc-primary">
                  <MapPin size={13} aria-hidden="true" />
                  <span dir="auto">
                    {locationParts.slice(0, -1).join(" · ")}
                  </span>
                </span>
                <span className="hero-slide__loc-sep" aria-hidden="true">
                  ·
                </span>
                <span className="hero-slide__loc-tag" dir="auto">
                  {locationParts[locationParts.length - 1]}
                </span>
              </>
            ) : (
              <>
                <MapPin size={13} aria-hidden="true" />
                <span dir="auto">{locationLine}</span>
              </>
            )}
          </p>

          <div className="hero-slide__pills">
            <span className="hero-slide__pill hero-slide__pill--price" dir="auto">
              {highlightPriceDigits(pills[0])}
            </span>
            <span className="hero-slide__pill hero-slide__pill--secondary">
              {pills[1]}
            </span>
          </div>

          <div
            className="hero-slider__actions hero-slide__actions"
            key={`actions-${run}`}
          >
            {mobileBookingSlot ? (
              mobileBookingSlot
            ) : isHashPrimary ? (
              <a
                href={primaryCta.href}
                onClick={primaryCta.onClick}
                data-hero-cta=""
                className="btn-primary hero-slider__cta hero-slide__cta"
              >
                <span dir="auto">{primaryCta.label}</span>
                <ArrowRight
                  className="h-4 w-4"
                  strokeWidth={2.4}
                  aria-hidden="true"
                />
              </a>
            ) : (
              <Link
                href={primaryCta.href}
                onClick={primaryCta.onClick}
                data-hero-cta=""
                className="btn-primary hero-slider__cta hero-slide__cta"
              >
                <span dir="auto">{primaryCta.label}</span>
                <ArrowRight
                  className="h-4 w-4"
                  strokeWidth={2.4}
                  aria-hidden="true"
                />
              </Link>
            )}

            <div className="hero-slide__secondary-actions">
              {!mobileBookingSlot && secondaryLink && (
                <Link
                  href={secondaryLink.href}
                  className="hero-slider__link hero-slide__link"
                >
                  <span dir="auto">{secondaryLink.label}</span>
                  <ArrowRight
                    className="h-3.5 w-3.5"
                    strokeWidth={2.2}
                    aria-hidden="true"
                  />
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
