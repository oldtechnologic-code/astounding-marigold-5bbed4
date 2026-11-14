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
import "./hero-slide-layout.css";
import "./hero-transition.css";
import "./hero-mobile-route.css";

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
      /**
       * Sources optionnelles par format, servies AVANT les `srcset` ci-dessus
       * (ordre décroissant de préférence : AVIF, puis WebP, puis `src`).
       * Le navigateur retient la première qu'il sait décoder ; les autres ne
       * sont jamais téléchargées. Sans effet sur le comportement existant
       * quand la propriété est absente.
       */
      formats?: ReadonlyArray<{
        type: string;
        srcSet: string;
        media?: string;
        width?: number;
        height?: number;
      }>;
      /**
       * Couleur dominante de la photo, posée en fond du cadre : l'emplacement
       * est peint avant que l'image n'arrive (jamais de trou blanc, LCP plus
       * tôt). Facultatif — les slides qui ne la fournissent pas ne changent
       * pas d'un pixel.
       */
      background?: string;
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
  /** Position CSS `object-position` (`--pos` / `--hero-obj-pos`, défaut `"50% 55%"`). */
  pos?: HeroSlideObjectPosition;
  /** Alias rétrocompatible de `pos`. */
  objectPosition?: HeroSlideObjectPosition;
  /** Luminosité statique du filtre photo (`--bright`, défaut `0.68`). */
  brightness?: number;
  /** Réglages par slide du masque de flou progressif (posés sur `.hero-slide__media`). */
  blur?: HeroSlideBlurConfig;
  titleLine1: string;
  titleLine2: string;
  /** Surtitre de la slide (un par slide, textes existants ou validés). */
  eyebrow?: string;
  locationLine: string;
  pills: readonly [ReactNode, ReactNode];
  primaryCta: HeroSlidePrimaryCta;
  /** Barre de recherche compacte mobile (< 1024 px) sur les slides location. */
  mobileBookingSlot?: ReactNode;
  secondaryLink: HeroSlideSecondaryLink;
  active?: boolean;
  mounted?: boolean;
  /** État de la chorégraphie : `idle` (masquée), `active`, `leaving`. */
  state?: HeroSlideState;
  priority?: boolean;
  headingAs?: "h1" | "p";
  titleScale?: number;
  desktopAlign?: "center" | "left";
  indicators: ReactNode;
  /** Contrôle pause/lecture rendu à côté des indicateurs (même nœud partagé). */
  pauseControl?: ReactNode;
  reserveCarZone?: boolean;
  /**
   * Entrée du titre MOT PAR MOT dans un masque (slide 1 uniquement).
   * Sans cette prop, le balisage du titre est celui d'avant, à l'octet.
   */
  wordIn?: boolean;
}

