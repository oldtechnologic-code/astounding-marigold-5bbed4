"use client";

import type { ComponentType, CSSProperties, KeyboardEvent as ReactKeyboardEvent, ReactNode } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { FamilyJourneys } from "@/components/site/family-journeys";
import "./atouts-mobile.css";
import Image from "next/image";
// Bannière promotionnelle « Réservez en 3 étapes, en 2 minutes » — fichiers copies
// en permanence dans le site (public/banners/), INDÉPENDANTS des photos de
// véhicules lues en base : supprimer ou remplacer la photo d'un véhicule
// (ex. la BMW Série 3) n'a aucun effet sur cette bannière.
// LA PHOTO : coucher de soleil sur l'esplanade de la Tour Hassan, à Rabat —
// un SUV bordeaux (même teinte que la charte) et une main qui tient un
// téléphone dont l'écran PORTE le parcours : l'accroche « 2 minutes » et
// les trois étapes, dans la langue du visiteur. Deux variants du fond
// (FR / AR) sont donc importés : l'écran fait partie du contenu traduit,
// pas du décor (voir `promo.screenClaim*` dans lib/messages.ts).
import promoBannerBg from "@public/banners/reservations-bg.jpg";
import promoBannerBgAr from "@public/banners/reservations-bg-ar.jpg";
import promoBannerBgEn from "@public/banners/reservations-bg-en.jpg";
// Logo de l'agence, posé en HTML sur la carte (jamais cuit dans la photo) :
// net à toute résolution, et repositionnable sans régénérer l'image.
import brandLogo from "@public/brand/logo-ahmed-red-cars-CA0215-framed.png";
// Photo officielle de la flotte 2026 (section « Nos véhicules ») : les cinq
// véhicules de l'agence — Opel Corsa grise, Peugeot noire, Peugeot grise,
// Seat grise et Volkswagen T-Roc — plaques floutées à la source, AUCUN
// texte ni logo incrusté (les textes de la photo sont posés en HTML).
// Pour changer de photo : remplacer ce fichier ou pointer vers un autre.
import {
  Armchair,
  ArrowRight,
  ArrowUpRight,
  Briefcase,
  Building2,
  Plane,
  Landmark,
  Waves,
  Mountain,
  Car,
  ChevronDown,
  CarFront,
  Check,
  Clock,
  Crown,
  Fuel,
  Gem,
  FileText,
  Handshake,
  Headset,
  ListChecks,
  Luggage,
  Mail,
  MapPin,
  Package,
  Phone,
  PhoneCall,
  Route,
  ShieldCheck,
  SprayCan,
  Sparkles,
  Truck,
  User,
  Users,
  UsersRound,
  Wallet,
  Zap,
} from "lucide-react";
import { advantages } from "@/lib/content";
import { PickupSelector } from "@/components/site/pickup-selector";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/components/site/i18n-provider";
import { VehicleCard, VehicleImage, FUEL_LABEL, specLabels } from "@/components/site/vehicle-card";
import { vehicleSlug } from "@/lib/utils";
import { requestPickupPreset } from "@/lib/pickup-intent";
import { airportTranslations } from "@/data/airports";
import { localizedPath } from "@/lib/i18n-routing";
import { configuredTelNumber, configuredWhatsAppDigits } from "@/lib/contact-links";
import type { Agency, PublicVehicle } from "@/lib/types";
import { WhatsAppGlyph } from "@/components/site/whatsapp-glyph";
import { getBrandEmblem, type ResolvedBrandEmblem } from "@/components/site/brand-emblem";
import { useLiveVehicles } from "@/components/site/use-live-vehicles";
import { HomepageHero } from "@/components/site/hero";
import {
  HeroBookingSheet,
  HeroDesktopBookingBar,
} from "@/components/site/hero-booking-bar";
import { PhotoCard } from "@/components/site/photo-card";
import { Reveal, stagger } from "@/components/site/reveal";
// Stepper horizontal interactif de la section « Réservez en 3 étapes ».
import { ProcessStepper } from "@/components/site/process-stepper";
import { Eyebrow } from "@/components/site/eyebrow";
import { SectionHeading } from "@/components/ui/section-heading";
import { BrandEmblem } from "@/components/site/brand-emblem";
import { TestimonialSwitcher } from "@/components/site/testimonial-switcher";
import { FleetFocusCarousel, FleetHead, type FleetHeadProps } from "@/components/site/fleet-focus-carousel";
import { FaqAccordion } from "@/components/site/faq-accordion";
// Carte repliable partagée : carte de devis (Espace Pro) et configurateur.
import { CollapsibleCard } from "@/components/site/collapsible-card";
import { BRAND_SIGNATURE } from "@/components/ui/brand-signature";
import { BrandNameText } from "@/components/ui/brand-name";
import { isVehicleBookable } from "@/lib/vehicle-status";
import { formatMAD, formatNumber } from "@/lib/format";
import { fill } from "@/lib/messages";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";

function categoryIcon(name: string): LucideIcon {
  const key = name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  if (key.includes("econom") || key.includes("اقتصاد")) return Fuel;
  if (key.includes("citadin") || key.includes("مدين")) return CarFront;
  if (key.includes("berline") || key.includes("سيدان")) return Car;
  if (key.includes("util") || key.includes("نفع")) return Package;
  if (key.includes("premium") || key.includes("فاخر")) return Crown;
  if (key.includes("suv")) return Truck;
  return Car;
}

/**
 * SIGNATURE DE MARQUE — le nom public reste toujours « Ahmed Red Cars ».
 * Cette forme-ci est un TIMBRE typographique : elle se lit d'un coup
 * d'œil tout en conservant l'orthographe officielle.
 *
 * Sur la page d'accueil, la marque s'écrit dans DEUX registres, et deux
 * seulement — jamais l'un à la place de l'autre :
 *   · SUR FOND SOMBRE (le verrou empilé ci-dessous, `.sig-lockup--night`) :
 *     dans le hero, entre le titre et le filet de signature, et en tête du
 *     carton de l'affiche de flotte, section « Signature ». Le bordeaux de
 *     la charte n'y donnerait que 1,18:1 : c'est `--color-red-photo` qui
 *     écrit — la même teinte, montée en clarté ;
 *   · SUR FOND CLAIR (la ligne, `BrandSignatureLine`) : le titre de la
 *     section « Signature » et le pied de page, au rouge de la charte.
 * Partout ailleurs, la marque garde sa forme commerciale.
 *
 * LE TIMBRE EMPILÉ lui-même : deux lignes, jamais plus.
 *   — le NOM en rouge signature, semi-gras, légèrement plus grand ;
 *   — la DEVISE en blanc/ivoire, plus légère, en dessous.
 *
 * Ni halo, ni dégradé : c'est un verrou typographique, pas un effet.
 * L'interlettre (1,5 à 2 px) est la seule ornementation, et elle sert la
 * lisibilité du nom en capitales. La seule ombre est celle du variant
 * `night`, posée pour tenir le contraste sur la photographie — pas pour
 * décorer (voir `.sig-lockup--night` dans `globals.css`).
 *
 * LE ROUGE S'ACCORDE AU FOND — c'est la seule chose qui bouge, et elle
 * est décrite dans `.sig-lockup` (`globals.css`). Sur photographie comme
 * sur le carton d'encre, le bordeaux de la charte (`--color-red`) ne
 * donnerait que 1,18:1 : c'est `--color-red-photo` qui écrit. Ce n'est
 * pas une autre couleur — c'est le rouge du thème à sa teinte exacte
 * (20,2° contre 20,3° en OKLCH), simplement monté en clarté jusqu'à
 * 5,39:1 sur l'encre. Le nom porte donc le rouge du site sur les deux
 * fonds ; seule sa clarté s'adapte — `night` le déclare.
 *
 * La devise est traduite (`t.hero.tagline`) : le nom, lui, ne l'est pas.
 */
