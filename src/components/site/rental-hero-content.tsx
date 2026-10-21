"use client";

import Link from "next/link";
import { ArrowRight, Check, MapPin } from "lucide-react";
import { useRef } from "react";
import type { MouseEvent } from "react";
import { useI18n } from "./i18n-provider";
import { WhatsAppGlyph } from "./whatsapp-glyph";
import { HeroLine } from "./hero-line";

/**
 * Hero copy/actions shared by slides 1 and 2. Slide 3 has its own content
 * in hero-slider; each variant is gated by its own state and CSS class.
 */
export function RentalHeroContent({ firstSlide, familySlide, inactive, onReserve, whatsappHref }: {
  firstSlide: boolean;
  familySlide: boolean;
  inactive: boolean;
  onReserve: (event: MouseEvent<HTMLAnchorElement>) => void;
  whatsappHref: string;
}) {
  const { t, locale } = useI18n();
  const mobile = t.hero.mobileFirst;
  const familyCopy = t.hero.slides[1];
  const splitAt = locale === "ar" ? t.hero.subtitle.indexOf("،") + 1 : t.hero.subtitle.indexOf(".") + 1;
  const slideClass = firstSlide
    ? " rental-hero rental-hero--slide1"
    : familySlide
      ? " rental-hero rental-hero--slide2"
      : "";

  /* Clé de redémarrage du trait : change à chaque visuel pour que
   * l'animation reparte de 0 s quand la slide devient active. Sur le
   * visuel 03, c'est le bloc hero-cs__upper qui porte le trait. */
  const lineKey = firstSlide ? "hero-line-1" : familySlide ? "hero-line-2" : "hero-line-1-2";

  /* Ref sur le dernier span (dernière ligne) du titre, pour mesurer
   * sa largeur et placer la marche juste après la fin du texte. */
  const titleRef = useRef<HTMLSpanElement>(null);

  return <div className={`hero-slider__content hero-slider__layer${slideClass} relative z-20 mx-auto flex w-full max-w-7xl flex-col justify-between px-4 sm:px-6 lg:px-8 xl:px-10 2xl:max-w-[90rem] 2xl:px-12`} data-active={inactive ? "false" : "true"} inert={inactive}>
    <h1 className="hero-slider__title font-display tracking-display relative">
      {familySlide ? <>
        <span>{familyCopy.title}</span>
        <span ref={titleRef} className="rental-hero__accent" style={{ display: "inline-block" }}>{familyCopy.titleAccent}</span>
      </> : firstSlide ? <>
        <span>{t.hero.subtitle.slice(0, splitAt)}</span>{" "}<span ref={titleRef} className="rental-hero__accent" style={{ display: "inline-block" }}>{t.hero.subtitle.slice(splitAt).trimStart()}</span>
      </> : t.hero.subtitle}
        {/* Trait rouge animé : ancré 8 px sous la dernière ligne du titre, hors flux. */}
        <HeroLine restartKey={lineKey} titleRef={titleRef} />
      </h1>
    <div className="hero-slider__lower">
      {firstSlide && <p className="hero-slider__sub rental-hero__legacy-sub">{t.hero.sliderSub}</p>}
      {(firstSlide || familySlide) ? <div className="rental-hero__details">
        <p className="rental-hero__location"><MapPin size={13} aria-hidden="true" />{mobile.location}</p>
        <div className="rental-hero__price-row">
          <p>{mobile.from} <strong><bdi dir="ltr">300 {t.common.mad}</bdi></strong> <span>{mobile.perDay}</span></p>
          <span className="rental-hero__divider" aria-hidden="true" />
          <p className="rental-hero__no-card"><Check size={13} aria-hidden="true" />{mobile.noCard}</p>
        </div>
      </div> : <p className="hero-slider__sub">{t.hero.sliderSub}</p>}
      <div className="hero-slider__actions">
        <a href="#reservation" onClick={onReserve} className="btn-primary btn-primary--on-dark hero-slider__cta">
          {t.hero.ctaPrimary}<ArrowRight className="rtl-flip h-4 w-4" strokeWidth={2.4} aria-hidden="true" />
        </a>
        {(firstSlide || familySlide) && <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="rental-hero__whatsapp" aria-label={mobile.whatsappLabel}><WhatsAppGlyph className="h-6 w-6" /></a>}
        <Link href="/vehicules" className="hero-slider__link">{t.hero.ctaSecondary}<ArrowRight className="rtl-flip h-3.5 w-3.5" strokeWidth={2.2} aria-hidden="true" /></Link>
      </div>
    </div>
  </div>;
}
