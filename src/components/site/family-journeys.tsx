"use client";

import { useEffect, useMemo, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Briefcase, Gauge, Users } from "lucide-react";
import { SectionHeading } from "@/components/ui/section-heading";
import { useI18n } from "@/components/site/i18n-provider";
import { VehicleImage, statusLabelFrom } from "@/components/site/vehicle-card";
import { vehicleSlug } from "@/lib/utils";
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

const MOBILE_MOSAIC_PHOTO: Record<
  (typeof JOURNEY_CARDS)[number]["key"],
  { src: string; width: number; height: number }
> = {
  family: { src: "/images/famille-route-1080.webp", width: 720, height: 1280 },
  elegance: { src: "/vehicules/vehicules-elegance.webp", width: 800, height: 1067 },
  sensations: { src: "/vehicules/vehicules-sensations.webp", width: 735, height: 1103 },
};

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
  const ref = useRef<HTMLDivElement>(null);
  const passionRef = useRef<HTMLElement>(null);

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

  const hasFeatured = featured.length > 0;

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
  }, [hasFeatured]);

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
  }, [hasFeatured]);

  /* Sans véhicule éligible : toute la section disparaît — aucun espace
     vide, aucun bandeau orphelin. */
  if (!hasFeatured) return null;

  /* Photos de la mosaïque : uniquement des fichiers DÉJÀ présents dans le
     projet (aucun visuel inventé, aucune requête externe). */
  const MOSAIC_PHOTO: Record<(typeof JOURNEY_CARDS)[number]["key"], string> = {
    family: "/images/famille-route-1080.webp",
    elegance: "/images/voiture-du-mois/peugeot-208-exterieur.webp",
    sensations: "/images/hero-coming-soon-bmw-1280.webp",
  };

  return (
    <div ref={ref} className="family-block">
      {/* ============================================================
          4 · « VOTRE VOYAGE, NOTRE PASSION » — surface LIGHT
          Mosaïque : 1 grande tuile (En famille) + 2 petites côte à
          côte (Élégance, Sensations). Chaque tuile garde son lien et
          son texte d'origine.
          ============================================================ */}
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

      {/* ============================================================
          5 · « BIENTÔT DE RETOUR » — surface WARM
          Liste en lignes compactes : miniature carrée à gauche, nom et
          statut à droite, séparateurs fins. Mêmes véhicules, mêmes
          liens, même texte de retour prévu.
          ============================================================ */}
      <section className="back-soon" data-surface="warm" aria-labelledby="back-soon-title">
        <div className="home-shell">
          <SectionHeading
            id="back-soon-title"
            as="h3"
            eyebrow={fill(t.home.backSoonEyebrow, { count: String(featured.length) })}
            title={t.home.backSoonTitle}
            description={t.home.backSoonText}
          />

          <ul className="bs-list">
            {featured.map((vehicle) => {
              const name = `${vehicle.brand} ${vehicle.model}`;
              const slug = vehicleSlug(vehicle);
              const detailHref = slug
                ? `/vehicules/${slug}`
                : `/vehicules?categorie=${encodeURIComponent(vehicle.category?.name ?? "")}`;
              const rawReturnDate = getExpectedReturnRaw(vehicle);
              const formattedReturnDate = rawReturnDate
                ? formatDateShort(rawReturnDate as string, locale as any)
                : null;
              const returnLabel = formattedReturnDate
                ? fill(t.home.backSoonExpectedReturn, { date: formattedReturnDate })
                : null;
              return (
                <li key={vehicle.id} className="bs-row">
                  <Link
                    href={detailHref}
                    className="bs-row__link"
                    aria-label={`${t.common.seeDetails} — ${name}`}
                  >
                    <span className="bs-row__thumb">
                      <VehicleImage
                        vehicle={vehicle}
                        className="absolute inset-0"
                        sizes="96px"
                        quality={70}
                      />
                    </span>
                    <span className="bs-row__body">
                      <span className="bs-row__name">{name}</span>
                      <span className="bs-row__status" data-status={vehicle.status}>
                        <span className="bs-row__dot" aria-hidden="true" />
                        {statusLabelFrom(vehicle.status, t)}
                      </span>
                      {returnLabel ? <span className="bs-row__return">{returnLabel}</span> : null}
                    </span>
                    <span className="bs-row__arrow" aria-hidden="true">
                      <ArrowRight className="rtl-flip" size={18} strokeWidth={1.6} />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="family-foot">
            <p className="family-offer-pill">{t.home.offerPill}</p>
            <Link href="/vehicules" className="family-link">
              {t.home.allFleet}
              <ArrowRight className="rtl-flip" strokeWidth={1.8} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