function BrandSignature({
  align = "center",
  night = false,
  className,
  style,
}: {
  align?: "center" | "start";
  /** Fond sombre (photographie, carton d'encre) : rouge levé + ivoire. */
  night?: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  const { t } = useI18n();
  return (
    <span
      className={cn(
        "sig-lockup",
        align === "start" && "sig-lockup--start",
        night && "sig-lockup--night",
        className,
      )}
      style={style}
    >
      <span className="sig-lockup__brand" dir="ltr">
        <BrandNameText name={BRAND_SIGNATURE} brandClassName={night ? "text-brand-night" : "text-brand"} />
      </span>
      <span className="sig-lockup__tagline">— {t.hero.tagline}</span>
    </span>
  );
}

// ============================================================
// HERO — PREMIUM AUTOMOTIVE, COMPOSITION ASYMÉTRIQUE
// Photographie « corniche dorée » : un SUV gris perle garé sur la
// corniche de Rabat-Salé au coucher du soleil, kasbah blanche et
// palmiers en arrière-plan — le véhicule occupe le tiers droit,
// le ciel océanique laisse une réserve naturelle pour le texte.
// Mobile-first : composition portrait (3:4) sur mobile (véhicule en
// bas, texte sur le ciel), composition paysage (16:9) à partir de lg
// (contenu à gauche sur le ciel, véhicule dominant à droite).
// En arabe (RTL), la photographie est MIROITÉE à partir de lg
// (globals.css) : le véhicule passe à gauche, le texte se cale à
// droite — la hiérarchie de lecture reste identique.
//
// DEPUIS LA REFONTE « double fond » : DEUX photographies du même
// univers (même heure dorée, même étalonnage, même réserve de ciel)
// alternent en fondu enchaîné lent — visuel 01 « corniche dorée »
// (la photographie historique, inchangée), visuel 02 « route
// côtière ». Le contenu du héros, lui, ne joue son entrée QU'UNE
// FOIS : seul le fond change ensuite (voir hero-backdrop.tsx).
//
// La photographie est PERMANENTE, et cela repose sur TROIS
// garanties qui ne dépendent ni l'une ni l'autre du même mécanisme :
//   1. art direction par `<picture>` — un seul fichier par format ;
//   2. `background-image` peint sur le conteneur (globals.css) : même
//      si l'optimiseur d'images ou la balise <img> sont indisponibles,
//      le fond reste une photo ;
//   3. fond opaque `--ink-warm-2` sous la photo : jamais de trou blanc.
// Le voile directionnel (globals.css) n'assombrit que le côté du
// texte : le véhicule et la kasbah gardent toute leur lumière.
// ============================================================
/* Les deux photographies, l'art direction `<picture>`, le fondu
   enchaîné et l'indicateur vivent dans `HeroBackdrop` — un composant
   STRICTEMENT interne au héros (src/components/site/hero-backdrop.tsx).
   Ne rien importer d'autre ici : le contenu du héros ne doit jamais
   remonter de rendu quand le fond change. */

/**
 * HÉROS d'accueil — carrousel de trois slides (voir hero.tsx et
 * hero-carousel.tsx) : photo plein cadre, titre éditorial, carte blanche
 * de réservation, WhatsApp et indicateurs de progression.
 */
export function Hero() {
  return <HomepageHero />;
}

// ============================================================
// RÉSERVATION RAPIDE — carte intégrée au héros.
// La carte de réservation flotte sur la partie basse du héros,
// sans séparation visuelle. Elle appartient visuellement au héros,
// pas à une section indépendante. Sous le héros, le fond est le
// blanc unique du site (même jeton que les sections suivantes) :
// la carte s'en détache par son ombre et son filet de 1 px.
// ============================================================
export function QuickBooking() {
  return (
    <>
      <section
        id="reservation"
        data-booking-card=""
        className="hbb-section arc-scroll-anchor"
        data-surface="light"
      >
        <HeroDesktopBookingBar />
      </section>
      <HeroBookingSheet />
    </>
  );
}

// ============================================================
// RÉASSURANCE — statistiques issues uniquement des véhicules reçus.
// Les notes, volumes d'avis et promesses fixes restent hors de cette rangée
// tant qu'une source vérifiée n'est pas configurée.
// ============================================================
export function TrustRow({ vehicles = [] }: { vehicles?: PublicVehicle[] }) {
  const { t } = useI18n();
  const fleetCount = vehicles.length;
  const categoryCount = new Set(
    vehicles.map((vehicle) => vehicle.category?.id || vehicle.category?.name).filter(Boolean),
  ).size;
  const stats = [
    ...(fleetCount > 0 ? [{ value: String(fleetCount), label: t.stats.vehicles }] : []),
    ...(categoryCount > 0 ? [{ value: String(categoryCount), label: t.stats.categories }] : []),
  ];

  if (stats.length === 0) return null;

  return (
    <section className="trust-row bg-background" aria-label={t.nav.fleet}>
      <div className="mx-auto max-w-6xl px-4 md:px-6">
        <Reveal variant="line">
          <dl className="trust-row__grid">
            {stats.map((stat) => (
              <div className="trust-row__item" key={stat.label}>
                <dt className="trust-row__label">{stat.label}</dt>
                <dd className="trust-row__value tnum">{stat.value}</dd>
              </div>
            ))}
          </dl>
        </Reveal>
      </div>
    </section>
  );
}

// ============================================================
// LA COLLECTION — showroom, pas catalogue.
// Carrousel à FOCUS CENTRAL (fleet-focus-carousel.tsx) : le véhicule actif
// est au centre, en grand ; ses voisins, réduits et estompés, débordent de
// part et d'autre et invitent au geste. Piste à défilement NATIF +
// scroll-snap : le glissement au doigt reste la commande première, les
// flèches de l'en-tête et la ligne de progression l'assistent. Aucune
// avance automatique.
// Les données des véhicules, les prix, les traductions et les destinations
// de réservation sont inchangés : seule la mise en scène change.
// ============================================================
/** Prix journalier minimum de la flotte affichée (`category.basePriceDay`).
 *  null si aucun prix n'est lisible (absent, nul ou non fini) : l'étiquette
 *  d'origine reste alors affichée. */
function fleetFromPrice(vehicles: PublicVehicle[]): number | null {
  const prices = vehicles
    .map((v) => v.category?.basePriceDay)
    .filter((p): p is number => typeof p === "number" && Number.isFinite(p) && p > 0);
  return prices.length > 0 ? Math.min(...prices) : null;
}

export function FleetShowroom({ vehicles }: { vehicles: PublicVehicle[] }) {
  const { t, locale } = useI18n();
  const liveVehicles = useLiveVehicles(vehicles);

  // Sélection : les véhicules réellement disponibles, dans l'ordre de la
  // flotte. Aucun classement « populaire » inventé.
  const available = useMemo(
    () => liveVehicles.filter((v) => v.status === "available"),
    [liveVehicles],
  );
  const shown = available;

  /* En-tête de section : eyebrow, H2 + flèches sur une même ligne, sous-titre.
     Rendu par FleetHead (fleet-focus-carousel.tsx) — dans le carrousel quand
     il y a des véhicules (les flèches vivent dans son état), seul sinon. */
  /* Étiquette : « 7 VÉHICULES · DÈS 300 MAD / JOUR », nombre et prix lus dans
     les données (jamais écrits en dur). Sans prix lisible : « LA FLOTTE ». */
  const fromPrice = fleetFromPrice(shown);
  const eyebrowLabel =
    fromPrice !== null
      ? fill(t.fleet.summary, { n: shown.length, prix: formatNumber(fromPrice, locale) })
      : t.fleet.eyebrow;
  const head: FleetHeadProps = {
    /* Libellé passé en TEXTE : `SectionHeading` dessine lui-même les deux
       filets rouge-or autour de l'étiquette. */
    eyebrow: eyebrowLabel,
    title: t.home.fleet.title,
    description: t.common.fleetPreviewDesc,
  };

  return (
    <section id="flotte" className="fleet-section section-y" data-surface="warm">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {shown.length > 0 ? (
          <div className="fleet-section__carousel">
            <FleetFocusCarousel vehicles={shown} head={head} />
          </div>
        ) : (
          <>
            <Reveal variant="lead">
              <FleetHead {...head} />
            </Reveal>
          <div className="mt-8 rounded-2xl border border-dashed border-border-strong bg-surface px-6 py-12 text-center">
            <p className="text-sm font-medium text-foreground-soft">{t.common.noVehicle}</p>
            <Link
              href="/contact"
              className="mt-4 inline-flex text-sm font-medium text-ink hover:text-ink"
            >
              {t.contact.send} <ArrowRight className="rtl-flip h-4 w-4" />
            </Link>
          </div>
          </>
        )}

        {/* « Voir toute la flotte » : retiré du haut de la section, il passe
            sous la progression du carrousel — pleine largeur du conteneur,
            en PILULE blanche cerclée d'un filet, texte encre + flèche fine
            (`.fleet-all-pill`, premium-v2.css). Ce style ne vaut QUE pour
            ce bouton : `.btn-secondary` (buttons.css) reste la variante
            partagée du site, et le CTA homonyme de la section « Vos trajets
            en famille » (family-journeys.tsx) n'est pas touché. */}
        <Link href="/vehicules" className="fleet-section__all fleet-section__all-cta fleet-all-pill">
          {t.home.fleet.cta}
          <ArrowRight
            className="fleet-all-pill__arrow"
            size={18}
            strokeWidth={1.5}
            aria-hidden="true"
          />
        </Link>
      </div>
    </section>
  );
}

// ============================================================
// BANNIÈRE PROMO — « Réservez en 3 étapes, en 2 minutes »
// Bloc de conversion qui FAIT PARTIE de la section « LIEU DE PRISE
// EN CHARGE » : elle ouvre le bloc, et le titre « Votre arrivée,
// notre priorité » se lit juste en dessous (voir PickupSection).
//
// ELLE ANNONCE LE PARCOURS — les deux blocs ne font plus qu'un seul
// enchaînement : la carte sombre pose les TROIS ÉTAPES (stepper), la
// section qui suit est l'ÉTAPE 1 (choix du lieu, barre de progression
// et badge « Étape 1 sur 3 »), le module de réservation porte les
// étapes 2 et 3. La maquette de smartphone a donc laissé la place au
// stepper : le parcours se lit, il ne se met plus en scène.
//
// TOUT EST HTML NATIF — plus d'affiche exportée en pixels : le
// sourcil, le titre, le chrono, la description, le stepper et les
// trois pictos sont de vrais éléments (sélectionnables, traduits
// FR/AR, lus par les lecteurs d'écran). Seule la photographie reste
// une image : coucher de soleil sur la Tour Hassan (SUV bordeaux,
// main tenant le téléphone aux trois pastilles, logo dans le ciel),
// posée en fond derrière un voile d'encre — le même registre nuit
// que l'ancienne affiche, sans la coupure « image exportée vs page ».
//
// HARMONISATION avec la section qui suit (même grammaire visuelle) :
//   · TYPOGRAPHIE — `font-display` extrabold, interlettre resserré :
//     la même famille et la même graisse que le titre « Où
//     souhaitez-vous récupérer votre voiture ? » (`.arc-section-title`,
//     `pickup-selector.tsx`) ; seul le corps diffère (c'est un bandeau) ;
//   · ICÔNES — un seul style sur toute la zone : pictos de trait
//     (lucide, strokeWidth 2, bouts ronds) pour la liste cochée, la
//     carte barrée, le bouclier — les mêmes que les boutons
//     Aéroport/Gare/Centre Rabat/Centre Salé ; coches en pastille
//     ronde remplie (Check strokeWidth 3) — les mêmes que la carte
//     crème ;
//   · RAYONS — les jetons du site et rien qu'eux : `rounded-2xl`
//     (bandeau, cartes, boutons de lieu), `rounded-full` (disques du
//     stepper, CTA, pastilles) ;
//   · TRANSITION — sous le bandeau, une bande dégradée
//     (`.promo-fade`) dissout l'encre dans le blanc de la page au
//     lieu d'une coupure nette.
//
// MISE EN SCÈNE (une seule fois, au défilement) : chaque élément
// porte `promo-el` + un délai `--d` ; l'aiguille du chrono balaye
// une fois (`.promo-hand`). Chronologie : 0 / 220 / 300 / 380 /
// 460 ms (stepper) / 540-760 ms (badges en cascade).
// Sous `prefers-reduced-motion` ou sans JavaScript, tout est
// simplement visible — l'information ne dépend jamais du mouvement.
// ============================================================

/** Délai d'apparition d'un élément (`--d`, en ms). */
const promoDelay = (ms: number) => ({ "--d": `${ms}ms` } as CSSProperties);

/**
 * CHRONO — le temps qui passe, une seule fois.
 * Dessiné aux conventions lucide (24 × 24, trait 2, bouts ronds) pour
 * rester dans le même style que les pictos du bandeau ; l'aiguille est
 * un groupe séparé (`.promo-hand`) que l'animation fait balayer.
 */
function ChronoGlyph({ delay = 380 }: { delay?: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="inline-block h-[0.72em] w-[0.72em] align-[-0.04em] text-white"
    >
      <path d="M9.5 2h5" />
      <path d="M12 2v2.5" />
      <circle cx="12" cy="14" r="8" />
      {/* L'aiguille — le seul élément animé du chrono (balayage unique). */}
      <g className="promo-hand stroke-brand-text-on-dark" style={promoDelay(delay)}>
        <path d="M12 14l3.4-2.9" />
      </g>
    </svg>
  );
}

/**
 * CARTE BARRÉE — « sans carte de crédit ».
 */
function CardSlashGlyph({ className, strokeWidth = 2 }: { className?: string; strokeWidth?: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <rect x="2" y="5" width="20" height="14" rx="2.5" />
      <path d="M2 10h20" />
      <path d="M6 15h4" />
      <path d="M4.2 19.8 19.8 4.2" className="stroke-brand-text-on-dark" />
    </svg>
  );
}

/**
 * STEPPER DU BANDEAU — les trois étapes du parcours, annoncées.
 *
 * Il REMPLACE la maquette de téléphone : le parcours se LIT au lieu
 * d'être mis en scène dans un faux écran. Trois disques numérotés
 * 1 · 2 · 3, reliés par un filet gris fin, dans cet ordre :
 *   1 « Prise en charge » — ACTIF : la section qui suit immédiatement
 *     (le sélecteur de lieu) est cette étape ;
 *   2 « Dates et voiture » — en attente ;
 *   3 « Confirmation » — en attente.
 *
 * COULEURS — sur l'encre, le bordeaux de la charte ne tracerait qu'un
 * contour à 1,18:1 : le disque actif est donc REMPLI de `--color-red`
 * (le chiffre blanc y monte à 10,4:1) et cerné d'un halo
 * `--color-red-photo` qui détache sa silhouette du fond. Les disques en
 * attente sont au trait gris (`white/25`) et leur chiffre en
 * `--color-on-night-soft` (10,67:1 sur encre) ; le filet est au gris le
 * plus fin. Aucune couleur nouvelle : les jetons de la marque.
 *
 * RTL — la ligne est une flexbox de propriétés logiques : elle
 * s'inverse toute seule avec `dir="rtl"` (le 1 se lit à droite), sans
 * position absolue ni marge physique à retourner.
 *
 * ACCESSIBILITÉ — `<ol>` nommé, `aria-current="step"` sur l'étape en
 * cours. Ce n'est pas un contrôle : rien n'est cliquable ici, le
 * sélecteur de la section suivante est l'action.
 */
function PromoStepper({
  steps,
  label,
  className,
}: {
  steps: string[];
  label: string;
  className?: string;
}) {
  const last = steps.length - 1;
  return (
    <ol
      aria-label={label}
      className={cn("promo-el flex w-full items-start", className)}
      style={promoDelay(460)}
    >
      {steps.map((step, i) => {
        const active = i === 0;
        return (
          <li
            key={step}
            className="flex min-w-0 flex-1 flex-col items-center gap-1.5 sm:gap-2"
            aria-current={active ? "step" : undefined}
          >
            {/* Disque + filets : les demi-filets extérieurs sont masqués,
                la ligne ne relie que les disques entre eux. */}
            <div className="flex w-full items-center">
              <span
                className={cn("h-px flex-1 bg-white/20", i === 0 && "opacity-0")}
                aria-hidden="true"
              />
              <span
                className={cn(
                  "mx-1.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[12px] font-medium tabular-nums sm:h-8 sm:w-8 sm:text-[13px]",
                  active
                    ? "bg-ink text-white shadow-[0_0_0_3px_rgba(10,10,10,0.22),0_8px_18px_-10px_rgba(10,10,10,0.85)]"
                    : "border border-white/25 bg-white/[0.05] text-on-night-soft",
                )}
                aria-hidden="true"
              >
                {i + 1}
              </span>
              <span
                className={cn("h-px flex-1 bg-white/20", i === last && "opacity-0")}
                aria-hidden="true"
              />
            </div>
            {/* Libellé : blanc gras pour l'étape en cours, gris pour les
                deux suivantes. Il peut passer sur deux lignes à 360 px. */}
            <span
              className={cn(
                "w-full text-center text-xs leading-[1.25] break-words hyphens-auto sm:text-[12px]",
                active ? "font-medium text-white" : "font-medium text-on-night-soft",
              )}
            >
              {step}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/**
 * LES TROIS BADGES — réassurance GÉNÉRIQUE du parcours (« 3 étapes
 * seulement », sans carte, confirmation immédiate) : ils reprennent le
 * stepper au lieu de le doubler. Le panneau du sélecteur porte, lui, les
 * bénéfices SPÉCIFIQUES au lieu choisi — pas de doublon.
 * Pictos au trait (strokeWidth 2), comme partout dans la section ;
 * la carte barrée est le seul accent rouge.
 * Le premier picto est une LISTE COCHÉE (`ListChecks`) : il compte les
 * étapes, là où le calendrier promettait autrefois un délai.
 */
const PROMO_BADGE_ICONS: ComponentType<{ className?: string; strokeWidth?: number }>[] = [
  ListChecks,
  CardSlashGlyph,
  ShieldCheck,
];

function PromoBadges({ labels, mobile = false }: { labels: string[]; mobile?: boolean }) {
  return (
    <ul className="flex w-full items-stretch">
      {labels.map((label, i) => {
        const Icon = PROMO_BADGE_ICONS[i] ?? ListChecks;
        return (
          <li
            key={label}
            className={cn(
              "promo-el flex flex-1 items-center gap-1.5 sm:gap-2.5",
              i > 0 && "border-s border-white/[0.12] ps-2.5 sm:ps-4",
              !mobile && "px-1 sm:px-0",
            )}
            style={promoDelay(560 + i * 100)}
          >
            <Icon
              className={cn(
                "shrink-0",
                mobile ? "h-[17px] w-[17px]" : "h-5 w-5",
                i === 1 ? "text-brand-text-on-dark" : "text-white/90",
              )}
              strokeWidth={2}
            />
            <span
              className={cn(
                "font-medium leading-[1.3] text-on-night-soft",
                mobile ? "text-xs" : "max-w-[9.5rem] text-xs",
              )}
            >
              {label}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export function PromoBanner() {
  const { t, locale } = useI18n();
  /* L'écran du téléphone est traduit : chaque langue a son fond, le
     reste de la carte (textes HTML) bascule comme partout ailleurs. */
  const bannerBg = locale === "ar" ? promoBannerBgAr : locale === "en" ? promoBannerBgEn : promoBannerBg;
  // « armed » : la bannière attend le déclenchement (ou la réduction de
  // mouvement / l'absence de JS, où elle s'affiche telle quelle) ;
  // « play » : les animations uniques se déclenchent, puis tout reste
  // définitivement statique.
  const [promo, setPromo] = useState<"armed" | "play">("armed");
  const promoRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = promoRef.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      setPromo("play");
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setPromo("play");
            observer.disconnect();
          }
        }
      },
      { threshold: 0.18 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      {/* Bandeau — rayon `rounded-2xl` (le jeton cartes du site), ombre
          nuit existante, fond d'encre sous la photo (jamais de flash). */}
      <div
        ref={promoRef}
        data-promo={promo}
        className="promo-banner relative mx-auto mb-1.5 w-full max-w-5xl overflow-hidden rounded-2xl border border-black/[0.07] bg-ink shadow-[var(--shadow-card-night)] sm:mb-2"
      >
        {/* ---------- MOBILE — bande photo en tête, encre dessous ----------
            La photographie vit dans une BANDE : le ciel porte le chapeau
            (sourcil, titre, une phrase) sous un voile VERTICAL qui s'efface
            vers le bas — la voiture, la tour et le téléphone restent SOUS
            le voile, pleinement visibles. Le stepper, les avantages et le
            logo descendent sur l'encre nue de la carte : leur contraste est
            garanti sans rien assombrir de la photo. */}
        <div className="relative sm:hidden">
          <div className="relative min-h-[212px] overflow-hidden">
            <Image
              src={bannerBg}
              alt=""
              aria-hidden="true"
              fill
              quality={82}
              sizes="(max-width: 640px) 100vw, 1024px"
              className="object-cover object-[62%_100%]"
            />
            {/* Voile vertical seul : fort sur le ciel où écrit le chapeau,
                quasi nul sur la voiture. Symétrique : rien à retourner
                en RTL. */}
            <div className="promo-scrim promo-scrim--m absolute inset-0" aria-hidden="true" />
            <div className="relative p-4 pt-5 pb-7">
              {/* Même Eyebrow que la section du dessous (ton nuit). */}
              <div className="promo-el" style={promoDelay(220)}>
                <Eyebrow tone="dark">{t.promo.kicker}</Eyebrow>
              </div>
            {/* Même grammaire typographique que « Où souhaitez-vous
                récupérer votre voiture ? » (font-display extrabold). */}
            <p
              className="promo-el mt-2 font-heading text-page-title font-medium tracking-heading text-on-night"
              style={promoDelay(300)}
            >
              <span className="block">{t.promo.titleA}</span>
              <span className="block whitespace-nowrap">
                {t.promo.titleB}
                {/* Traits de vitesse + chrono (retournés en RTL). */}
                <span
                  aria-hidden="true"
                  className="ms-[0.16em] inline-flex items-center gap-[0.13em] rtl-flip"
                >
                  <span className="inline-block h-[2px] w-[0.4em] rounded-full bg-brand-text-on-dark/85" />
                  <span className="inline-block h-[2px] w-[0.24em] rounded-full bg-brand-text-on-dark/55" />
                  <ChronoGlyph />
                </span>
              </span>
            </p>
              <p
                className="promo-el mt-2 max-w-[26ch] text-[12px] leading-[1.5] text-on-night-soft"
                style={promoDelay(380)}
              >
                {t.promo.desc}
              </p>
            </div>
          </div>

          {/* ZONE ENCRE — parcours, réassurance et marque sur l'encre nue :
              aucun voile à arbitrer, la photo garde toute sa lumière. */}
          <div className="relative px-4 pb-4 pt-3">
            {/* Le logo ferme la ligne, à contre-photo : il signe la carte
                sans jamais recouvrir la voiture. */}
            <div className="flex justify-end">
              <Image
                src={brandLogo}
                alt="Ahmed Red Cars"
                width={1157}
                height={286}
                sizes="90px"
                className="promo-el h-[24px] w-auto"
                style={{ ...promoDelay(300), aspectRatio: "1157 / 286", objectFit: "contain" }}
              />
            </div>
            {/* LE STEPPER — sous le sous-titre, en pleine largeur : l'ordre
                de lecture est titre → promesse → parcours → réassurance.
                L'étape 1 est active, c'est la section qui suit. */}
            <PromoStepper
              steps={t.promo.steps}
              label={t.promo.stepsLabel}
              className="mt-2.5"
            />
            <div className="mt-3.5">
              <PromoBadges mobile labels={t.promo.badges} />
            </div>
          </div>
        </div>

        {/* ---- TABLETTE & DESKTOP — texte + stepper / photographie ---- */}
        <div className="relative hidden sm:block">
          <Image
            src={bannerBg}
            alt=""
            aria-hidden="true"
            fill
            quality={82}
            sizes="(max-width: 640px) 100vw, 1024px"
            className="object-cover object-[50%_60%]"
          />
          {/* Voile d'encre côté texte (retourné en RTL avec la grille) :
              il s'efface avant la voiture, qui reste pleinement lisible. */}
          <div className="promo-scrim promo-scrim--d absolute inset-0" aria-hidden="true" />
          {/* Le logo, en plaque d'encre translucide posée sur le ciel :
              net à toute résolution, jamais cuit dans la photo. */}
          <div className="absolute end-3.5 top-3.5 z-10 rounded-lg bg-ink/70 px-2.5 py-1.5 backdrop-blur-[2px]">
            <Image
              src={brandLogo}
              alt="Ahmed Red Cars"
              width={1157}
              height={286}
              className="h-[22px] w-auto"
              style={{ aspectRatio: "1157 / 286", objectFit: "contain" }}
            />
          </div>
          <div className="relative grid min-h-[420px] grid-cols-[minmax(0,54%)_minmax(0,46%)] lg:min-h-[452px]">
            <div className="flex flex-col justify-center py-9 pe-4 ps-8 lg:py-11 lg:ps-11">
              <div className="promo-el" style={promoDelay(220)}>
                <Eyebrow tone="dark">{t.promo.kicker}</Eyebrow>
              </div>
              <p
                className="promo-el mt-3 font-heading text-page-title font-medium tracking-heading text-on-night"
                style={promoDelay(300)}
              >
                <span className="block">{t.promo.titleA}</span>
                <span className="block whitespace-nowrap">
                  {t.promo.titleB}
                  <span
                    aria-hidden="true"
                    className="ms-[0.16em] inline-flex items-center gap-[0.13em] rtl-flip"
                  >
                    <span className="inline-block h-[2px] w-[0.4em] rounded-full bg-brand-text-on-dark/85" />
                    <span className="inline-block h-[2px] w-[0.24em] rounded-full bg-brand-text-on-dark/55" />
                    <ChronoGlyph />
                  </span>
                </span>
              </p>
              <p
                className="promo-el mt-3.5 max-w-[40ch] text-[13.5px] leading-[1.6] text-on-night-soft"
                style={promoDelay(380)}
              >
                {t.promo.desc}
              </p>
              {/* LE STEPPER — sous le sous-titre, comme sur mobile : la
                  même grammaire aux deux largeurs, dans la colonne de
                  texte (la photographie respire à droite). */}
              <PromoStepper
                steps={t.promo.steps}
                label={t.promo.stepsLabel}
                className="mt-8 max-w-sm lg:mt-9"
              />
              <div className="promo-el mt-7 max-w-sm lg:mt-8" style={promoDelay(540)}>
                <PromoBadges labels={t.promo.badges} />
              </div>
            </div>
            {/* Colonne de droite : la maquette de téléphone n'y est plus,
                la photographie de nuit y respire (le voile d'encre porte
                le texte à gauche). Cellule vide volontaire — elle garde
                la composition 54 / 46 du bandeau, retournée en RTL. */}
            <div aria-hidden="true" />
          </div>
        </div>
      </div>

      {/* BANDE DE TRANSITION — l'encre du bandeau se dissout dans le
          blanc de la page (dégradé flouté) au lieu d'une coupure nette. */}
      <div aria-hidden="true" className="mx-auto w-full max-w-5xl">
        <div className="promo-fade h-5 w-[86%] sm:h-6" />
      </div>
    </>
  );
}

/**
 * Signature de l'accueil : le chapitre « Votre voyage, notre passion. »
 * (en-tête + bandeau photo + grille de véhicules en location ou en
 * entretien) — voir FamilyJourneys. La bannière « Notre sélection »
 * (carte photo + capsule) a été retirée : plus aucun véhicule mis en
 * avant sous cette forme.
 *
 * Le prix d'appel de la famille est lu dans la flotte (`fleetFromPrice`)
 * : aucun tarif commercial écrit en dur.
 */
export function SignatureSection({ vehicles }: { vehicles: PublicVehicle[] }) {
  const { t } = useI18n();
  /* Prix d'appel du chapitre famille : minimum réel de la flotte,
     ou rien si aucun tarif n'est lisible (jamais de valeur inventée). */
  const familyFromPrice = fleetFromPrice(vehicles);

  return <FamilyJourneys price={familyFromPrice} vehicles={vehicles} />;
}


function AdvantagePictogram({ Icon, index }: { Icon?: LucideIcon; index: number }) {
  const isRecentCar = index === 1;
  const isWithoutCreditCard = index === 2;
  const isReachable = index === 3;

  return (
    <span className="icon-medal relative h-11 w-11 transition-transform duration-500 ease-out group-hover:-translate-y-0.5">
      {isReachable ? (
        <WhatsAppGlyph className="h-[18px] w-[18px]" />
      ) : Icon ? (
        <Icon className="h-[18px] w-[18px]" strokeWidth={2} aria-hidden="true" />
      ) : null}

      {isRecentCar ? (
        <span
          className="absolute -bottom-1 -right-1 inline-flex h-4 w-4 items-center justify-center rounded-full bg-ink text-white ring-2 ring-surface"
          aria-hidden="true"
        >
          <Check className="h-2.5 w-2.5" strokeWidth={3} />
        </span>
      ) : null}

      {isWithoutCreditCard ? (
        <>
          <span
            className="absolute left-1/2 top-1/2 h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border border-ink/70"
            aria-hidden="true"
          />
          <span
            className="absolute left-1/2 top-1/2 h-[1.5px] w-7 -translate-x-1/2 -translate-y-1/2 -rotate-45 rounded-full bg-ink/80"
            aria-hidden="true"
          />
        </>
      ) : null}
    </span>
  );
}


// ============================================================
// POURQUOI Ahmed Red Cars — quatre bénéfices concrets, lisibles
// en un coup d'œil sur mobile, dans le registre visuel existant.
// ============================================================
export function AdvantagesSection() {
  const { t } = useI18n();
  return (
    <section className="section-y bg-background">
      <div className="mx-auto max-w-6xl px-4 md:px-6">
        <Reveal variant="lead">
          <SectionHeading
            eyebrow={t.advantages.eyebrow}
            title={t.advantages.title}
            description={t.advantages.desc || undefined}
          />
        </Reveal>

        <div className="adv-grid section-gap grid grid-cols-1 gap-3 sm:grid-cols-2 lg:gap-4">
          {t.advantages.items.map((a, idx) => {
            const Icon = advantages[idx]?.icon;
            return (
              <Reveal key={idx} variant="card" delay={stagger(idx)} className="min-w-0">
                <article className="adv-card group relative flex h-full min-h-[8.75rem] gap-3.5 overflow-hidden rounded-2xl border border-border bg-surface p-4 shadow-[var(--shadow-card)] transition-all duration-500 ease-out hover:-translate-y-0.5 hover:border-brand-fill/40 hover:shadow-[var(--shadow-card-hover)] sm:gap-4 sm:p-5">
                  <div className="shrink-0 pt-0.5">
                    <AdvantagePictogram Icon={Icon} index={idx} />
                  </div>

                  <div className="min-w-0">
                    <h3 className="arc-block-title text-[1.03rem] text-foreground transition-colors duration-300 group-hover:text-ink sm:text-[1.07rem]">
                      {a.title}
                    </h3>
                    <p className="mt-1.5 text-[13.5px] leading-[1.6] text-foreground-soft sm:text-[14px]">{a.desc}</p>
                  </div>

                  <span
                    className="rule-brand absolute inset-x-4 bottom-0 h-px opacity-0 transition-opacity duration-500 group-hover:opacity-100"
                    aria-hidden="true"
                  />
                </article>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

// ============================================================
// CONSEILLER VOYAGE — « Votre voyage commence ici ».
//
// LE RÉCIT, EN TROIS TEMPS — c'est lui que la section donne à lire :
//   DÉCOUVRIR  quatre intentions de voyage, en cartes photographiques ;
//   AFFINER    trois groupes de choix, en cartes de configurateur ;
//   CHOISIR    « VOS CRITÈRES » puis « VÉHICULES DISPONIBLES ».
//
// AUCUNE RÈGLE MÉTIER ICI. Les véhicules arrivent du serveur (même base que
// l'application de gestion), la disponibilité est CELLE REÇUE — jamais
// recalculée, jamais simulée — et l'emblème de marque est résolu par
// `BrandEmblem` depuis `vehicle.brand`, à l'intérieur des cartes véhicule
// PARTAGÉES (`VehicleCard`, `VehicleImage`) : une marque modifiée dans
// l'application de gestion change l'emblème et le nom sur le site, sans
// qu'aucun logo soit codé en dur dans cette section.
//
// LE CLASSEMENT est repris tel quel de la version précédente : mêmes
// critères, même ordre, même repli quand aucun véhicule n'est disponible.
// La section se contente d'en montrer la TÊTE — la recommandation — puis
// les SUIVANTS DU MÊME CLASSEMENT, tous réellement disponibles.
// Aucune donnée inventée, aucune disponibilité statique.
// ============================================================

/** Valeurs de départ du configurateur — inchangées. */
const ADVISOR_DEFAULTS = { trip: "Ville", people: "1–2", priority: "Économique" } as const;

interface AdvisorChoice {
  value: string;
  icon: LucideIcon;
}

interface AdvisorGroup {
  /** Clé du réglage — la même que celle portée par l'état du composant. */
  id: "voyage" | "personnes" | "priorite";
  icon: LucideIcon;
  choices: AdvisorChoice[];
}

/* Les trois questions, avec leurs symboles automobiles : aucune icône
   décorative — chaque pictogramme dit ce que l'option engage (une ville, une
   côte, une route de montagne, un équipage, un déplacement professionnel). */
const ADVISOR_GROUPS: AdvisorGroup[] = [
  {
    id: "voyage",
    icon: Route,
    choices: [
      { value: "Ville", icon: Building2 },
      { value: "Plage", icon: Waves },
      { value: "Road-trip", icon: Mountain },
      { value: "Famille", icon: Users },
      { value: "Business", icon: Briefcase },
    ],
  },
  {
    id: "personnes",
    icon: Users,
    choices: [
      { value: "1–2", icon: User },
      { value: "3–4", icon: Users },
      { value: "5+", icon: UsersRound },
    ],
  },
  {
    id: "priorite",
    icon: Gem,
    choices: [
      { value: "Économique", icon: Wallet },
      { value: "Confort", icon: Armchair },
      { value: "Premium", icon: Crown },
      { value: "Espace", icon: Luggage },
    ],
  },
];

export function TravelAdvisorSection({
  vehicles,
  phone,
}: {
  vehicles: PublicVehicle[];
  phone?: string;
}) {
  const { t, locale, dir } = useI18n();
  const [trip, setTrip] = useState<string>(ADVISOR_DEFAULTS.trip);
  const [people, setPeople] = useState<string>(ADVISOR_DEFAULTS.people);
  const [priority, setPriority] = useState<string>(ADVISOR_DEFAULTS.priority);
  /* La sélection n'est PROPOSÉE qu'à la demande : tant que le visiteur n'a
     pas cliqué, la section reste un configurateur, pas un catalogue. */
  const [revealed, setRevealed] = useState(false);
  /* « Pristine » = le visiteur n'a encore rien touché : la carte repliée
     montre alors une seule pilule « Trouver ma voiture ». Dès qu'il ouvre
     la carte ou change un choix, le résumé + « Modifier » prennent le
     relais — les valeurs de départ (Ville, 1–2, Économique) étant déjà des
     choix, le résumé est de toute façon affiché dès le premier écran. */
  const [pristine, setPristine] = useState(true);
  /* Une seule question visible à la fois : l'indicateur d'étape (01/02/03)
     sert aussi de navigation. L'ordre des groupes, leurs choix et les
     valeurs par défaut sont inchangés. */
  const [question, setQuestion] = useState(0);
  const [activeIntent, setActiveIntent] = useState<number | null>(null);
  const [pressingIntent, setPressingIntent] = useState<number | null>(null);
  const [mobileInView, setMobileInView] = useState(false);
  const sectionRef = useRef<HTMLElement | null>(null);

  /* LES QUATRE FLÈCHES — chaque carte ouvre un outil EXISTANT de cette
     même page, sans rechargement ni nouvelle route :
     · « J’arrive à Rabat » mène désormais à la page d'arrivée aéroport
       avec Rabat-Salé présélectionné ; « Je découvre Rabat » garde
       l'événement de lieu du formulaire existant (#reservation).
     · « Je pars en escapade » → la même réservation, SANS lieu
       pré-rempli : le formulaire n’a pas de champ destination
       (Salé / Bouznika / Kénitra / Asilah n’existent pas dans
       pickupLocations) — on se contente du défilement + du flash.
     · « Je fais un road-trip » → le configurateur « Trouvez votre
       voiture idéale », déjà plus bas dans cette même section.
     Un bref flash or confirme l’ouverture de la carte de réservation
     (classe .is-flash → animation booking-flash dans globals.css). */
  const flashTimer = useRef<number | null>(null);
  const pressTimer = useRef<number | null>(null);
  useEffect(
    () => () => {
      if (flashTimer.current !== null) window.clearTimeout(flashTimer.current);
      if (pressTimer.current !== null) window.clearTimeout(pressTimer.current);
    },
    [],
  );
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      setMobileInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setMobileInView(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.01 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const triggerTilePress = (index: number) => {
    setPressingIntent(index);
    if (pressTimer.current !== null) window.clearTimeout(pressTimer.current);
    pressTimer.current = window.setTimeout(() => {
      setPressingIntent(null);
      pressTimer.current = null;
    }, 120);
  };
  const scrollToId = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" });
  };
  const flash = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.remove("is-flash");
    void el.offsetWidth; /* reflow : redémarre l’animation à chaque clic */
    el.classList.add("is-flash");
    if (flashTimer.current !== null) window.clearTimeout(flashTimer.current);
    flashTimer.current = window.setTimeout(() => el.classList.remove("is-flash"), 1600);
  };
  const goReservation = (pickupIndex?: number) => {
    if (pickupIndex !== undefined) requestPickupPreset(pickupIndex);
    scrollToId("reservation");
    flash("reservation");
  };

  const intentDefs = [
    { photoKey: "arrival", icon: Plane, href: `${localizedPath("/aeroport", locale)}?airport=rabat-sale` },
    { photoKey: "discover", icon: Landmark, action: () => goReservation(3) },
    { photoKey: "escapade", icon: Waves, action: () => goReservation() },
    { photoKey: "roadtrip", icon: Mountain, action: () => scrollToId("voiture-ideale") },
  ] as const;
  /* Classe uniquement les véhicules bookables issus de la flotte publique.
     Aucun véhicule non disponible n'est affiché comme solution de repli. */
  const ranked = useMemo<PublicVehicle[] | null>(() => {
    if (!revealed) return null;
    const available = vehicles.filter((v) => isVehicleBookable(v.status));
    const scored = available.map((v) => {
      let score = 0;
      if (people === "5+" && v.seats >= 5) score += 5;
      if (people === "3–4" && v.seats >= 4) score += 3;
      if (priority === "Économique") score += Math.max(0, 4 - v.category.basePriceDay / 300);
      if (priority === "Premium" && /premium|suv|berline/i.test(v.category.name)) score += 4;
      if (priority === "Espace" && v.seats >= 5) score += 3;
      if (trip === "Road-trip" && /suv|util/i.test(v.category.name)) score += 3;
      if (trip === "Famille" && v.seats >= 5) score += 3;
      if (trip === "Business" && /berline|premium/i.test(v.category.name)) score += 3;
      return { v, score };
    }).sort((a, b) => b.score - a.score || a.v.category.basePriceDay - b.v.category.basePriceDay);
    return scored.map((entry) => entry.v);
  }, [revealed, vehicles, trip, people, priority]);

  const choose = () => {
    setRevealed(true);
    setPristine(false);
    /* Le résultat peut naître sous la ligne de flottaison : on l'amène
       en vue (doucement, ou instantanément si l'utilisateur préfère
       réduire les animations), puis le focus va au titre du résultat. */
    window.requestAnimationFrame(() => {
      window.setTimeout(() => {
        const title = document.getElementById("arc-results-title");
        if (!title) return;
        const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        title.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" });
        title.focus({ preventScroll: true });
      }, 0);
    });
  };

  /* Choix courants — une seule table, lue par les cartes de groupes ET par
     le rappel « VOS CRITÈRES » : les deux ne peuvent pas diverger. */
  const selections: Record<AdvisorGroup["id"], string> = {
    voyage: trip,
    personnes: people,
    priorite: priority,
  };
  const setSelection: Record<AdvisorGroup["id"], (value: string) => void> = {
    voyage: (value) => {
      setTrip(value);
      setPristine(false);
    },
    personnes: (value) => {
      setPeople(value);
      setPristine(false);
    },
    priorite: (value) => {
      setPriority(value);
      setPristine(false);
    },
  };

  /* Clavier des radiogroups : une seule pastille tabulable par question
     (tabindex dynamique), les flèches déplacent la sélection — inversées
     en RTL, où « droite » veut dire « précédent ». */
  const moveOption = (
    group: AdvisorGroup,
    index: number,
    event: ReactKeyboardEvent<HTMLButtonElement>,
  ) => {
    const step = dir === "rtl" ? -1 : 1;
    let next = index;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") next = index + step;
    else if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = index - step;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = group.choices.length - 1;
    else return;
    event.preventDefault();
    const count = group.choices.length;
    const target = ((next % count) + count) % count;
    const value = group.choices[target].value;
    setSelection[group.id](value);
    const node = event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="radio"]');
    node?.[target]?.focus();
  };

  /* Une puce de « Vos critères » ramène à sa question : défilement doux
     puis focus sur la pastille retenue. */
  const goToQuestion = (id: AdvisorGroup["id"]) => {
    const index = ADVISOR_GROUPS.findIndex((g) => g.id === id);
    if (index < 0) return;
    setQuestion(index);
    const container = document.getElementById("voiture-ideale");
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    container?.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" });
    window.setTimeout(() => {
      document
        .getElementById(`arc-group-${id}`)
        ?.querySelector<HTMLButtonElement>('[role="radio"][aria-checked="true"]')
        ?.focus({ preventScroll: true });
    }, smooth ? 300 : 0);
  };

  const featured = ranked?.[0] ?? null;
  /* Les suivants du MÊME classement (tous disponibles également) :
     trois au plus — au-delà, la sélection n’est plus une sélection. */
  const alternatives = ranked?.slice(1, 4) ?? [];

  /* RAISONS DU CHOIX — calculées en lecture seule à partir des critères
     choisis et des attributs EXISTANTS du véhicule. Rien n'est inventé :
     chaque ligne est vraie pour cette voiture, sinon elle n'est pas
     affichée. Trois au maximum, aucune donnée écrite. */
  const reasons = (() => {
    if (!featured) return [] as string[];
    const cat = featured.category.name;
    const seatsNeed = people === "5+" ? 5 : people === "3–4" ? 4 : 0;
    const voyageLabel = t.travelAdvisor.groups.voyage.options[trip] ?? trip;
    const priorityLabel = t.travelAdvisor.groups.priorite.options[priority] ?? priority;
    const cheapest =
      ranked !== null &&
      featured.category.basePriceDay <= Math.min(...ranked.map((v) => v.category.basePriceDay));
    const list: string[] = [];
    if (featured.seats > 0 && featured.seats >= seatsNeed) {
      list.push(`${featured.seats} ${t.travelAdvisor.seatsLabel}`);
    }
    if (trip === "Road-trip" && /suv|util/i.test(cat)) list.push(voyageLabel);
    if (trip === "Business" && /berline|premium/i.test(cat)) list.push(voyageLabel);
    if (trip === "Famille" && featured.seats >= 5) list.push(voyageLabel);
    if (priority === "Premium" && /premium|suv|berline/i.test(cat)) list.push(priorityLabel);
    if (priority === "Espace" && featured.seats >= 5) list.push(priorityLabel);
    if (priority === "Économique" && cheapest) list.push(priorityLabel);
    return [...new Set(list)].slice(0, 3);
  })();

  /* WhatsApp uses only a configured international contact number. */
  const waDigits = configuredWhatsAppDigits(phone || process.env.NEXT_PUBLIC_WHATSAPP?.trim());
  const waHref = waDigits && featured
    ? `https://wa.me/${waDigits}?text=${encodeURIComponent(
        t.travelAdvisor.advisorWhatsapp
          .replace("{car}", `${featured.brand} ${featured.model}`.trim())
          .replace("{trip}", t.travelAdvisor.groups.voyage.options[trip] ?? trip)
          .replace("{people}", people)
          .replace("{priority}", t.travelAdvisor.groups.priorite.options[priority] ?? priority),
      )}`
    : null;

  /* Où en est le visiteur dans le parcours : la découverte (1), l’affinage
     dès qu’un choix s’écarte des valeurs de départ (2), le choix (3). */
  const refined =
    trip !== ADVISOR_DEFAULTS.trip ||
    people !== ADVISOR_DEFAULTS.people ||
    priority !== ADVISOR_DEFAULTS.priority;
  const stage = featured ? 3 : refined ? 2 : 1;

  return (
    <section
      ref={sectionRef}
      className={cn("arc-advisor", mobileInView && "is-m-inview")}
      data-surface="dark"
    >
      <div className="mx-auto max-w-6xl px-4 md:px-6">

        {/* ── LE CHAPITRE ────────────────────────────────────────────────
            Le titre ouvre le récit ; il reste volontairement plus bas que
            le titre du configurateur, qui est le vrai sujet de la section. */}
        <Reveal variant="lead" className="min-w-0">
          <SectionHeading
            className="arc-section-head--long-title"
            eyebrow={t.travelAdvisor.eyebrow}
            title={
              <>
                {t.travelAdvisor.titleMain}
                <span className="arc-advisor__title-accent"> {t.travelAdvisor.titleAccent}</span>
              </>
            }
            description={t.travelAdvisor.desc}
          />
          <ol className="arc-journey" aria-label={t.travelAdvisor.journeyLabel}>
            {t.travelAdvisor.journeySteps.map((step, index) => (
              <li
                key={step}
                className={cn(
                  "arc-journey__step",
                  stage === index + 1 && "is-current",
                  stage > index + 1 && "is-done",
                )}
                aria-current={stage === index + 1 ? "step" : undefined}
              >
                <span className="arc-journey__num tnum" aria-hidden="true">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="arc-journey__label">{step}</span>
              </li>
            ))}
          </ol>
        </Reveal>

        {/* ── DÉCOUVRIR (MOBILE < 768 PX) ────────────────────────────────
            Grille 2x2 de tuiles texte claires sans aucune photo chargée. */}
        <div className="arc-m-intents" data-booking-cta>
          {intentDefs.map((def, index) => {
            const item = t.travelAdvisor.intents[index] ?? {
              title: "",
              aria: "",
            };
            const Icon = def.icon;
            const isSelected = activeIntent === index;
            const isPressing = pressingIntent === index;
            const tileContent = (
              <>
                <span className="arc-m-tile__icon" aria-hidden="true">
                  <Icon size={22} strokeWidth={1.75} />
                </span>
                <span className="arc-m-tile__label">{item.title}</span>
                <span className="arc-m-tile__arrow" aria-hidden="true">
                  <ArrowRight size={12} strokeWidth={1.9} className="rtl-flip" />
                </span>
              </>
            );
            return (
              <div
                key={def.photoKey}
                className="arc-m-intents__item"
                style={{ "--m-idx": index } as CSSProperties}
              >
                {"href" in def ? (
                  <Link
                    href={def.href}
                    aria-label={airportTranslations[locale].home.cardAria.replace(
                      "{airport}",
                      airportTranslations[locale].names["rabat-sale"].full,
                    )}
                    className={cn("arc-m-tile", isSelected && "is-active")}
                    data-pressing={isPressing ? "true" : undefined}
                    onPointerDown={() => triggerTilePress(index)}
                    onMouseDown={() => triggerTilePress(index)}
                    onTouchStart={() => triggerTilePress(index)}
                    onClick={() => setActiveIntent(index)}
                  >
                    {tileContent}
                  </Link>
                ) : (
                  <button
                    type="button"
                    aria-pressed={isSelected}
                    className={cn("arc-m-tile", isSelected && "is-active")}
                    data-pressing={isPressing ? "true" : undefined}
                    onPointerDown={() => triggerTilePress(index)}
                    onMouseDown={() => triggerTilePress(index)}
                    onTouchStart={() => triggerTilePress(index)}
                    onClick={() => {
                      setActiveIntent(index);
                      def.action();
                    }}
                  >
                    {tileContent}
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* ── DÉCOUVRIR (DESKTOP ≥ 768 PX) ───────────────────────────────
            Quatre intentions de voyage photographiques conservées sur desktop. */}
        <div className="arc-intents">
          {intentDefs.map((def, index) => {
            const item = t.travelAdvisor.intents[index] ?? {
              title: "",
              aria: "",
            };
            const Icon = def.icon;
            return (
              <Reveal key={index} variant="card" delay={stagger(index)} className="arc-intents__cell">
                <PhotoCard
                  photo={
                    <span className="arc-intent__photo" data-photo={def.photoKey} aria-hidden="true" />
                  }
                  badge={
                    <span className="arc-intent__icon">
                      <Icon size={15} strokeWidth={1.7} aria-hidden="true" />
                    </span>
                  }
                  title={item.title}
                  href={"href" in def ? def.href : undefined}
                  ariaLabel={index === 0
                    ? airportTranslations[locale].home.cardAria.replace("{airport}", airportTranslations[locale].names["rabat-sale"].full)
                    : undefined}
                  onSelect={"action" in def ? def.action : undefined}
                  arrowLabel={item.aria}
                />
              </Reveal>
            );
          })}
        </div>

        {/* ── AFFINER ────────────────────────────────────────────────────
            Le configurateur : trois groupes de choix — jamais trois rangées
            de boutons. Chaque groupe est une carte ; chaque choix est une
            pastille qui ne s'éclaire au rouge de la marque QUE lorsqu'elle
            est retenue. */}
        <div
          id="voiture-ideale"
          data-booking-cta
          className="arc-config scroll-mt-[calc(var(--header-h)+1rem)]"
        >
          {/* CARTE REPLIABLE — même composant partagé que la carte de devis
              de l'Espace Pro (`CollapsibleCard`). Repliée : surtitre, titre,
              sous-titre, puis le résumé « VOS CRITÈRES » et l'action. Les
              trois groupes de choix vivent dans le panneau animé. La
              recommandation, elle, reste HORS du panneau : elle ne doit
              jamais disparaître quand la carte se replie. */}
          <CollapsibleCard
            className="arc-advisor-card"
            openOnDesktop
            focusOnAutoOpen={false}
            autoOpenAnchors={["voiture-ideale", "configurateur"]}
            autoOpenParams={["assistant", "config"]}
            onOpenChange={(next) => {
              if (next) setPristine(false);
            }}
          >
            {({ open: configOpen, triggerProps, renderPanel }) => (
              <>
                <div className="arc-config__intro">
                  {/* En-tête centré, composant unique `SectionHeading`. */}
                  <SectionHeading
                    eyebrow={t.travelAdvisor.configEyebrow}
                    title={t.travelAdvisor.configTitle}
                    description={t.travelAdvisor.configDesc}
                  />
                </div>

                {/* ÉTAT REPLIÉ — résumé des critères (les valeurs de départ
                    en font déjà partie) puis l'action. Une fois la carte
                    ouverte, ce bloc disparaît : « VOS CRITÈRES » revit en
                    bas du panneau, avec les pastilles modifiables. */}
                {!configOpen && (
                  <div className={cn("arc-collapse", pristine && "is-pristine")}>
                    <div className="arc-collapse__summary">
                      <p className="arc-config__kicker">{t.travelAdvisor.criteriaKicker}</p>
                      <ul className="arc-criteria">
                        {ADVISOR_GROUPS.map((group) => {
                          const groupData = t.travelAdvisor.groups[group.id];
                          const val = selections[group.id];
                          const displayVal = groupData.options[val] ?? val;
                          return (
                            <li key={group.id}>
                              <span className="arc-criteria__item arc-criteria__item--static">
                                <span className="arc-criteria__value">{displayVal}</span>
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    </div>

                    <div className="arc-collapse__actions">
                      {pristine ? (
                        /* Aucun choix touché : une seule pilule noire. */
                        <button {...triggerProps} className="btn-primary arc-collapse__cta">
                          {t.travelAdvisor.findCar}
                          <ChevronDown
                            className="arc-collapse__chevron"
                            size={18}
                            strokeWidth={2}
                            aria-hidden="true"
                          />
                        </button>
                      ) : (
                        <>
                          <button {...triggerProps} className="arc-collapse__modify">
                            {t.travelAdvisor.modify}
                            <ChevronDown
                              className="arc-collapse__chevron"
                              size={16}
                              strokeWidth={2}
                              aria-hidden="true"
                            />
                          </button>
                          <button type="button" className="btn-primary arc-collapse__cta" onClick={choose}>
                            {t.travelAdvisor.cta}
                            <ArrowRight
                              className="rtl-flip h-4 w-4 shrink-0"
                              strokeWidth={2.2}
                              aria-hidden="true"
                            />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                )}

                {renderPanel(
                  <div className="arc-config__panel-body">
                    {/* INDICATEUR D'ÉTAPE — trois numéros, un seul actif.
                        Chaque numéro porte le libellé de sa question
                        (texte existant) et sert de navigation. */}
                    <ol className="arc-steps" aria-label={t.travelAdvisor.criteriaKicker}>
                      {ADVISOR_GROUPS.map((group, index) => {
                        const groupData = t.travelAdvisor.groups[group.id];
                        const isCurrent = index === question;
                        return (
                          <li key={group.id} className="arc-steps__item">
                            <button
                              type="button"
                              className={cn("arc-steps__btn", isCurrent && "is-current")}
                              aria-current={isCurrent ? "step" : undefined}
                              onClick={() => setQuestion(index)}
                            >
                              <span className="arc-steps__num tnum" aria-hidden="true">
                                {String(index + 1).padStart(2, "0")}
                              </span>
                              <span className="arc-steps__label">{groupData.label}</span>
                            </button>
                          </li>
                        );
                      })}
                    </ol>

                    <div className="arc-config__groups">
                      {ADVISOR_GROUPS.map((group, groupIndex) => {
                        const GroupIcon = group.icon;
                        const groupData = t.travelAdvisor.groups[group.id];
                        const value = selections[group.id];
                        /* Une seule question à l'écran ; les autres restent
                           dans le DOM (masquées) pour que le clavier et les
                           lecteurs d'écran gardent leurs repères. */
                        const isCurrent = groupIndex === question;
                        return (
                          <div
                            className={cn("arc-group", isCurrent ? "is-current" : "is-offscreen")}
                            key={group.id}
                            id={`arc-group-${group.id}`}
                            aria-hidden={isCurrent ? undefined : true}
                            hidden={!isCurrent}
                          >
                            <div className="arc-group__head">
                              <span className="arc-group__icon" aria-hidden="true">
                                <GroupIcon size={14} strokeWidth={1.8} />
                              </span>
                              <span className="arc-group__label" id={`arc-group-${group.id}-label`}>{groupData.label}</span>
                            </div>
                            <div
                              className={cn("arc-options", `arc-options--${group.id}`)}
                              role="radiogroup"
                              aria-labelledby={`arc-group-${group.id}-label`}
                            >
                              {group.choices.map((choice, index) => {
                                const ChoiceIcon = choice.icon;
                                const selected = choice.value === value;
                                const choiceLabel = groupData.options[choice.value] ?? choice.value;
                                return (
                                  <button
                                    key={choice.value}
                                    type="button"
                                    role="radio"
                                    aria-checked={selected}
                                    tabIndex={selected ? 0 : -1}
                                    className={cn("arc-option", selected && "is-selected")}
                                    onClick={() => setSelection[group.id](choice.value)}
                                    onKeyDown={(event) => moveOption(group, index, event)}
                                  >
                                    <ChoiceIcon className="arc-option__icon" size={15} strokeWidth={1.7} aria-hidden="true" />
                                    <span className="arc-option__label">{choiceLabel}</span>
                                    <Check className="arc-option__check" size={17} strokeWidth={1.8} aria-hidden="true" />
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* « VOS CRITÈRES » — le rappel vivant des choix, puis l'action. */}
                    <div className="arc-config__decision">
                      <p className="arc-config__kicker">{t.travelAdvisor.criteriaKicker}</p>
                      <ul className="arc-criteria">
                        {ADVISOR_GROUPS.map((group) => {
                          const groupData = t.travelAdvisor.groups[group.id];
                          const val = selections[group.id];
                          const displayVal = groupData.options[val] ?? val;
                          return (
                            <li key={group.id}>
                              <button
                                type="button"
                                className="arc-criteria__item"
                                onClick={() => goToQuestion(group.id)}
                              >
                                <span className="arc-criteria__value">{displayVal}</span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                      {/* Style « premium sobre » porté par `.arc-config__cta` seul
                          (globals.css) : ce CTA ne passe volontairement PAS par
                          `.btn-primary`, dont la géométrie est celle des autres
                          boutons du site — ceux-ci restent inchangés. */}
                      <button
                        type="button"
                        className="btn-primary arc-config__cta"
                        onClick={choose}
                        aria-controls="arc-advisor-results"
                      >
                        {t.travelAdvisor.cta}
                        <ArrowRight className="rtl-flip h-4 w-4 shrink-0" strokeWidth={2.2} aria-hidden="true" />
                      </button>
                    </div>

                    {/* Replier sans quitter la carte : le même bouton que
                        l'ouverture, en lien discret, sous l'action. */}
                    <div className="arc-collapse__foot">
                      <button {...triggerProps} className="arc-collapse__close">
                        {t.common.close}
                        <ChevronDown
                          className="arc-collapse__chevron is-open"
                          size={16}
                          strokeWidth={2}
                          aria-hidden="true"
                        />
                      </button>
                    </div>
                  </div>,
                )}
              </>
            )}
          </CollapsibleCard>

          {/* ── CHOISIR ──────────────────────────────────────────────────
              La séparation entre « VOS CRITÈRES » (au-dessus) et
              « VÉHICULES DISPONIBLES » : un libellé tenu entre deux filets
              champagne, puis le classement réel. Le bloc vit en permanence
              dans le DOM (région annoncée) et reste vide avant le clic. */}
          <div
            id="arc-advisor-results"
            className="arc-results scroll-mt-[calc(var(--header-h)+env(safe-area-inset-top,0px)+1rem)]"
            aria-live="polite"
            aria-atomic="false"
          >
            {featured && (
              <Reveal variant="card" className="min-w-0">
                <div className="arc-results__bar">
                  <span className="arc-results__rule" aria-hidden="true" />
                  {/* Le titre reçoit le focus après le clic (tabindex -1) et
                      annonce le résultat aux lecteurs d'écran. */}
                  <h3 id="arc-results-title" className="arc-results__label" tabIndex={-1}>
                    {t.travelAdvisor.resultsLabel}
                  </h3>
                  <span className="arc-results__rule" aria-hidden="true" />
                </div>

                <div className="arc-results__grid">
                  <div className="arc-featured" data-advisor-reserve-anchor>
                    <p className="arc-featured__flag">
                      <Sparkles size={13} strokeWidth={1.8} aria-hidden="true" />
                      {t.travelAdvisor.recommendationFlag}
                    </p>
                    {/* LA CARTE VÉHICULE PARTAGÉE : photographie, emblème de
                        marque piloté par `vehicle.brand`, caractéristiques,
                        tarif, statut de disponibilité et action. */}
                    <VehicleCard vehicle={featured} priority className="h-full" />
                    {/* Pourquoi cette voiture : deux ou trois faits vérifiés,
                        jamais un atout que le véhicule n'a pas. */}
                    {reasons.length > 0 && (
                      <ul className="arc-featured__why">
                        {reasons.map((reason) => (
                          <li key={reason}>
                            <Check size={14} strokeWidth={2.2} aria-hidden="true" />
                            <span>{reason}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                    {waHref ? (
                      <div className="arc-featured__actions">
                        <a
                          href={waHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn-secondary"
                          aria-label={t.travelAdvisor.advisorWhatsappAria}
                        >
                          <WhatsAppGlyph className="h-4 w-4" />
                          {t.travelAdvisor.advisorWhatsappLabel}
                        </a>
                      </div>
                    ) : null}
                  </div>

                  {alternatives.length > 0 && (
                    <div className="arc-alts">
                      <p className="arc-alts__label">{t.travelAdvisor.alsoAvailable}</p>
                      <ul className="arc-alts__list">
                        {alternatives.map((vehicle) => {
                          const transText =
                            vehicle.transmission === "automatique"
                              ? t.fleet.automatic
                              : t.fleet.manual;
                          const fuelText =
                            t.travelAdvisor.fuelLabels[vehicle.fuelType] ??
                            FUEL_LABEL[vehicle.fuelType] ??
                            vehicle.fuelType;
                          const seatsText = `${vehicle.seats} ${t.travelAdvisor.seatsLabel}`;

                          return (
                            <li key={vehicle.id}>
                              <Link href={`/vehicules/${vehicleSlug(vehicle)}`} className="arc-alt">
                                <div className="arc-alt__media">
                                  <VehicleImage vehicle={vehicle} className="h-full w-full" sizes="120px" />
                                </div>
                                <span className="arc-alt__body">
                                  <span className="arc-alt__name">
                                    <BrandEmblem brand={vehicle.brand} className="vehicle-brand-emblem" />
                                    <span className="arc-alt__name-text">
                                      {vehicle.brand} {vehicle.model}
                                    </span>
                                  </span>
                                  <span className="arc-alt__meta">
                                    {specLabels(locale).category(vehicle.category.name)} · {transText} · {fuelText} · {seatsText}
                                  </span>
                                  <span className="arc-alt__price">
                                    <b className="tnum">{formatMAD(vehicle.category.basePriceDay, locale)}</b>
                                    <small> {t.travelAdvisor.perDay}</small>
                                  </span>
                                </span>
                                <ArrowRight className="arc-alt__go rtl-flip" size={15} strokeWidth={2} aria-hidden="true" />
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                      {/* La sortie naturelle : la flotte complète, la même
                          page /vehicules que le reste du site. */}
                      <p className="arc-alts__more">
                        <Link href="/vehicules" className="link-accent">
                          {t.travelAdvisor.viewAllFleet}
                          <ArrowRight className="rtl-flip h-3.5 w-3.5" strokeWidth={2.2} aria-hidden="true" />
                        </Link>
                      </p>
                    </div>
                  )}
                </div>
              </Reveal>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

// ============================================================
// LIEU DE PRISE EN CHARGE — un sélecteur, pas une vitrine.
// Quatre points Rabat–Salé, quatre boutons en grille 2 × 2, un seul
// panneau crème dont le contenu est remplacé. Casablanca n'y figure
// pas : le bloc sert le bassin de l'agence. Le détail vit dans
// `pickup-selector.tsx`.
//
// UN SEUL ENCHAÎNEMENT AVEC LA CARTE SOMBRE — la bannière promo
// « Réservez en 3 étapes, en 2 minutes » FAIT PARTIE de cette section :
// elle ouvre le bloc en annonçant le parcours (stepper 1 · 2 · 3), et le
// sélecteur qui suit en est L'ÉTAPE 1, signalée comme telle (barre de
// progression à trois segments + badge « Étape 1 sur 3 » au-dessus du
// chapeau « Votre arrivée, notre priorité »). Les étapes 2 et 3 vivent
// dans le module de réservation, que le CTA du panneau rejoint en lui
// transmettant le lieu choisi.
// ============================================================
export function PickupSection() {
  return (
    /* Registre SERRÉ : `section-y--tight` divise la respiration de la
       section par deux (10 / 11 / 14 px selon le palier). Le sélecteur
       (progression, chapeau, boutons, panneau) reste un OUTIL compact
       qui doit tenir dans un seul écran de téléphone ; la bannière promo
       qui ouvre la section apporte son propre écart (mb) et sa bande
       de transition dégradée (`.promo-fade`).

       Ni photo, ni fond : le site a déjà son hero et sa section
       « Signature » pour l'image. Ici, on choisit et on réserve. */
    <section className="section-y--tight bg-background text-foreground">
      <div className="mx-auto max-w-6xl px-4 md:px-6">
        {/* ÉTAPE 0 de la lecture — la carte sombre annonce les trois
            étapes du parcours ; elle fait partie intégrante de la
            section, dont le sélecteur est l'étape 1. */}
        <PromoBanner />
        <Reveal variant="lead" className="min-w-0">
          <PickupSelector />
        </Reveal>
      </div>
    </section>
  );
}

// ============================================================
// PROCESS — « Réservez en 3 étapes » : STEPPER HORIZONTAL
// INTERACTIF (composant « Stepper » de HorizonX, inversé sur le blanc
// de la page : éléments d'encre au lieu d'éléments blancs sur carte
// noire). Le fond de la section est la surface « warm »
// (`data-surface="warm"`, voir warm-surface.css) : aucune carte, aucun
// décalage de mise en page — le titre et le sous-titre sont inchangés.
//
// La timeline verticale (filet de fuite, points dorés, libellés
// « 01 / 02 / 03 ») disparaît : le parcours se lit désormais sur un
// rail de trois cercles reliés par deux filets, sous lequel glissent
// le titre et la description de l'étape courante, puis les boutons
// « Précédent » / « Continuer » (« Terminer » sur la dernière étape).
// Le numéro d'étape vit DANS le cercle.
//
// Comportement, animations, RTL et accessibilité : tout est porté par
// `process-stepper.tsx` + `process-stepper.css`. Cette fonction ne fait
// que poser la section (chapeau + stepper), comme avant.
// ============================================================
export function ProcessSection() {
  const { t } = useI18n();
  return (
    <section
      id="comment-ca-marche"
      data-surface="light"
      className="frise-section scroll-mt-[calc(var(--header-h)+1rem)]"
    >
      <div className="mx-auto max-w-6xl px-4 md:px-6">
        <Reveal variant="lead">
          {/* Sous-titre SOUS le titre, centré (composant unique). */}
          <SectionHeading eyebrow={t.process.eyebrow} title={t.process.title} description={t.process.desc} />
        </Reveal>

        <Reveal variant="line" className="section-gap">
          <ProcessStepper />
        </Reveal>
      </div>
    </section>
  );
}

// ============================================================
// VERIFIED BENEFITS — concise, factual capabilities drawn from the
// booking flow and public fleet. No ratings, promises or sample contracts.
// ============================================================
export function AtoutsSection() {
  const { t } = useI18n();
  const items = t.advantages.items;

  return (
    <section
      id="atouts"
      aria-labelledby="atouts-title"
      className="section-y bg-surface-warm text-ink"
      data-surface="warm"
    >
      <div className="mx-auto max-w-6xl px-4 md:px-6">
        <Reveal variant="lead">
          <SectionHeading
            id="atouts-title"
            eyebrow={t.advantages.eyebrow}
            title={t.advantages.title}
            description={t.advantages.desc}
          />
        </Reveal>

        <ul className="mt-8 grid list-none gap-3 p-0 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((item, index) => (
            <li
              key={item.title}
              className="group rounded-2xl border border-ink/10 bg-white p-5 shadow-[0_10px_32px_-28px_rgba(23,25,27,0.45)] transition-[transform,border-color,box-shadow] duration-200 motion-safe:hover:-translate-y-1 motion-safe:hover:border-brand-gold/50 motion-safe:hover:shadow-[0_18px_38px_-28px_rgba(23,25,27,0.42)] motion-reduce:transform-none motion-reduce:transition-none"
            >
              <span
                className="font-heading text-sm font-semibold tracking-[0.14em] text-brand-gold"
                aria-hidden="true"
              >
                {String(index + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-4 text-base font-semibold leading-snug text-ink">
                {item.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-on-light">
                {item.desc}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function BrandsStrip({ vehicles = [] }: { vehicles?: PublicVehicle[] }) {
  const { t } = useI18n();
  const brandItems = useMemo(() => {
    const byKey = new Map<string, { label: string; Emblem: ResolvedBrandEmblem["Emblem"]; count: number }>();
    for (const v of vehicles) {
      const resolved = getBrandEmblem(v.brand);
      if (!resolved) continue;
      const entry = byKey.get(resolved.key);
      if (entry) entry.count += 1;
      else byKey.set(resolved.key, { label: resolved.label, Emblem: resolved.Emblem, count: 1 });
    }
    return [...byKey.values()].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
  }, [vehicles]);

  if (brandItems.length === 0) return null;

  const row = (copy: number) => (
    <ul className="brands-marquee__row" key={copy} aria-hidden={copy > 0 ? "true" : undefined}>
      {brandItems.map(({ label, Emblem }) => (
        <li key={`${copy}-${label}`} className="brands-marquee__item">
          <Emblem className="brands-marquee__logo" />
          <span>{label}</span>
        </li>
      ))}
    </ul>
  );

  return (
    <section className="brands-strip" data-surface="light" aria-label={t.atouts.brands.label}>
      <div className="home-shell">
        <p className="brands-strip__label">{t.atouts.brands.label}</p>
      </div>
      <div className="brands-marquee">
        <div className="brands-marquee__track">
          {row(0)}
          {row(1)}
        </div>
      </div>
      <div className="home-shell">
        <p className="brands-strip__note">{t.atouts.brands.note}</p>
      </div>
    </section>
  );
}

// ============================================================
// TÉMOIGNAGES — rail éditorial sur mobile, trois colonnes sur
// desktop. Les citations sont celles du projet.
// ============================================================
export function TestimonialsSection() {
  const { t, locale } = useI18n();
  const isAr = locale === "ar";
  return (
    /* `section-y--top` seul : le bas de section est porté par la FAQ
       voisine (`section-y`) — deux paddings additionnés faisaient ~2×
       l'écart voulu entre la carte noire et « Questions fréquentes »
       (64 px mobile / 96 px desktop au total, pas plus). */
    <section className="section-y--top testimonials-section" data-surface="warm">
      <div className="mx-auto max-w-6xl px-4 md:px-6">
        <Reveal variant="lead">
          <SectionHeading
            eyebrow={t.testimonials.eyebrow}
            title={t.testimonials.title}
            description={t.testimonials.desc}
          />
        </Reveal>

        <Reveal variant="card" delay={60} className="section-gap">
          <TestimonialSwitcher
            items={t.testimonials.items}
            lang={locale}
            dir={isAr ? "rtl" : "ltr"}
            ariaLabel={t.testimonials.eyebrow}
            controlsLabel={t.testimonials.eyebrow}
          />
        </Reveal>
      </div>
    </section>
  );
}

// ============================================================
// FAQ — accordéon à filets (sans cartes).
// ============================================================
export function FaqSection() {
  const { t } = useI18n();
  return (
    <section className="section-y" data-surface="light">
      <div className="mx-auto max-w-6xl px-4 md:px-6">
        {/* Desktop : le titre reste collé à gauche, les questions défilent
            à droite. Mobile : tout est empilé, dans l'ordre de lecture. */}
        <div className="faq-split">
        <Reveal variant="lead" className="faq-split__head">
          <SectionHeading eyebrow={t.faq.eyebrow} title={t.faq.title} description={t.faq.desc} />
        </Reveal>

        <div className="arc-faq-body faq-split__body">
          <FaqAccordion items={t.faq.items} />
          <p className="arc-faq-more">
            <Link href="/contact" className="link-accent text-[13px] font-medium text-ink">
              {t.contact.send}
              <ArrowUpRight className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
            </Link>
          </p>
        </div>
        </div>
      </div>
    </section>
  );
}

// ============================================================
// CONTACT + DERNIÈRE ACTION — surface blanche et coordonnées accessibles.
// Le formulaire « Demander un devis Pro » au-dessus reste indépendant.
// ============================================================
export function ContactSection({ agency }: { agency?: Agency | null }) {
  const { t } = useI18n();
  const phone = agency?.phone?.trim() || process.env.NEXT_PUBLIC_CONTACT_PHONE?.trim() || "";
  const email = agency?.email?.trim() || process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || "";
  const address = agency?.address?.trim()
    ? [agency.address.trim(), agency.city?.trim()].filter(Boolean).join(", ")
    : "";
  const telNumber = configuredTelNumber(phone);
  const phoneHref = telNumber ? `tel:${telNumber}` : null;
  const waDigits = configuredWhatsAppDigits(process.env.NEXT_PUBLIC_WHATSAPP?.trim() || phone);
  const waHref = waDigits
    ? `https://wa.me/${waDigits}?text=${encodeURIComponent(t.common.whatsappMsg)}`
    : null;

  const rows = [
    ...(address ? [{
      icon: MapPin,
      label: t.contact.address,
      value: address,
      href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`,
      external: true,
      ltr: false,
    }] : []),
    ...(phoneHref ? [{
      icon: Phone,
      label: t.contact.phone,
      value: phone,
      href: phoneHref,
      external: false,
      ltr: true,
    }] : []),
    ...(email ? [{
      icon: Mail,
      label: t.contact.email,
      value: email,
      href: `mailto:${email}`,
      external: false,
      ltr: true,
    }] : []),
  ];

  return (
    <section
      aria-labelledby="home-contact-title"
      className="section-y contact-section pb-[calc(6rem+env(safe-area-inset-bottom))] sm:pb-20"
      data-surface="warm"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 xl:px-10 2xl:max-w-[90rem] 2xl:px-12">
        <Reveal variant="lead">
          <SectionHeading
            id="home-contact-title"
            eyebrow={t.contact.eyebrow}
            title={t.contact.title}
            description={t.contact.desc}
          />
        </Reveal>

        <div className="mt-7 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-9">
          <Reveal variant="line" delay={60}>
            {rows.length > 0 ? (
              <dl className="border-t border-[hsl(var(--beige-89))]">
                {rows.map((row) => (
                  <div
                    key={row.label}
                    className="flex items-start gap-3.5 border-b border-[hsl(var(--beige-89))] py-3"
                  >
                    <row.icon
                      className="mt-0.5 h-4 w-4 shrink-0 text-foreground"
                      strokeWidth={1.8}
                      aria-hidden="true"
                    />
                    <dt className="w-[5.5rem] shrink-0 text-xs font-medium uppercase tracking-[0.11em] text-foreground-soft">
                      {row.label}
                    </dt>
                    <dd className="min-w-0 flex-1 break-words text-sm font-medium leading-6 text-foreground">
                      <a
                        href={row.href}
                        dir={row.ltr ? "ltr" : undefined}
                        {...(row.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                        className="rounded-sm underline-offset-4 transition-colors hover:text-brand hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                      >
                        {row.value}
                      </a>
                    </dd>
                  </div>
                ))}
              </dl>
            ) : null}

            <div className="mt-6 flex flex-wrap items-center gap-3">
              {phoneHref ? (
                <Button asChild variant="secondary" size="md">
                  <a href={phoneHref}>
                    <PhoneCall className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                    <span dir="ltr" className="tabular-nums">{phone}</span>
                  </a>
                </Button>
              ) : null}
              {waHref ? (
                <Button
                  asChild
                  variant="primary"
                  size="md"
                  className="!border-[hsl(var(--green-25))] !bg-[hsl(var(--green-25))] !bg-none !text-white hover:!bg-[hsl(var(--green-21))] active:!bg-[hsl(var(--green-21))]"
                >
                  <a href={waHref} target="_blank" rel="noopener noreferrer">
                    <WhatsAppGlyph className="h-4 w-4" />
                    WhatsApp
                  </a>
                </Button>
              ) : null}
            </div>
          </Reveal>

          <Reveal variant="line" delay={120} className="min-w-0">
            <div className="rounded-2xl border border-border bg-surface-muted p-4 sm:p-5">
              <h3 className="arc-block-title text-foreground">{t.contact.sectionTitle}</h3>
              <p className="mt-1.5 text-sm leading-6 text-foreground-soft">{t.contact.message}</p>
              <Link
                href="/contact"
                className="mt-3.5 inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-foreground underline-offset-4 transition-colors hover:text-brand-red-strong hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              >
                {t.contact.send}
                <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
              </Link>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
