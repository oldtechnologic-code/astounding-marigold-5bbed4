"use client";

import { useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Eyebrow } from "@/components/site/eyebrow";
import { useI18n } from "@/components/site/i18n-provider";
import { VehicleImage } from "@/components/site/vehicle-card";
import { formatMAD } from "@/lib/format";
import { specLabels } from "@/lib/vehicle-labels";
import { vehicleSlug } from "@/lib/utils";
import type { PublicVehicle } from "@/lib/types";
import "./family-journeys.css";

/**
 * Chapitre « Votre voyage, notre passion. »
 *
 * Refonte premium / minimale : plus de bloc noir, plus de prix doré
 * géant, plus d'encadré promo à contour doré. La photo de famille est
 * réduite à un BANDEAU (texte posé sur l'image, dégradé léger), suivi
 * d'une VRAIE liste de véhicules (photo, nom, catégorie, « dès X MAD /
 * jour ») issue de la flotte réelle, puis d'une pastille promo discrète
 * et d'un seul lien secondaire.
 *
 * Données : `vehicles` vient de la flotte (lib/repo → SignatureSection).
 * Aucun nom, aucune photo, aucun prix n'est écrit en dur ici.
 */
export function FamilyJourneys({
  price,
  vehicles = [],
}: {
  /** Tarif journalier minimum de la flotte (conservé pour compatibilité). */
  price: number | null;
  vehicles?: PublicVehicle[];
}) {
  const { t, locale } = useI18n();
  const labels = specLabels(locale);
  const ref = useRef<HTMLElement>(null);

  /* Apparition à l'entrée dans le viewport (même principe que le reste
     du site) : la classe `is-revealed` déclenche les fondus du CSS. */
  useEffect(() => {
    const section = ref.current;
    if (!section || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && entry.intersectionRatio >= 0.1) {
        section.classList.add("is-revealed");
        observer.disconnect();
      }
    }, { threshold: 0.1, rootMargin: "0px 0px -10% 0px" });
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  /* Trois véhicules : les disponibles d'abord, puis par prix croissant.
     Un véhicule sans tarif journalier lisible reste affiché (placeholder
     « — » dans la carte), conformément à la règle « jamais d'invention ». */
  const featured = useMemo(() => {
    const score = (vehicle: PublicVehicle) => (vehicle.status === "available" ? 0 : 1);
    return [...vehicles]
      .sort((a, b) => score(a) - score(b) || (a.category?.basePriceDay ?? 0) - (b.category?.basePriceDay ?? 0))
      .slice(0, 3);
  }, [vehicles]);

  return (
    <section ref={ref} className="family-journeys" aria-labelledby="family-journey-title">
      <div className="family-shell">
        {/* En-tête de section : même surtitre et même H2 que « Notre flotte »
            et « Voiture du mois » (Eyebrow + `.arc-section-title`). */}
        <div className="family-heading">
          <Eyebrow className="family-heading__eyebrow">{t.home.vehiclesEyebrow}</Eyebrow>
          <h2 id="family-journey-title" className="family-heading__title arc-section-title fleet-head__title">
            {t.home.familyJourneyHeading}
          </h2>
        </div>

        {/* BANDEAU photo (plus de carte noire) : un seul titre et une seule
            ligne de sous-titre, directement sur l'image, sous un dégradé
            léger qui laisse voir la photo. */}
        <div className="family-banner">
          {/* WebP déjà présent dans le projet, en srcSet : le navigateur
              choisit la définition utile. Dimensions déclarées + ratio CSS
              fixes : aucun saut de mise en page. */}
          {/* eslint-disable-next-line @next/next/no-img-element -- existing responsive WebP assets */}
          <img
            className="family-banner__photo"
            src="/images/famille-route-1080.webp"
            srcSet="/images/famille-route-640.webp 640w, /images/famille-route-1080.webp 1080w, /images/famille-route.webp 1360w, /images/famille-route-1600.webp 1600w"
            sizes="(min-width: 960px) 896px, 100vw"
            alt={t.home.familyPhotoAlt}
            width={1600}
            height={885}
            loading="lazy"
            decoding="async"
          />
          <span className="family-banner__veil" aria-hidden="true" />
          <div className="family-banner__copy">
            <h3 className="family-banner__title">{t.home.familyFleetTitle}</h3>
            <p className="family-banner__subtitle">{t.home.vehiclesSubtitle}</p>
          </div>
        </div>

        {/* LISTE DES VÉHICULES — photo, nom, catégorie, « dès X MAD / jour ».
            Chaque carte mène à la fiche du véhicule (même lien que la flotte). */}
        {featured.length > 0 ? (
          <ul className="family-fleet">
            {featured.map((vehicle) => {
              const name = `${vehicle.brand} ${vehicle.model}`;
              const dayPrice = vehicle.category?.basePriceDay ?? null;
              return (
                <li key={vehicle.id} className="family-fleet__item">
                  <Link
                    href={`/vehicules/${vehicleSlug(vehicle)}`}
                    className="family-vehicle"
                    aria-label={`${t.common.seeDetails} — ${name}`}
                  >
                    <VehicleImage
                      vehicle={vehicle}
                      className="family-vehicle__media"
                      sizes="(max-width: 767px) 72vw, (max-width: 1024px) 45vw, 288px"
                      quality={74}
                    />
                    <span className="family-vehicle__body">
                      <span className="family-vehicle__name">{name}</span>
                      <span className="family-vehicle__category">
                        {labels.category(vehicle.category?.name ?? "")}
                      </span>
                      <span className="family-vehicle__price">
                        {dayPrice !== null ? (
                          <>
                            <span className="family-vehicle__from">{t.common.from}</span>{" "}
                            <strong className="tnum">{formatMAD(dayPrice, locale)}</strong>{" "}
                            <span className="family-vehicle__unit">{t.home.fleetCardPerDay}</span>
                          </>
                        ) : (
                          <span className="family-vehicle__from" aria-hidden="true">—</span>
                        )}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="family-fleet__empty">{t.common.noVehicle}</p>
        )}

        {/* Pastille promo discrète + UN SEUL lien secondaire. */}
        <div className="family-foot">
          <p className="family-offer-pill">{t.home.offerPill}</p>
          <Link href="/vehicules" className="family-link">
            {t.home.allFleet}
            <ArrowRight className="rtl-flip" strokeWidth={1.8} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
