"use client";

import type { MouseEvent, ReactNode } from "react";
import Image from "next/image";
import { ArrowRight, MapPin } from "lucide-react";

export interface HeroPrimaryCta {
  label: string;
  href: string;
  onClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
}

export interface HeroLayoutProps {
  titleId: string;
  imageAlt: string;
  titleLine1: string;
  titleLine2: string;
  eyebrow?: string;
  supportingCopy?: string;
  location?: string;
  primaryCta: HeroPrimaryCta;
  mobileBookingSlot?: ReactNode;
  scrollCue?: ReactNode;
}

const PROPER_NOUNS: Record<string, string> = {
  maroc: "Maroc",
  "maroc.": "Maroc.",
  morocco: "Morocco",
  "morocco.": "Morocco.",
  rabat: "Rabat",
  "rabat-salé": "Rabat-Salé",
  casablanca: "Casablanca",
};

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

function splitAccentWord(raw: string): { prefix: string; accent: string } {
  const sentence = formatEditorialSentence(raw);
  const lastSpaceIndex = sentence.lastIndexOf(" ");
  if (lastSpaceIndex === -1) return { prefix: "", accent: sentence };
  return {
    prefix: sentence.slice(0, lastSpaceIndex + 1),
    accent: sentence.slice(lastSpaceIndex + 1),
  };
}

export function HeroLayout({
  titleId,
  imageAlt,
  titleLine1,
  titleLine2,
  eyebrow,
  supportingCopy,
  location,
  primaryCta,
  mobileBookingSlot,
  scrollCue,
}: HeroLayoutProps) {
  const editorialLine1 = formatEditorialSentence(titleLine1);
  const editorialLine2 = splitAccentWord(titleLine2);

  return (
    <div className="hero-slide hero-slide--progressive">
      <div className="hero-slide__media">
        <Image
          src="/hero.png"
          alt={imageAlt}
          width={1774}
          height={887}
          sizes="100vw"
          quality={85}
          priority
          fetchPriority="high"
          className="hero-slide__img"
        />
        {location ? (
          <span className="hero-slide__caption" aria-hidden="true">
            <span className="hero-slide__caption-location" dir="auto">
              {location}
            </span>
          </span>
        ) : null}
      </div>

      <div className="hero-slide__content">
        <div className="hero-slide__upper">
          {eyebrow ? (
            <p className="hero-slide__eyebrow" dir="auto">
              <span className="hero-slide__eyebrow-mark" aria-hidden="true" />
              {eyebrow}
            </p>
          ) : null}
          <h1
            id={titleId}
            dir="auto"
            className="hero-slide__title font-display tracking-display"
          >
            <span className="hero-slide__phrase hero-slide__phrase--1">
              <span className="hero-slide__phrase-inner">{editorialLine1}</span>
            </span>{" "}
            <span className="hero-slide__phrase hero-slide__phrase--2">
              <span className="hero-slide__phrase-inner">
                {editorialLine2.prefix}
                <em className="hero-slide__accent">{editorialLine2.accent}</em>
              </span>
            </span>
          </h1>
          {supportingCopy ? (
            <p className="hero-slide__supporting-copy" dir="auto">
              {supportingCopy}
            </p>
          ) : null}
        </div>

        <div className="hero-slide__lower">
          <div className="hero-slide__actions">
            {mobileBookingSlot}
            <a
              href={primaryCta.href}
              onClick={primaryCta.onClick}
              data-hero-cta=""
              className="hero-slide__cta hero-slide__cta--desktop"
            >
              <span className="hero-slide__cta-pin" aria-hidden="true">
                <MapPin size={20} strokeWidth={2.15} />
              </span>
              <span className="hero-slide__cta-texts">
                <span className="hero-slide__cta-line1" dir="auto">
                  {primaryCta.label}
                </span>
              </span>
              <span className="hero-slide__cta-disc" aria-hidden="true">
                <ArrowRight className="rtl-flip" size={20} strokeWidth={2.3} />
              </span>
            </a>
          </div>
          {scrollCue}
        </div>
      </div>
    </div>
  );
}
