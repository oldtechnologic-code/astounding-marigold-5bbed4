"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useI18n } from "@/components/site/i18n-provider";
import { formatMAD } from "@/lib/format";
import "./family-journeys.css";

/** Isolate the existing percentage for the local brand accent; preserve every word. */
function OfferPercent({ text }: { text: string }) {
  const m = text.match(/-?\d+\s?%/);
  if (!m || m.index === undefined) return <>{text}</>;
  return (
    <>
      {text.slice(0, m.index)}
      <span className="family-offer-percent">{m[0]}</span>
      {text.slice(m.index + m[0].length)}
    </>
  );
}

/** Flat chapter; the h3 accessible label names its aria-hidden animated words once. */
export function FamilyJourneys({ price: FLEET_FROM_PRICE }: { price: number }) {
  const { t, locale } = useI18n();
  const ref = useRef<HTMLElement>(null);
  const words = t.home.familyFleetTitle.split(/\s+/u);
  const detailDelay = (words.length - 1) * 70 + 700;
  useEffect(() => {
    const section = ref.current;
    if (!section || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && entry.intersectionRatio >= .1) {
        section.classList.add("is-revealed");
        observer.disconnect();
      }
    }, { threshold: .1, rootMargin: "0px 0px -10% 0px" });
    const card = section.querySelector(".family-card");
    if (card) observer.observe(card);
    return () => observer.disconnect();
  }, []);

  return (
    <section ref={ref} className="nos-vehicules family-journeys"
      style={{ "--detail-delay": `${detailDelay}ms` } as CSSProperties}>
      <div className="family-heading bg-background">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="family-heading__title arc-section-title fleet-head__title text-foreground">
            {t.home.familyJourneyHeading}
          </h2>
        </div>
      </div>
      <div className="family-card">
        <div className="family-photo">
          <div className="family-photo__parallax"><div className="family-photo__overscan">
            {/* eslint-disable-next-line @next/next/no-img-element -- existing responsive WebP assets */}
            <img src="/images/famille-route-1080.webp"
              srcSet="/images/famille-route-640.webp 640w, /images/famille-route-1080.webp 1080w, /images/famille-route.webp 1360w, /images/famille-route-1600.webp 1600w"
              sizes="(min-width: 1024px) 52vw, 100vw"
              alt={t.home.familyPhotoAlt} width={1360} height={752} loading="lazy" decoding="async" />
          </div></div>
        </div>
        <div className="family-copy">
            <div className="nos-vehicules__content min-w-0 max-w-xl">
              <h3 className="nos-vehicules__title mt-2.5" aria-label={t.home.familyFleetTitle}>
                <span aria-hidden="true">{words.map((word, index) => (
                  <span key={`${index}-${word}`}><span className="family-word"><span className="family-word__inner" style={{ "--word-delay": `${index * 70}ms` } as CSSProperties}>{word}</span></span>{index < words.length - 1 ? " " : null}</span>
                ))}</span>
              </h3>
              <p className="family-subtitle mt-3 max-w-md text-[15px] font-medium leading-relaxed">
                {t.home.vehiclesSubtitle}
              </p>
              <p className="family-price mt-5">
                <span>{t.common.from}</span>{" "}
                <strong className="nos-vehicules__price tnum"><bdi dir="ltr">{formatMAD(FLEET_FROM_PRICE, locale)}</bdi></strong>{" "}
                <span>{t.home.fleetCardPerDay}</span>
              </p>
              <Link href="/vehicules" className="fleet-section__all fleet-section__all-cta btn-secondary nos-vehicules__cta">
                  {t.home.allFleet}
                  <ArrowRight
                    className="rtl-flip h-4 w-4 shrink-0"
                    strokeWidth={2.2}
                    aria-hidden="true"
                  />
              </Link>
            </div>
          <div className="family-offer-motion">
            <p className="nos-vehicules__offer mt-6 sm:mt-8">
              <OfferPercent text={t.home.offerTitle} />{" "}
              <span className="family-offer-terms">{t.home.offerTerms}</span>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
