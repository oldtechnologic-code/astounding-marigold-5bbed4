"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Briefcase, Gauge, Users } from "lucide-react";
import { SectionHeading } from "@/components/ui/section-heading";
import { useI18n } from "@/components/site/i18n-provider";
import type { PublicVehicle } from "@/lib/types";
import "./family-journeys.css";

/**
 * SÉLECTEUR D'INTENTION — trois cartes compactes sous la photo du chapitre
 * véhicules. Aide à choisir selon le voyage (famille / affaires / plaisir)
 * sans répéter les informations des sections aéroport, WhatsApp et prix.
 */
const JOURNEY_CARDS = [
  { key: "family", href: "/vehicules?categorie=SUV", Icon: Users },
  { key: "elegance", href: "/vehicules?categorie=Premium", Icon: Briefcase },
  { key: "sensations", href: "/vehicules?categorie=Premium", Icon: Gauge },
] as const;

const MOBILE_MOSAIC_PHOTO: Record<
  (typeof JOURNEY_CARDS)[number]["key"],
  { src: string; width: number; height: number }
> = {
  family: { src: "/images/famille-route-1080.webp", width: 720, height: 1280 },
  elegance: { src: "/vehicules/vehicules-elegance.webp", width: 800, height: 1067 },
  sensations: { src: "/vehicules/vehicules-sensations.webp", width: 735, height: 1103 },
};

const MOSAIC_PHOTO: Record<(typeof JOURNEY_CARDS)[number]["key"], string> = {
  family: "/images/famille-route-1080.webp",
  elegance: "/images/voiture-du-mois/peugeot-208-exterieur.webp",
  sensations: "/images/hero-coming-soon-bmw-1280.webp",
};

/**
 * Chapitre « Votre voyage, notre passion. »
 */
export function FamilyJourneys({
  price: _price,
  vehicles: _vehicles = [],
}: {
  /** Tarif journalier minimum de la flotte (conservé pour compatibilité). */
  price?: number | null;
  vehicles?: PublicVehicle[];
}) {
  const { t } = useI18n();
  const passionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const passion = passionRef.current;
    if (!passion) return;
    const head = passion.querySelector<HTMLElement>(".arc-section-head");
    const cells = Array.from(passion.querySelectorAll<HTMLElement>(".fj-mosaic__cell"));
    const targets = [head, ...cells].filter((el): el is HTMLElement => Boolean(el));
    if (targets.length === 0) return;

    if (typeof IntersectionObserver === "undefined") {
      passion.classList.add("is-revealed");
      for (const target of targets) target.classList.add("is-revealed");
      return;
    }

    const isMobile =
      typeof window !== "undefined" && window.matchMedia("(max-width: 767.98px)").matches;

    if (isMobile) {
      const observers: IntersectionObserver[] = [];
      if (head && !head.classList.contains("is-revealed")) {
        const headObserver = new IntersectionObserver(
          (entries) => {
            for (const entry of entries) {
              if (!entry.isIntersecting) continue;
              head.classList.add("is-revealed");
              passion.classList.add("is-revealed");
              headObserver.unobserve(head);
            }
          },
          { threshold: 0.15, rootMargin: "0px 0px -10% 0px" },
        );
        headObserver.observe(head);
        observers.push(headObserver);
      }
      if (cells.length > 0) {
        const cellObserver = new IntersectionObserver(
          (entries) => {
            let cellBatchIndex = 0;
            for (const entry of entries) {
              if (!entry.isIntersecting) continue;
              const cell = entry.target as HTMLElement;
              cell.style.setProperty("--passion-cell-d", `${cellBatchIndex * 90}ms`);
              cell.classList.add("is-revealed");
              cellBatchIndex += 1;
              cellObserver.unobserve(cell);
            }
          },
          { threshold: 0.25 },
        );
        for (const cell of cells) {
          if (!cell.classList.contains("is-revealed")) {
            cellObserver.observe(cell);
          }
        }
        observers.push(cellObserver);
      }
      return () => {
        for (const obs of observers) obs.disconnect();
      };
    }

    const observer = new IntersectionObserver(
      (entries) => {
        let headInBatch = false;
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          if (entry.target === head) {
            headInBatch = true;
            head.classList.add("is-revealed");
            passion.classList.add("is-revealed");
            observer.unobserve(head);
          }
        }
        let cellBatchIndex = 0;
        for (const entry of entries) {
          if (!entry.isIntersecting || entry.target === head) continue;
          const cell = entry.target as HTMLElement;
          const delayMs = (headInBatch ? 260 : 0) + cellBatchIndex * 130;
          cell.style.setProperty("--passion-cell-d", `${delayMs}ms`);
          cell.classList.add("is-revealed");
          cellBatchIndex += 1;
          observer.unobserve(cell);
        }
      },
      { threshold: 0.15, rootMargin: "0px 0px -10% 0px" },
    );

    for (const target of targets) {
      if (!target.classList.contains("is-revealed")) {
        observer.observe(target);
      }
    }
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={passionRef}
      className="family-journeys home-passion"
      data-surface="light"
      aria-labelledby="family-journey-title"
    >
      <div className="home-shell">
        <SectionHeading
          id="family-journey-title"
          eyebrow={t.home.vehiclesEyebrow}
          title={t.home.familyJourneyHeading}
          description={t.home.journeyPickerSubtitle}
        />

        <ul className="fj-mosaic">
          {JOURNEY_CARDS.map(({ key, href, Icon }, index) => {
            const card = t.home.journeyCards[key];
            const desktopText = "desktopText" in card ? card.desktopText : undefined;
            const mobilePhoto = MOBILE_MOSAIC_PHOTO[key];
            const isLead = index === 0;
            return (
              <li key={key} className={isLead ? "fj-mosaic__cell fj-mosaic__cell--lead" : "fj-mosaic__cell"}>
                <Link href={href} className="fj-tile" data-card={key}>
                  <Image
                    src={MOSAIC_PHOTO[key]}
                    alt=""
                    fill
                    sizes={isLead ? "(min-width: 1024px) 780px, 100vw" : "(min-width: 1024px) 380px, 50vw"}
                    quality={74}
                    loading="lazy"
                    className="fj-tile__img fj-tile__img--desktop"
                  />
                  <span className="fj-tile__media" aria-hidden="true">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={mobilePhoto.src}
                      alt=""
                      width={mobilePhoto.width}
                      height={mobilePhoto.height}
                      loading="lazy"
                      decoding="async"
                      className="fj-tile__img fj-tile__img--mobile"
                    />
                  </span>
                  <span className="fj-tile__scrim" aria-hidden="true" />
                  <span className="fj-tile__copy">
                    <span className="fj-tile__kicker">
                      <Icon size={16} strokeWidth={1.8} aria-hidden="true" />
                      {card.title}
                    </span>
                    {isLead ? (
                      <>
                        <span className="fj-tile__title">{t.home.familyFleetTitle}</span>
                        <span className="fj-tile__text">{card.text}</span>
                        <span className="fj-tile__note">{t.home.vehiclesSubtitle}</span>
                      </>
                    ) : desktopText ? (
                      <>
                        <span className="fj-tile__text fj-tile__text--mobile">{card.text}</span>
                        <span className="fj-tile__text fj-tile__text--desktop">{desktopText}</span>
                      </>
                    ) : (
                      <span className="fj-tile__text">{card.text}</span>
                    )}
                  </span>
                  <span className="fj-tile__arrow" aria-hidden="true">
                    <ArrowRight className="rtl-flip" size={18} strokeWidth={1.8} />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