/** États de la chorégraphie (voir `hero-transition.css`). */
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
 * (« Prenez la *route.* » en latin, mot final rouge gras en arabe).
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
 * Découpe une phrase en mots animables, SANS jamais toucher aux caractères :
 * la découpe se fait sur les espaces uniquement. Un découpage lettre par
 * lettre casserait la liaison de l'écriture arabe (les lettres ne se
 * joignent plus) — c'est pourquoi les phrases arabes ne sont pas découpées
 * du tout et gardent leur balisage d'origine.
 *
 * Le rendu reste du TEXTE normal : les espaces sont conservés entre les
 * mots (lecteur d'écran, copier-coller, moteur de recherche), seule leur
 * enveloppe change.
 */
function splitIntoWords(text: string): string[] {
  return text.split(/(\s+)/).filter((token) => token.length > 0);
}

/** Vrai si la chaîne contient des lettres latines (donc découpable). */
function isLatinText(text: string): boolean {
  return /[A-Za-zÀ-ÖØ-öø-ÿ]/.test(text);
}

/**
 * Rendu d'une phrase en mots animables (voir `splitIntoWords`).
 * `enabled` à `false` renvoie la phrase telle quelle : aucun changement de
 * balisage pour les slides 2 et 3, ni pour aucun rendu non visé.
 */
function renderWords(
  text: string,
  enabled: boolean,
  startIndex = 0,
  accent = false,
): ReactNode {
  if (!enabled) {
    return accent ? <em className="hero-slide__accent">{text}</em> : text;
  }
  const tokens = splitIntoWords(text);
  return tokens.map((token, tokenIndex) => {
    if (/^\s+$/.test(token)) {
      // L'espace reste un nœud texte réel : la copie et la lecture sont intactes.
      return (
        <span key={`gap-${tokenIndex}`} className="hero-slide__word-gap">
          {token}
        </span>
      );
    }
    const wordIndex = startIndex + tokenIndex;
    return (
      <span
        key={`word-${tokenIndex}`}
        className="hero-slide__word"
        style={{ "--hero-word-index": String(wordIndex) } as CSSProperties}
      >
        <span className={accent ? "hero-slide__accent" : undefined}>
          {token}
        </span>
      </span>
    );
  });
}

/**
 * Détecte si le cadrage horizontal desktop de l'image est centré (~50 %) :
 * si l'image est centrée, le texte reste centré sur ordinateur, sinon aligné à gauche.
 */
function isDesktopImageCentered(
  objectPosition: HeroSlideObjectPosition,
): boolean {
  const desktopPos = (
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
  eyebrow,
  locationLine,
  pills,
  primaryCta,
  mobileBookingSlot,
  secondaryLink,
  active = false,
  mounted = true,
  state = "idle",
  priority = false,
  headingAs,
  titleScale,
  desktopAlign,
  indicators,
  pauseControl,
  reserveCarZone = false,
  wordIn = false,
}: HeroSlideLayoutProps) {
  // Un seul <h1> actif dans le Hero, fusionnant les deux phrases à taille identique.
  // La slide qui sort garde son <h1> le temps du fondu enchaîné : le permuter
  // la remonterait et couperait son fondu de sortie.
  const HeadingTag = state === "idle" ? "p" : (headingAs ?? "h1");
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

  const mediaVars: Record<string, string> =
    typeof resolvedPosition === "string"
      ? {
          "--pos": resolvedPosition,
          "--pos-tablet": resolvedPosition,
          "--pos-desktop": resolvedPosition,
          "--hero-obj-pos": resolvedPosition,
        }
      : {
          "--pos": resolvedPosition.mobile,
          "--pos-tablet": resolvedPosition.tablet ?? resolvedPosition.mobile,
          "--pos-desktop": resolvedPosition.desktop,
          "--hero-obj-pos": resolvedPosition.mobile,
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

  /**
   * Entrée mot par mot : réservée à la slide 1 (`wordIn`) ET aux titres
   * latins. En arabe, `isLatinText` est faux : le balisage reste exactement
   * celui d'avant, donc la liaison des lettres est préservée.
   */
  const wordsEnabled = Boolean(wordIn) && isLatinText(titleLine1);

  /**
   * Nombre de mots de la première phrase : sert à numéroter les délais de la
   * seconde (la cascade continue, elle ne repart pas à zéro). Compté sur les
   * jetons non blancs — les espaces ne sont pas des mots.
   */
  const phase1WordCount = wordsEnabled
    ? splitIntoWords(editorialLine1).filter((token) => !/^\s+$/.test(token)).length
    : 0;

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
        />
      );
    }

    if (image.mobileSrcSet || image.desktopSrcSet) {
      return (
        <picture>
          {image.formats?.map((format) => (
            <source
              key={format.type}
              type={format.type}
              media={format.media}
              srcSet={format.srcSet}
              sizes={image.sizes ?? "100vw"}
              width={format.width ?? image.mobileWidth}
              height={format.height ?? image.mobileHeight}
            />
          ))}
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
      aria-hidden={active ? undefined : "true"}
      inert={!active}
    >
      {shouldRenderMedia ? (
        <div
          className="hero-slider__slide hero-slide__media"
          data-active={active ? "true" : "false"}
          data-state={state}
          style={
            typeof image === "object" && image.background
              ? ({ ...mediaVars, backgroundColor: image.background } as CSSProperties)
              : (mediaVars as CSSProperties)
          }
          data-has-dominant={typeof image === "object" && image.background ? "true" : undefined}
          aria-hidden="true"
        >
          <div className="hero-slide__kb">{renderSlidePhoto()}</div>
          <span className="hero-slide__blur" aria-hidden="true" />
          <span className="hero-slide__tone" aria-hidden="true" />
        </div>
      ) : null}

      <div
        className="hero-slider__content hero-slider__layer hero-slide__content z-20 mx-auto w-full max-w-7xl"
        data-active={active ? "true" : "false"}
        data-state={state}
      >
        <div className="hero-slide__upper">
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

          {eyebrow ? (
            <p className="hero-slide__eyebrow" dir="auto">
              {eyebrow}
            </p>
          ) : null}

          <HeadingTag
            dir="auto"
            style={titleVars}
            className="hero-slider__title hero-slide__title"
            data-word-in={wordsEnabled ? "true" : undefined}
          >
            <span className="hero-slide__phrase hero-slide__phrase--1">
              <span className="hero-slide__phrase-inner">
                {wordsEnabled
                  ? renderWords(editorialLine1, true)
                  : editorialLine1}
              </span>
            </span>{" "}
            <span className="hero-slide__phrase hero-slide__phrase--2">
              <span className="hero-slide__phrase-inner">
                {wordsEnabled ? (
                  <>
                    {renderWords(editorialLine2.prefix, true, phase1WordCount)}
                    {/* Le mot accentué entre lui aussi dans son masque : il
                        fait partie de la phrase, il ne « flashe » pas après. */}
                    <span
                      className="hero-slide__word"
                      style={
                        { "--hero-word-index": String(phase1WordCount + 1) } as CSSProperties
                      }
                    >
                      <em className="hero-slide__accent">
                        {editorialLine2.accent}
                      </em>
                    </span>
                  </>
                ) : (
                  <>
                    {editorialLine2.prefix}
                    <em className="hero-slide__accent">
                      {editorialLine2.accent}
                    </em>
                  </>
                )}
              </span>
            </span>
          </HeadingTag>
        </div>

        <div className="hero-slide__car-zone" aria-hidden="true" />

        <div className="hero-slider__lower hero-slide__lower">
          <div className="hero-slide__indicators">
            {indicators}
            {pauseControl}
          </div>

          {/* Ligne de preuves unique : les mêmes faits que l'ancienne ligne
              de lieux + les deux pastilles, sans boîte, séparés par de fines
              barres verticales. Le tarif garde un léger accent (chiffres
              rouges, tabular-nums) sans encadré. */}
          <p className="hero-slide__proof" dir="auto">
            <span className="hero-slide__proof-item">
              <MapPin size={13} aria-hidden="true" />
              <span dir="auto">
                {locationParts.length >= 3
                  ? locationParts.slice(0, -1).join(" · ")
                  : locationLine}
              </span>
            </span>
            {locationParts.length >= 3 ? (
              <>
                <span className="hero-slide__proof-sep" aria-hidden="true" />
                <span className="hero-slide__proof-item" dir="auto">
                  {locationParts[locationParts.length - 1]}
                </span>
              </>
            ) : null}
            <span className="hero-slide__proof-sep" aria-hidden="true" />
            <span
              className="hero-slide__proof-item hero-slide__proof-item--price"
              dir="auto"
            >
              {highlightPriceDigits(pills[0])}
            </span>
            <span className="hero-slide__proof-sep" aria-hidden="true" />
            <span className="hero-slide__proof-item">{pills[1]}</span>
          </p>

          <div className="hero-slider__actions hero-slide__actions">
            {/* La barre compacte mobile et le bouton primaire occupent le
                même emplacement : la barre (< 1024 px, masquée ensuite par
                `.hbb-mobile`), le bouton (≥ 1024 px uniquement quand une
                barre existe — `.hero-slide__cta--desktop-only`). Même
                hauteur (54 px), même position, aucune bascule au changement
                de slide. */}
            {mobileBookingSlot}
            {isHashPrimary ? (
              <a
                href={primaryCta.href}
                onClick={primaryCta.onClick}
                data-hero-cta=""
                className={`btn-primary hero-slider__cta hero-slide__cta${mobileBookingSlot ? " hero-slide__cta--desktop-only" : ""}`}
              >
                <span dir="auto">{primaryCta.label}</span>
                <ArrowRight
                  className="h-4 w-4 rtl-flip"
                  strokeWidth={2.4}
                  aria-hidden="true"
                />
              </a>
            ) : (
              <Link
                href={primaryCta.href}
                onClick={primaryCta.onClick}
                data-hero-cta=""
                className={`btn-primary hero-slider__cta hero-slide__cta${mobileBookingSlot ? " hero-slide__cta--desktop-only" : ""}`}
              >
                <span dir="auto">{primaryCta.label}</span>
                <ArrowRight
                  className="h-4 w-4 rtl-flip"
                  strokeWidth={2.4}
                  aria-hidden="true"
                />
              </Link>
            )}

            <Link
              href={secondaryLink.href}
              className="hero-slider__link hero-slide__link"
            >
              <span dir="auto">{secondaryLink.label}</span>
              <ArrowRight
                className="h-3.5 w-3.5 rtl-flip"
                strokeWidth={2.2}
                aria-hidden="true"
              />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
