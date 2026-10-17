"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode, type MouseEvent } from "react";
import { ArrowRight, Check } from "lucide-react";
import { useI18n } from "./i18n-provider";
import { WhatsAppGlyph } from "./whatsapp-glyph";
import { fill } from "@/lib/messages";

const INTERVAL = 6000;
export type HeroMobileImage = { src: string; srcSet?: string; desktopSrcSet?: string; alt: string; width: number; height: number };
type SlideCopy = { chip: string; lead: string; accent: string; detail: ReactNode; href: string; label: string; whatsapp?: boolean };

/** All three slides share exactly the same slots, typography and controls. */
function HeroSlideLayout({ image, copy, index, active, count, trust, secondary, onReserve }: {
  image: HeroMobileImage; copy: SlideCopy; index: number; active: boolean; count: string;
  trust: string[]; secondary: string; onReserve: (event: MouseEvent<HTMLAnchorElement>) => void;
}) {
  const Heading = index === 0 ? "h1" : "h2";
  const { desktopSrcSet, ...imageProps } = image;
  return <article className={`hero-mobile__slide hero-mobile__slide--${index + 1}`} role="group" aria-roledescription="slide" aria-label={count} aria-hidden={!active} inert={!active}>
    <picture>
      {desktopSrcSet && <source media="(min-width: 640px)" srcSet={desktopSrcSet} sizes="100vw" />}
    {/* eslint-disable-next-line @next/next/no-img-element -- retain the existing responsive sources and LCP priority */}
    <img {...imageProps} sizes="100vw" loading={index === 0 ? "eager" : "lazy"} fetchPriority={index === 0 ? "high" : "low"} decoding="async" className="hero-mobile__image" />
    </picture>
    <div className="hero-mobile__shade" aria-hidden="true" />
    <p className="hero-mobile__chip">{copy.chip}</p>
    <div className="hero-mobile__copy">
      <Heading className="hero-mobile__title"><span>{copy.lead}</span><span>{copy.accent}</span></Heading>
      <div className="hero-mobile__detail">{copy.detail}</div>
      <a className="hero-mobile__primary" href={copy.href} onClick={copy.href === "#reservation" ? onReserve : undefined} target={copy.whatsapp ? "_blank" : undefined} rel={copy.whatsapp ? "noopener noreferrer" : undefined}>
        {copy.whatsapp && <WhatsAppGlyph className="h-5 w-5" />}{copy.label}{!copy.whatsapp && <ArrowRight size={20} className="rtl-flip" aria-hidden="true" />}
      </a>
      <Link className="hero-mobile__secondary" href="/vehicules">{secondary}</Link>
      <p className="hero-mobile__trust">{trust.join(" · ")}</p>
    </div>
  </article>;
}

