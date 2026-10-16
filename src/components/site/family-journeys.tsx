"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Eyebrow } from "@/components/site/eyebrow";
import { useI18n } from "@/components/site/i18n-provider";
import { formatMAD } from "@/lib/format";
import "./family-journeys.css";

/** Met en or le seul pourcentage (« -10 % », « 10% ») d'un texte, sans le modifier. */
function GoldPercent({ text }: { text: string }) {
  const m = text.match(/-?\d+\s?%/);
  if (!m || m.index === undefined) return <>{text}</>;
  return (
    <>
      {text.slice(0, m.index)}
      <span className="text-gold">{m[0]}</span>
      {text.slice(m.index + m[0].length)}
    </>
  );
}

/** Commercial markup recovered from 96b60ba^; only title and motion wrappers differ. */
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
            <div className="nos-vehicules__content min-w-0 max-w-xl">
              <Eyebrow tone="dark">{t.home.vehiclesEyebrow}</Eyebrow>
              <h2 className="nos-vehicules__title mt-2.5 text-white">
                <span className="family-title__accessible">{t.home.familyFleetTitle}</span>
                <span aria-hidden="true">{words.map((word, index) => (
                  <span key={`${index}-${word}`}><span className="family-word"><span className="family-word__inner" style={{ "--word-delay": `${index * 70}ms` } as CSSProperties}>{word}</span></span>{index < words.length - 1 ? " " : null}</span>
                ))}</span>
              </h2>
              <p className="mt-3 max-w-md text-[15px] font-medium leading-relaxed text-[#d1d1d1]">
                {t.home.vehiclesSubtitle}
              </p>
              {/* Prix d'appel : « 300 MAD » en Anton 44 px, or #C9A44C
                  (`--color-gold`) sur fond sombre.
                  « À partir de » et « / jour » en gris clair #d1d1d1. */}
              <p className="mt-5 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                <span className="text-[13px] font-semibold text-[#d1d1d1]">{t.common.from}</span>
                <span className="nos-vehicules__price tnum text-gold">
                  {formatMAD(FLEET_FROM_PRICE, locale)}
                </span>
                <span className="text-[13px] font-medium text-[#d1d1d1]">{t.home.fleetCardPerDay}</span>
              </p>
              {/* Bouton plein BLANC, texte encre (≥ 48 px) : plus aucun bouton
                  transparent posé sur la photo. */}
              <Link
                href="/vehicules"
                className="btn-primary nos-vehicules__cta group mt-6 w-full whitespace-nowrap sm:w-auto"
              >
                {t.home.allFleet}
                <ArrowRight
                  className="rtl-flip h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5"
                  strokeWidth={2.2}
                  aria-hidden="true"
                />
              </Link>
            </div>
          <div className="family-offer-motion">
            <p className="nos-vehicules__offer mt-6 rounded-2xl border px-4 py-3 text-center text-[13px] font-semibold leading-snug text-white sm:mt-8 sm:text-[14px]">
              <GoldPercent text={t.home.offerTitle} />{" "}
              <span className="font-medium text-white">{t.home.offerTerms}</span>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
