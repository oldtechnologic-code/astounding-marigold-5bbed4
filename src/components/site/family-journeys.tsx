"use client";

import { useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Eyebrow } from "@/components/site/eyebrow";
import { useI18n } from "@/components/site/i18n-provider";
import { VehicleImage, statusLabelFrom } from "@/components/site/vehicle-card";
import { vehicleSlug } from "@/lib/utils";
import { PhotoCard } from "@/components/site/photo-card";
import { useLiveVehicles } from "@/components/site/use-live-vehicles";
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
  const { t } = useI18n();
  /* MÊME source que la page flotte : le hook relit l'API de lecture et
     remplace les statuts/photos venus du serveur — la grille suit la base
     sans déploiement. */
  const liveVehicles = useLiveVehicles(vehicles);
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

  /* QUATRE cartes photo, JAMAIS les « disponibles » (ils portent déjà
     toute la page) : seuls les statuts « En location » (rented) et
     « En maintenance » (maintenance) entrent dans la grille.
     Mélange équilibré : on alterne les deux listes pour que la grille ne
     montre pas quatre fois le même état quand les deux existent.
     Aucune date de retour ni horodatage n'est exposé côté public :
     l'ordre de la flotte (donc de la base) fait foi.
     Moins de 4 : on affiche ceux qui existent, la grille s'adapte.
     Aucun : la section entière est masquée (aucun espace vide). */
  const featured = useMemo(() => {
    const rented = liveVehicles.filter((v) => v.status === "rented");
    const maintenance = liveVehicles.filter((v) => v.status === "maintenance");
    const mixed: PublicVehicle[] = [];
    for (let i = 0; mixed.length < 4 && (i < rented.length || i < maintenance.length); i += 1) {
      if (i < rented.length) mixed.push(rented[i]);
      if (mixed.length < 4 && i < maintenance.length) mixed.push(maintenance[i]);
    }
    return mixed;
  }, [liveVehicles]);

  /* Sans véhicule éligible : toute la section disparaît — aucun espace
     vide, aucun bandeau orphelin. */
  if (featured.length === 0) return null;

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
            sizes="(min-width: 768px) 1280px, 100vw"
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

        {/* SOUS-EN-TÊTE « Bientôt de retour » : titre + compteur
            dynamique (nombre de cartes affichées), plus discret que le
            titre principal. Toute la section est déjà masquée quand
            aucune carte n'est éligible — le sous-en-tête suit. */}
        <div className="family-subhead">
          <div className="family-subhead__row">
            <h3 className="family-subhead__title">{t.home.backSoonTitle}</h3>
            <span className="family-subhead__count">
              {t.home.backSoonCount.replace("{count}", String(featured.length))}
            </span>
          </div>
          <p className="family-subhead__text">{t.home.backSoonText}</p>
        </div>

        {/* GRILLE 2 × 2 (mobile) / 4 colonnes (desktop) de cartes photo —
            EXACTEMENT la carte partagée de « Votre voyage commence ici »
            (mêmes classes `.arc-intent*`, mêmes rayons, ombres, ratio 4/5,
            mêmes effets de survol). Plus de carrousel, plus de prix :
            photo plein cadre, pastille de statut en haut à gauche, marque +
            modèle en bas à gauche, flèche en bas à droite. La carte mène à
            la fiche du véhicule ; sans fiche, à la flotte filtrée sur sa
            catégorie. Jamais de bouton de réservation ici. */}
        <ul className="arc-intents family-photos">
          {featured.map((vehicle) => {
            const name = `${vehicle.brand} ${vehicle.model}`;
            /* La fiche détail est résolue à la demande pour TOUT véhicule
               de la flotte (même source de données, route ISR) : le lien
               pointe donc toujours la fiche. Repli défensif — si jamais un
               slug ne pouvait pas être calculé — vers la flotte filtrée
               sur la catégorie du véhicule. */
            const slug = vehicleSlug(vehicle);
            const detailHref = slug
              ? `/vehicules/${slug}`
              : `/vehicules?categorie=${encodeURIComponent(vehicle.category?.name ?? "")}`;
            return (
              <li key={vehicle.id} className="arc-intents__cell">
                <PhotoCard
                  photo={
                    <div className="arc-intent__photo">
                      <VehicleImage
                        vehicle={vehicle}
                        className="absolute inset-0"
                        sizes="(max-width: 767px) 45vw, 22vw"
                        quality={74}
                      />
                    </div>
                  }
                  badge={
                    <span className="arc-intent__status" data-status={vehicle.status}>
                      <span className="arc-intent__status-dot" aria-hidden="true" />
                      {statusLabelFrom(vehicle.status, t)}
                    </span>
                  }
                  title={
                    <span className="family-card__title">
                      {name.toLocaleUpperCase("fr-FR")}
                    </span>
                  }
                  href={detailHref}
                  ariaLabel={`${t.common.seeDetails} — ${name}`}
                />
              </li>
            );
          })}
        </ul>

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
