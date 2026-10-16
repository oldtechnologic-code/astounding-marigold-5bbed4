"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { useI18n } from "@/components/site/i18n-provider";
import "./family-journeys.css";

/** A chapter break, not another product. Text remains server-rendered. */
export function FamilyJourneys() {
  const { t } = useI18n();
  const ref = useRef<HTMLElement>(null);
  const words = t.home.familyJourneyTitle.split(/\s+/u);
  useEffect(() => {
    const section = ref.current;
    if (!section || !window.IntersectionObserver ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && entry.intersectionRatio >= .3) {
        section.classList.add("is-revealed");
        observer.disconnect();
      }
    }, { threshold: .3 });
    // Observe the transition itself: the road draws before the photo arrives.
    const road = section.querySelector(".family-road");
    if (road) observer.observe(road);
    return () => observer.disconnect();
  }, []);

  return (
    <section ref={ref} className="nos-vehicules family-journeys"
      style={{ "--subtitle-delay": `${650 + (words.length - 1) * 70 + 700}ms` } as CSSProperties}>
      <div className="family-road" aria-hidden="true"><span /></div>
      <div className="family-card">
        <div className="family-photo">
          <div className="family-photo__parallax"><div className="family-photo__overscan">
            {/* eslint-disable-next-line @next/next/no-img-element -- existing responsive WebP assets */}
            <img src="/images/famille-route-1080.webp"
              srcSet="/images/famille-route-640.webp 640w, /images/famille-route-1080.webp 1080w, /images/famille-route.webp 1360w, /images/famille-route-1600.webp 1600w"
              sizes="100vw"
              alt="" width={1360} height={752} loading="lazy" decoding="async" />
          </div></div>
        </div>
        <span className="family-scrim" aria-hidden="true" />
        <div className="family-copy">
          <p className="family-eyebrow">{t.home.vehiclesEyebrow}</p>
          <h2 className="family-title">
            <span className="family-title__accessible">{t.home.familyJourneyTitle}</span>
            <span aria-hidden="true">{words.map((word, index) => (
              <span key={`${index}-${word}`}>
                <span className="family-word"><span className="family-word__inner"
                  style={{ "--word-delay": `${650 + index * 70}ms` } as CSSProperties}>{word}</span></span>
                {index < words.length - 1 ? " " : null}
              </span>
            ))}</span>
          </h2>
          <p className="family-sub">{t.home.familyJourneySubtitle}</p>
        </div>
      </div>
    </section>
  );
}