export function HeroMobileCarousel({ images, notificationHref }: { images: HeroMobileImage[]; notificationHref: string }) {
  const { t, locale } = useI18n();
  const [index, setIndex] = useState(0);
  const [touching, setTouching] = useState(false);
  const [focused, setFocused] = useState(false);
  const [reduced, setReduced] = useState(true);
  const [visible, setVisible] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const track = useRef<HTMLDivElement>(null);
  const settleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const remaining = useRef(INTERVAL);
  const currentIndex = useRef(index);
  currentIndex.current = index;
  const pointerDown = useRef(false);
  const mobile = t.hero.mobileFirst;
  const copy = t.hero.mobileCarousel;
  // Reuse the actual family section strings, only adapting punctuation/case.
  const familySplit = t.home.familyFleetTitle.lastIndexOf(copy.familyAccent);
  const familyLead = familySplit >= 0 ? t.home.familyFleetTitle.slice(0, familySplit).trim() : t.home.familyFleetTitle;
  const titleSplit = locale === "ar" ? t.hero.subtitle.indexOf("،") + 1 : t.hero.subtitle.indexOf(".") + 1;
  const slides: SlideCopy[] = [
    { chip: mobile.location, lead: t.hero.subtitle.slice(0, titleSplit), accent: t.hero.subtitle.slice(titleSplit).trim(),
      detail: <div className="hero-mobile__price"><p>{mobile.from} <strong><bdi dir="ltr">300 {t.common.mad}</bdi></strong> {mobile.perDay}</p><p><Check size={14} aria-hidden="true" />{mobile.noCard}</p></div>, href: "#reservation", label: t.hero.ctaPrimary },
    { chip: t.home.offerTitle.replace(/[.。]$/, ""), lead: familyLead, accent: copy.familyAccent,
      detail: <><p>{t.home.vehiclesSubtitle}</p><p>{locale === "fr" ? t.home.offerTerms.replace("Offre", "offre") : t.home.offerTerms}</p></>, href: "#reservation", label: t.hero.ctaPrimary },
    { chip: t.hero.comingSoon.kicker, lead: copy.arrivalLead, accent: copy.arrivalAccent, detail: <p>{t.hero.comingSoon.text}</p>, href: notificationHref, label: t.hero.comingSoon.cta, whatsapp: true },
  ];

  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const phone = matchMedia("(max-width: 639px)");
    const sync = () => { setReduced(motion.matches); setEnabled(phone.matches); setVisible(!document.hidden); };
    sync(); motion.addEventListener("change", sync); phone.addEventListener("change", sync); document.addEventListener("visibilitychange", sync);
    return () => { motion.removeEventListener("change", sync); phone.removeEventListener("change", sync); document.removeEventListener("visibilitychange", sync); };
  }, []);
  const running = enabled && visible && !reduced && !touching && !focused;
  useEffect(() => { remaining.current = INTERVAL; }, [index]);
  useEffect(() => {
    if (!running) return;
    const start = performance.now();
    const timer = setTimeout(() => setIndex(i => (i + 1) % images.length), remaining.current);
    return () => { clearTimeout(timer); remaining.current = Math.max(0, remaining.current - (performance.now() - start)); };
  }, [running, index, images.length]);

  // Native scroll-snap: no pointer-distance emulation or third-party carousel.
  useEffect(() => {
    if (!enabled || !track.current) return;
    const node = track.current;
    const slide = node.children[index] as HTMLElement;
    node.scrollTo({ left: slide.offsetLeft - (node.children[0] as HTMLElement).offsetLeft, behavior: reduced ? "instant" : "smooth" });
  }, [index, enabled, reduced]);
  useEffect(() => () => { if (settleTimer.current) clearTimeout(settleTimer.current); }, []);
  const onScroll = useCallback(() => {
    setTouching(true);
    if (settleTimer.current) clearTimeout(settleTimer.current);
    settleTimer.current = setTimeout(() => {
      settleTimer.current = null;
      const node = track.current;
      if (!node) return;
      const bounds = node.getBoundingClientRect();
      const distances = Array.from(node.children, e => Math.abs(e.getBoundingClientRect().left - bounds.left));
      const nearest = distances.indexOf(Math.min(...distances));
      if (nearest !== currentIndex.current) setIndex(nearest);
      if (!pointerDown.current) setTouching(false);
    }, 180);
  }, []);
  const endTouch = () => { pointerDown.current = false; if (!settleTimer.current) setTouching(false); };
  const reserve = (event: MouseEvent<HTMLAnchorElement>) => {
    const form = document.getElementById("reservation");
    if (!form) return;
    event.preventDefault(); form.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    if (location.hash !== "#reservation") history.pushState(null, "", "#reservation");
  };
  return <section id="mobile-home-hero" className="hero-mobile" role="region" aria-roledescription="carousel" aria-label={t.a11y.heroImages}
    onFocus={() => setFocused(true)} onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false); }}>
    <div className="hero-mobile__pagination">
      <div className="hero-mobile__stories" role="group" aria-label={t.a11y.heroImages}>
        {images.map((image, i) => <button key={image.src} className="hero-mobile__story" type="button" aria-label={fill(t.a11y.heroImageN, { n: i + 1, total: images.length })} aria-pressed={i === index} onClick={() => setIndex(i)}>
          <span className="hero-mobile__progress-track"><span key={`${index}-${i}`} className="hero-mobile__progress" data-current={i === index} data-complete={i < index} style={{ "--story-duration": `${INTERVAL}ms`, animationPlayState: running ? "running" : "paused" } as CSSProperties} /></span>
        </button>)}
      </div>
      <span className="hero-mobile__counter" aria-hidden="true">{index + 1} / {images.length}</span>
    </div>
    <div ref={track} className="hero-mobile__track" onScroll={onScroll} onPointerDown={() => { pointerDown.current = true; setTouching(true); }} onPointerUp={endTouch} onPointerCancel={endTouch}>
      {images.map((image, i) => <HeroSlideLayout key={image.src} image={image} copy={slides[i]} index={i} active={index === i} count={`${i + 1} ${copy.of} ${images.length}`} trust={mobile.trust} secondary={t.hero.ctaSecondary} onReserve={reserve} />)}
    </div>
  </section>;
}
