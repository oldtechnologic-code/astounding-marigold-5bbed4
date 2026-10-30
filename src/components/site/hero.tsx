"use client";

import { useEffect, useRef, type MouseEvent as ReactMouseEvent } from "react";
import { useI18n } from "@/components/site/i18n-provider";
import { HeroLayout } from "@/components/site/hero-slide-layout";
import { HeroMobileCompactBar } from "@/components/site/hero-booking-bar";
import { HeroScrollCue } from "@/components/site/hero-scroll-cue";

/** One static homepage scene: no carousel controls or slide switching; keep real booking actions live. */
export function HomepageHero() {
  const { t } = useI18n();
  const heroRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = heroRef.current;
    if (!section) return;

    let frame = 0;
    const syncScrollState = () => {
      frame = 0;
      if (window.scrollY > 8) section.dataset.scrolled = "true";
      else delete section.dataset.scrolled;
    };
    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(syncScrollState);
    };

    syncScrollState();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  const scrollToBooking = (event: ReactMouseEvent<HTMLAnchorElement>) => {
    const reservation = document.getElementById("reservation");
    if (!reservation) return;

    event.preventDefault();
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    reservation.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
      block: "start",
    });
    if (window.location.hash !== "#reservation") {
      window.history.pushState(null, "", "#reservation");
    }
  };

  return (
    <section
      ref={heroRef}
      className="hero-slider relative isolate overflow-hidden bg-[hsl(var(--hero-bg))] text-white"
      data-art-direction="cinematic"
      role="region"
      aria-labelledby="home-hero-title"
    >
      <div className="hero-slider__veil" aria-hidden="true" />
      <span className="hero-sentinel" data-hero-sentinel="" aria-hidden="true" />

      <HeroLayout
        titleId="home-hero-title"
        imageAlt={t.hero.slide1Alt}
        eyebrow={t.hero.eyebrow}
        supportingCopy={t.hero.sliderSub}
        location={t.hero.geo}
        titleLine1={t.hero.rentalSlide.title1}
        titleLine2={t.hero.rentalSlide.title2}
        primaryCta={{
          label: t.hero.ctaPrimary,
          href: "#reservation",
          onClick: scrollToBooking,
        }}
        mobileBookingSlot={<HeroMobileCompactBar />}
        scrollCue={<HeroScrollCue />}
      />
    </section>
  );
}
