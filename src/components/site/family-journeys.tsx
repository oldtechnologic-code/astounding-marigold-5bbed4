"use client";

import { useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import { ArrowDown, ArrowRight, Briefcase, Gauge, Users } from "lucide-react";
import { SectionHeading } from "@/components/ui/section-heading";
import { useI18n } from "@/components/site/i18n-provider";
import { VehicleImage, statusLabelFrom } from "@/components/site/vehicle-card";
import { vehicleSlug } from "@/lib/utils";
import { PhotoCard } from "@/components/site/photo-card";
import { useLiveVehicles } from "@/components/site/use-live-vehicles";
import type { PublicVehicle } from "@/lib/types";
import { fill } from "@/lib/messages";
import { formatDateShort } from "@/lib/format";
import "./family-journeys.css";

/**
 * TODO — Ligne « Retour prévu : [date] » sous le nom de chaque carte
 * (blanc 70 %, 13 px). Aucune date inventée : la ligne ne s'affiche que
 * si la donnée existe déjà sur le véhicule.
 *
 * Champ attendu (au choix, premier trouvé) :
 *   vehicle.expectedReturnDate | vehicle.availableFrom | vehicle.returnDate | vehicle.nextAvailableAt
 * Valeur : ISO 8601 (ex. "2026-10-28" ou "2026-10-28T10:00:00Z") ou Date.
 * Format d'affichage : JJ/MM/AAAA via formatDateShort(locale).
 *
 * → Fournisseur : ajouter l'un de ces champs à PublicVehicle (API publique / repo.ts -> SELECT)
 *   et le remplir depuis la réservation active (endDate) ou la maintenance prévue.
 *   Sans ce champ, les cartes restent sans ligne « Retour prévu ».
 */
const EXPECTED_RETURN_FIELDS_TODO = [
  "expectedReturnDate",
  "availableFrom",
  "returnDate",
  "nextAvailableAt",
] as const;

function getExpectedReturnRaw(vehicle: PublicVehicle): string | Date | null {
  const anyV = vehicle as unknown as Record<string, unknown>;
  for (const key of EXPECTED_RETURN_FIELDS_TODO) {
    const v = anyV[key];
    if (typeof v === "string" && v.trim()) return v;
    if (v instanceof Date) return v;
  }
  return null;
}

/**
 * SÉLECTEUR D'INTENTION — trois cartes compactes sous la photo du chapitre
 * véhicules. Aide à choisir selon le voyage (famille / affaires / plaisir)
 * sans répéter les informations des sections aéroport, WhatsApp et prix.
 *
 * CIBLE COMMERCIALE (modèles cités par le brief) :
 *   · famille    → Kia (Sportage) et Tiguan ;
 *   · élégance   → Mercedes Classe C ;
 *   · sensations → BMW M5.
 *
 * ⚠ ÉTAT RÉEL DE LA FLOTTE (src/lib/seed.ts) : Kia Sportage, Hyundai Tucson,
 *   Mercedes Classe C et BMW Série 3 sont présents ; **Tiguan** et **M5** ne
 *   le sont PAS. Aucun lien ne pointe donc vers un modèle inexistant : chaque
 *   carte ouvre le CATALOGUE filtré sur la catégorie qui porte ces modèles
 *   (SUV / Premium). Le jour où Tiguan et M5 rejoignent la flotte, ils
 *   apparaissent d'eux-mêmes dans le filtre — rien à changer ici.
 */
const JOURNEY_CARDS = [
  { key: "family", href: "/vehicules?categorie=SUV", Icon: Users },
  { key: "elegance", href: "/vehicules?categorie=Premium", Icon: Briefcase },
  { key: "sensations", href: "/vehicules?categorie=Premium", Icon: Gauge },
] as const;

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
     « Retour prévu : [date] » ne s'affiche que si la donnée existe déjà
     sur le véhicule (voir TODO en tête de fichier) — aucune date inventée.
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
        {/* En-tête de section — composant unique `SectionHeading` :
            eyebrow encadré de deux filets, titre et sous-titre empilés
            et centrés. */}
        <SectionHeading
          id="family-journey-title"
          eyebrow={t.home.vehiclesEyebrow}
          title={t.home.familyJourneyHeading}
          description={t.home.journeyPickerSubtitle}
        />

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

        {/* SÉLECTEUR D'INTENTION — 3 cartes compactes, une colonne en
            téléphone / trois en desktop. Chaque carte mène au catalogue
            filtré sur sa catégorie (aucun modèle inventé : voir
            JOURNEY_CARDS). Le bouton doré, lui, défile vers la roue de
            véhicules de la section suivante (#showroom). */}
        <ul className="family-picker">
          {JOURNEY_CARDS.map(({ key, href, Icon }) => {
            const card = t.home.journeyCards[key];
            return (
              <li key={key} className="family-picker__cell">
                <Link href={href} className="family-picker__card">
                  <span className="family-picker__icon" aria-hidden="true">
                    <Icon size={20} strokeWidth={1.8} />
                  </span>
                  <span className="family-picker__body">
                    <span className="family-picker__title">{card.title}</span>
                    <span className="family-picker__text">{card.text}</span>
                  </span>
                  <ArrowRight
                    className="family-picker__arrow rtl-flip"
                    size={16}
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />
                </Link>
              </li>
            );
          })}
        </ul>
        <p className="family-picker__cta">
          <Link href="#showroom" className="btn-primary family-picker__button">
            {t.home.journeyCta}
            <ArrowDown size={16} strokeWidth={1.8} aria-hidden="true" />
          </Link>
        </p>

        {/* SOUS-EN-TÊTE « Bientôt de retour » — EN-TÊTE REWORK :
            eyebrow filet rouge-or (même Eyebrow que le catalogue « 7 VÉHICULES · DÈS 300 MAD / JOUR »),
            nombre dynamique DANS l'eyebrow → le compteur à droite du titre disparaît ;
            titre en condensée (Barlow Condensed), même échelle que les autres H2, noir ;
            sous-titre sur UNE ligne, noir 60 %. */}
        <div className="family-subhead">
          <SectionHeading
            as="h3"
            eyebrow={fill(t.home.backSoonEyebrow, { count: String(featured.length) })}
            title={t.home.backSoonTitle}
            description={t.home.backSoonText}
          />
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
            // Ligne « Retour prévu : [date] » — blanche 70 %, 13 px, sous le nom.
            // N'affiche rien si la donnée n'existe pas (voir TODO en tête de fichier).
            const rawReturnDate = getExpectedReturnRaw(vehicle);
            const formattedReturnDate = rawReturnDate ? formatDateShort(rawReturnDate as string, locale as any) : null;
            const returnLabel = formattedReturnDate
              ? fill(t.home.backSoonExpectedReturn, { date: formattedReturnDate })
              : null;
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
                    <span className="family-card__names">
                      <span className="family-card__title">{name.toLocaleUpperCase("fr-FR")}</span>
                      {returnLabel ? <span className="family-card__return">{returnLabel}</span> : null}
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
