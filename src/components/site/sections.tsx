"use client";

import type { CSSProperties } from "react";
import { useMemo } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarCheck,
  Check,
  ChevronDown,
  Clock,
  Mail,
  MapPin,
  Phone,
  PhoneCall,
  Star,
} from "lucide-react";
import { advantages, services, bookingProcess, pickupLocations } from "@/lib/content";
import { FleetSearchForm } from "@/components/site/fleet-search";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/components/site/i18n-provider";
import { VehicleCard } from "@/components/site/vehicle-card";
import type { Agency, PublicVehicle } from "@/lib/types";
import { WhatsAppGlyph } from "@/components/site/whatsapp-glyph";
import { useLiveVehicles } from "@/components/site/use-live-vehicles";
import { Reveal } from "@/components/site/reveal";
import { isVehicleBookable } from "@/lib/vehicle-status";
import { formatMAD } from "@/lib/format";
import { vehicleSlug } from "@/lib/utils";

// ============================================================
// HERO — « SHOWROOM NUMÉRIQUE », composé pour le téléphone.
//
// Ordre du premier écran (320 → 430 px), volontairement :
//   1. la sur-ligne géographique (la marque est portée par l'en-tête,
//      permanent, et par le filet rouge en haut de l'écran) ;
//   2. l'énoncé éditorial — UN seul titre dominant ;
//   3. LA VOITURE, plein cadre, entière, non recouverte : c'est le
//      produit, pas un décor ;
//   4. l'action, à portée du pouce, juste sous la voiture.
//
// Le cadrage mobile est verrouillé dans `hero-stage-mobile.jpg`
// (653 × 648, recadrage pur de la scène éditoriale d'origine —
// aucun pixel retouché) : le cadre porte exactement le ratio du
// fichier, donc `object-cover` ne coupe RIEN, ni les flancs, ni le
// toit, ni la barre LED, de 320 à 680 px. Deux fondus discrets
// raccordent la photographie à l'encre — aucun voile massif, la
// voiture garde sa lumière.
//
// À partir de 1024 px, le même conteneur devient le cadre pleine
// hauteur à droite (voiture à droite sur le plan large d'origine,
// texte à gauche sur un dégradé d'encre) : composition tenue, plus
// jamais une photo de 768 px étirée sur 1440 px.
// ============================================================
export function Hero() {
  const { t } = useI18n();
  // Décalage d'apparition (une seule fois, jamais permanent).
  const delay = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;

  return (
    <section className="relative isolate overflow-hidden bg-ink text-ivory">
      {/* Sur mobile/tablette : conteneur à gouttières. Sur desktop : le
          conteneur s'ouvre à toute la largeur (la gouttière du texte est
          portée par la colonne) afin que le plan automobile saigne
          vraiment jusqu'au bord droit de l'écran. */}
      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:max-w-none lg:px-0">
        <div className="flex flex-col pb-12 pt-[calc(var(--header-h)+0.75rem)] sm:pb-14 sm:pt-[calc(var(--header-h)+1.25rem)] lg:min-h-[500px] lg:justify-center lg:pb-8 lg:ps-[max(2rem,calc((100vw-80rem)/2+2rem))] lg:pe-12 xl:min-h-[560px] xl:pe-20 2xl:min-h-[620px] min-[1800px]:min-h-[680px]">
          {/* 1 — Sur-ligne : la géographie, la seule information qui
                 manquait à l'en-tête. */}
          <p
            className="arc-eyebrow hero-rise order-1 flex items-center gap-2.5 text-[10px] font-semibold uppercase tracking-[0.22em] text-red-lift sm:text-[11px]"
            style={delay(60)}
          >
            <span className="h-[2px] w-6 shrink-0 bg-red-true" aria-hidden="true" />
            {t.hero.eyebrow}
          </p>

          {/* 2 — L'énoncé. Un seul titre domine l'écran. */}
          <h1
            className="arc-hero-title hero-rise order-2 mt-3 font-display text-[clamp(1.6rem,8.2vw,2.35rem)] font-extrabold leading-[1.06] tracking-[-0.04em] text-white sm:mt-3.5 sm:text-[2.35rem] lg:mt-4 lg:max-w-[34rem] lg:text-[2.9rem] xl:max-w-[38rem] xl:text-[3.25rem]"
            style={delay(150)}
          >
            {t.hero.title1}
            <span className="block text-ivory/65">{t.hero.title2}</span>
          </h1>

          <p
            className="hero-rise order-2 mt-3 max-w-md text-[13.5px] font-medium leading-6 text-on-night-soft sm:text-[15px] sm:leading-7"
            style={delay(230)}
          >
            {t.hero.subtitle}
          </p>

          {/* 3 — LA SCÈNE AUTOMOBILE. Plein cadre sur mobile
                 (débord des gouttières), cadre latéral sur desktop. */}
          <div
            className="arc-hero-frame hero-rise relative order-3 -mx-4 mt-5 aspect-[653/648] w-[calc(100%+2rem)] overflow-hidden sm:mx-auto sm:mt-6 sm:w-full sm:max-w-[720px] lg:absolute lg:inset-y-0 lg:end-0 lg:mx-0 lg:mt-0 lg:h-full lg:w-[58%] lg:max-w-none lg:aspect-auto xl:w-[56%] min-[1800px]:w-[52%]"
            style={delay(310)}
            aria-hidden="true"
          >
            <picture>
              {/* Chaque appareil télécharge le cadrage qui lui correspond :
                  mobile/tablette = le recadrage dédié (56 Ko),
                  desktop = le plan large d'origine. */}
              <source media="(min-width: 1024px)" srcSet="/hero-editorial.jpg" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/hero-stage-mobile.jpg"
                alt=""
                decoding="async"
                fetchPriority="high"
                className="hero-settle absolute inset-0 h-full w-full bg-ink object-cover object-center lg:object-right"
              />
            </picture>

            {/* < 1024 px : deux fondus cinéma seulement. La voiture n'est
                 jamais assombrie : le fondu de tête fond le ciel dans
                 l'encre, celui de pied raccorde la caisse avant l'action. */}
            <div className="absolute inset-x-0 top-0 h-24 bg-[linear-gradient(180deg,rgba(8,8,10,0.82)_0%,rgba(8,8,10,0.34)_58%,transparent_100%)] lg:hidden" />
            <div className="absolute inset-x-0 bottom-0 h-20 bg-[linear-gradient(0deg,rgba(8,8,10,0.7)_0%,rgba(8,8,10,0.2)_60%,transparent_100%)] lg:hidden" />

            {/* ≥ 1024 px : dégradé éditorial côté texte — il s'arrête
                 avant la voiture, qui garde toute sa lumière à droite. */}
            <div className="absolute inset-0 hidden bg-[linear-gradient(90deg,#08080a_0%,rgba(8,8,10,0.94)_22%,rgba(8,8,10,0.6)_44%,rgba(8,8,10,0.14)_66%,transparent_82%)] lg:block" />
            <div className="absolute inset-x-0 top-0 hidden h-24 bg-[linear-gradient(180deg,rgba(8,8,10,0.55)_0%,transparent_100%)] lg:block" />
            <div className="absolute inset-x-0 bottom-0 hidden h-28 bg-[linear-gradient(0deg,rgba(8,8,10,0.88)_0%,transparent_100%)] lg:block" />
          </div>

          {/* 4 — L'action. Sous la voiture : à portée du pouce, jamais
                 par-dessus elle. */}
          <div
            className="hero-rise order-4 mt-5 flex flex-col gap-2.5 sm:mt-6 lg:mt-8 lg:flex-row lg:items-center lg:gap-3"
            style={delay(400)}
          >
            <Link href="#reservation" className="min-w-0 lg:shrink-0">
              <Button size="lg" variant="primary" className="w-full lg:w-auto">
                {t.hero.ctaPrimary}
                <ArrowRight className="rtl-flip h-4 w-4" strokeWidth={2.2} />
              </Button>
            </Link>
            <Link href="/vehicules" className="min-w-0 lg:shrink-0">
              <span className="flex h-[46px] w-full items-center justify-center rounded-full border border-white/20 px-6 text-[13.5px] font-semibold text-ivory transition-colors duration-200 hover:border-white/45 hover:bg-white/[0.06] lg:h-12 lg:w-auto">
                {t.hero.ctaSecondary}
              </span>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

// ============================================================
// RÉSERVATION RAPIDE — immédiatement après le hero : aucune
// section marketing avant l'action. La console reste le
// composant existant (logique, API, disponibilité réelle) ; seul
// son habillage et sa position changent.
// ============================================================
export function QuickBooking() {
  const { t } = useI18n();
  return (
    <section className="bg-warm-white py-12 sm:py-14 lg:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between sm:gap-8">
            <div className="max-w-xl">
              <p className="arc-eyebrow flex items-center gap-2.5 text-[10.5px] font-semibold uppercase tracking-[0.22em] text-red-deep">
                <span className="h-[2px] w-6 shrink-0 bg-red-true" aria-hidden="true" />
                {t.booking.eyebrow}
              </p>
              <h2 className="mt-3 font-display text-[1.55rem] font-extrabold leading-[1.1] tracking-[-0.035em] text-foreground sm:text-[1.9rem]">
                {t.booking.title}
              </h2>
            </div>
            {/* Le témoin « temps réel » vit sur la console, là où la
                disponibilité est réellement interrogée — pas deux fois. */}
          </div>
        </Reveal>

        <Reveal delay={80}>
          {/* `id` posé sur la console (et non sur la section) : le bouton
              flottant WhatsApp sait exactement quand s'effacer. */}
          <div
            id="reservation"
            className="mt-5 scroll-mt-[calc(var(--header-h)+1rem)] overflow-hidden rounded-[1.25rem] border border-border bg-surface shadow-deep sm:mt-6"
          >
            <div className="flex items-center justify-between gap-3 border-b border-border bg-ink px-5 py-3">
              <p className="arc-eyebrow font-display text-[10.5px] font-bold uppercase tracking-[0.18em] text-red-lift">
                {t.booking.subt}
              </p>
              <p className="flex shrink-0 items-center gap-2 text-[10.5px] font-medium text-on-night-soft">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-ok" aria-hidden="true" />
                {t.hero.live}
              </p>
            </div>
            <FleetSearchForm />
          </div>
        </Reveal>

        {/* Garanties, au point de conversion : trois engagements réels
            (extraits des CGV / FAQ existantes), sans carte ni icône
            décorative — une seule ligne de filets. */}
        <Reveal delay={140}>
          <ul className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2.5">
            {t.home.guaranteeItems.map((g) => (
              <li
                key={g}
                className="flex items-center gap-2 text-[12px] font-medium text-foreground-soft"
              >
                <Check className="h-3.5 w-3.5 shrink-0 text-red" strokeWidth={2.6} aria-hidden="true" />
                {g}
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}

// ============================================================
// CHIFFRES — bande d'encre à filets. Les deux premiers chiffres
// sont lus dans la flotte RÉELLE ; les deux autres sont les
// engagements existants du site.
// ============================================================
export function StatsBar({ vehicles = [] }: { vehicles?: PublicVehicle[] }) {
  const { t } = useI18n();
  const fleetCount = vehicles.length;
  const categoryCount = new Set(vehicles.map((v) => v.category.name)).size;
  const stats = [
    { value: fleetCount > 0 ? String(fleetCount) : "—", label: t.stats.vehicles },
    { value: categoryCount > 0 ? String(categoryCount) : "—", label: t.stats.categories },
    { value: "20%", label: t.stats.tva },
    { value: "7j/7", label: t.stats.support },
  ];
  return (
    <section className="bg-ink">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <dl className="grid grid-cols-2 gap-px bg-white/[0.08] lg:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="bg-ink px-4 py-5 sm:px-6 lg:py-6">
              <dd className="font-display text-[1.5rem] font-extrabold leading-none tracking-[-0.03em] text-ivory tnum lg:text-[1.7rem]">
                {s.value}
              </dd>
              <dt className="mt-1.5 text-[10px] font-medium uppercase tracking-[0.13em] text-on-night-faint">
                {s.label}
              </dt>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

// ============================================================
// LA COLLECTION — showroom, pas catalogue.
// Mobile : rail à aimantation, grands cadres, le suivant dépasse
// pour inviter au geste. Desktop : grille de trois.
// ============================================================
export function FleetShowroom({ vehicles }: { vehicles: PublicVehicle[] }) {
  const { t } = useI18n();
  const liveVehicles = useLiveVehicles(vehicles);
  // Sélection : les véhicules réellement disponibles d'abord, dans
  // l'ordre de la flotte. Aucun classement « populaire » inventé.
  // Six cadres : le showroom donne à voir sans transformer la page en
  // catalogue — le reste de la flotte vit sur /vehicules.
  const available = useMemo(
    () => liveVehicles.filter((v) => v.status === "available"),
    [liveVehicles],
  );
  const shown = available.slice(0, 6);
  const availableCount = available.length;

  // Catégories réellement présentes dans la flotte (jamais une liste
  // écrite à la main) — chaque puce ouvre la flotte filtrée.
  const categories = useMemo(() => {
    const byName = new Map<string, number>();
    for (const v of liveVehicles) {
      if (!byName.has(v.category.name)) byName.set(v.category.name, v.category.basePriceDay);
    }
    return [...byName.entries()].sort((a, b) => a[1] - b[1]).map(([name]) => name);
  }, [liveVehicles]);

  return (
    <section className="bg-warm-white py-14 sm:py-16 lg:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between sm:gap-8">
            <div className="max-w-xl">
              <p className="arc-eyebrow flex items-center gap-2.5 text-[10.5px] font-semibold uppercase tracking-[0.22em] text-red-deep">
                <span className="h-[2px] w-6 shrink-0 bg-red-true" aria-hidden="true" />
                {t.fleet.eyebrow}
              </p>
              <h2 className="mt-3 font-display text-[1.75rem] font-extrabold leading-[1.08] tracking-[-0.035em] text-foreground sm:text-[2.1rem] lg:text-[2.5rem]">
                {t.common.fleetPreviewTitle}
              </h2>
              <p className="mt-3 max-w-md text-[14px] leading-6 text-foreground-soft sm:text-[15px] sm:leading-7">
                {t.fleet.desc}
              </p>
            </div>
            <Link
              href="/vehicules"
              className="link-accent shrink-0 text-[13.5px] sm:mb-1"
            >
              {t.home.allFleet}
              <ArrowRight className="rtl-flip h-4 w-4" strokeWidth={2.2} />
            </Link>
          </div>
        </Reveal>

        {shown.length > 0 ? (
          <>
            <Reveal delay={80}>
              <div
                className="snap-rail -mx-4 mt-7 gap-3 scroll-p-4 px-4 pb-1 sm:-mx-6 sm:px-6 sm:scroll-p-6 lg:mx-0 lg:grid lg:grid-cols-3 lg:gap-6 lg:overflow-visible lg:px-0 lg:pb-0"
              >
                {shown.map((v) => (
                  <VehicleCard
                    key={v.id}
                    vehicle={v}
                    className="w-[80%] max-w-[20rem] shrink-0 sm:w-[62%] md:w-[46%] lg:w-auto"
                  />
                ))}
              </div>
            </Reveal>

            <div className="mt-4 flex items-center justify-between gap-4">
              <p className="text-[11.5px] font-medium text-foreground-faint">
                <span className="tnum">{availableCount}</span>{" "}
                <span className="lowercase">{t.home.available}</span>
              </p>
              <p className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.1em] text-foreground-faint lg:hidden">
                {t.home.scrollHint}
                <ArrowRight className="rtl-flip h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
              </p>
            </div>

            {/* Découverte : les catégories réelles de la flotte, en liens
                profonds vers /vehicules. */}
            {categories.length > 1 && (
              <ul className="mt-4 flex flex-wrap gap-2">
                {categories.map((c) => (
                  <li key={c}>
                    <Link
                      href={`/vehicules?categorie=${encodeURIComponent(c)}`}
                      className="inline-flex h-9 min-w-0 items-center rounded-full border border-border bg-surface px-3.5 text-[12.5px] font-medium text-foreground-soft transition-colors duration-200 hover:border-border-strong hover:text-foreground"
                    >
                      {c}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </>
        ) : (
          <div className="mt-8 rounded-2xl border border-dashed border-border-strong bg-surface px-6 py-12 text-center">
            <p className="text-sm font-medium text-foreground-soft">{t.common.noVehicle}</p>
            <Link
              href="/contact"
              className="mt-4 inline-flex text-sm font-semibold text-red-deep hover:text-red"
            >
              {t.contact.send} <ArrowRight className="rtl-flip h-4 w-4" />
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}

// ============================================================
// SIGNATURE — le moment cinématographique.
// Fond : une scène automobile réelle de la marque, traitée en
// atmosphère (jamais en sujet) pour que les deux véhicules du
// haut de flotte — données réelles — restent le propos.
// ============================================================
export function SignatureSection({ vehicles }: { vehicles: PublicVehicle[] }) {
  const { t } = useI18n();
  const liveVehicles = useLiveVehicles(vehicles);
  // Le haut de flotte = les deux tarifs de catégorie les plus élevés.
  // Donnée réelle, jamais un classement inventé.
  const top = useMemo(
    () =>
      [...liveVehicles]
        .sort((a, b) => b.category.basePriceDay - a.category.basePriceDay || b.year - a.year)
        .slice(0, 2),
    [liveVehicles],
  );

  if (top.length === 0) return null;

  return (
    <section className="relative isolate overflow-hidden bg-ink text-ivory">
      {/* Atmosphère : la scène de marque, en fond. Aucun texte n'est
          posé sur une zone claire — le voile d'encre est mesuré. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/hero-arc-wide.jpg"
        alt=""
        aria-hidden="true"
        loading="lazy"
        decoding="async"
        className="absolute inset-0 h-full w-full object-cover object-center opacity-[0.55]"
      />
      <div
        className="absolute inset-0 bg-[linear-gradient(180deg,rgba(8,8,10,0.88)_0%,rgba(8,8,10,0.66)_38%,rgba(8,8,10,0.92)_100%)]"
        aria-hidden="true"
      />

      <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
        <Reveal>
          <p className="arc-eyebrow flex items-center gap-2.5 text-[10.5px] font-semibold uppercase tracking-[0.22em] text-red-lift">
            <span className="h-[2px] w-6 shrink-0 bg-red-true" aria-hidden="true" />
            {t.home.signature}
          </p>
          <h2 className="mt-3 max-w-2xl font-display text-[1.75rem] font-extrabold leading-[1.08] tracking-[-0.04em] text-white sm:text-[2.1rem] lg:text-[2.5rem]">
            {t.hero.tagline}
          </h2>
          <p className="mt-3 max-w-xl text-[14px] leading-6 text-on-night-soft sm:text-[15px] sm:leading-7">
            {t.home.topOfFleetDesc}
          </p>
        </Reveal>

        <div className="mt-8 grid grid-cols-1 gap-4 sm:mt-10 sm:grid-cols-2 sm:gap-5 lg:gap-6">
          {top.map((v, i) => (
            <Reveal key={v.id} delay={80 + i * 80}>
              <SignatureVehicleCard vehicle={v} />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Une pièce du haut de flotte : le véhicule d'abord, la donnée ensuite. */
function SignatureVehicleCard({ vehicle }: { vehicle: PublicVehicle }) {
  const { t } = useI18n();
  const href = `/vehicules/${vehicleSlug(vehicle)}`;

  return (
    <article className="panel-night panel-interactive flex flex-col overflow-hidden">
      <div className="relative border-b border-white/[0.07]">
        <SignatureVehicleImage vehicle={vehicle} />
        <span className="absolute start-4 top-4 inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-black/55 px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-white/90 backdrop-blur-md">
          {vehicle.category.name}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <h3 className="font-display text-[19px] font-extrabold leading-tight tracking-[-0.025em] text-ivory sm:text-[21px]">
          {vehicle.brand} {vehicle.model}
        </h3>
        <p className="mt-1.5 text-[11px] font-medium uppercase tracking-[0.11em] text-on-night-faint tnum">
          {vehicle.year}
          {vehicle.color && (
            <>
              <span className="mx-1.5 text-white/20" aria-hidden="true">
                /
              </span>
              {vehicle.color}
            </>
          )}
          <span className="mx-1.5 text-white/20" aria-hidden="true">
            /
          </span>
          <span className="capitalize">{vehicle.transmission}</span>
        </p>

        <div className="mt-auto flex items-end justify-between gap-3 border-t border-white/[0.07] pt-4">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-on-night-faint">
              {t.common.from}
            </p>
            <p className="mt-1 font-display text-[22px] font-extrabold leading-none tracking-[-0.03em] text-ivory tnum">
              {formatMAD(vehicle.category.basePriceDay)}
              <span className="ms-1 align-middle text-[11px] font-medium tracking-normal text-on-night-faint">
                {t.common.perDay}
              </span>
            </p>
          </div>
          <Link
            href={href}
            className="inline-flex h-11 shrink-0 items-center gap-2 rounded-full bg-red px-4 text-[13px] font-semibold text-white transition-colors duration-200 hover:bg-red-deep"
          >
            {isVehicleBookable(vehicle.status) ? t.common.reserve : t.common.seeDetails}
            <ArrowRight className="rtl-flip h-3.5 w-3.5" strokeWidth={2.2} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}

/**
 * Visuel du haut de flotte — la photo réelle du véhicule si la base en
 * fournit une, sinon une plaque d'atelier : encre, monogramme, filet
 * rouge. Aucune illustration générique, aucun visuel inventé.
 */
function SignatureVehicleImage({ vehicle }: { vehicle: PublicVehicle }) {
  const hasPhoto =
    !!vehicle.imageUrl &&
    (vehicle.imageUrl.startsWith("http") ||
      vehicle.imageUrl.startsWith("/") ||
      vehicle.imageUrl.startsWith("data:"));

  return (
    <div className="relative aspect-[16/9] w-full overflow-hidden bg-graphite">
      {hasPhoto ? (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={vehicle.imageUrl!}
          alt={`${vehicle.brand} ${vehicle.model} — ${vehicle.category.name} AHMED RED CAR`}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover object-center"
        />
      ) : (
        <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[linear-gradient(155deg,#232327_0%,#16161b_52%,#0e0e12_100%)]">
          <div
            className="absolute inset-0 opacity-[0.07] [background-image:radial-gradient(circle_at_28%_20%,#ffffff_0,transparent_48%)]"
            aria-hidden="true"
          />
          <span
            className="absolute inset-x-10 top-0 h-px bg-white/10"
            aria-hidden="true"
          />
          <div className="relative flex flex-col items-center gap-2">
            <span className="font-display text-[1.35rem] font-extrabold uppercase leading-none tracking-[0.12em] text-ivory/85">
              {vehicle.brand.charAt(0)}
              {vehicle.model.charAt(0)}
            </span>
            <span className="h-px w-6 bg-red-true/70" aria-hidden="true" />
            <span className="text-[8.5px] font-semibold uppercase tracking-[0.24em] text-ivory/35">
              {vehicle.color || vehicle.category.name}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================
// POURQUOI AHMED RED CAR — registre à filets, pas un empilement
// de cartes identiques : une colonne sur mobile, trois sur grand
// écran, et l'index numérique comme seule ponctuation.
// ============================================================
export function AdvantagesSection() {
  const { t } = useI18n();
  return (
    <section className="bg-ivory py-14 sm:py-16 lg:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <p className="arc-eyebrow flex items-center gap-2.5 text-[10.5px] font-semibold uppercase tracking-[0.22em] text-red-deep">
            <span className="h-[2px] w-6 shrink-0 bg-red-true" aria-hidden="true" />
            {t.advantages.eyebrow}
          </p>
          <h2 className="mt-3 max-w-2xl font-display text-[1.75rem] font-extrabold leading-[1.1] tracking-[-0.035em] text-foreground sm:text-[2.1rem] lg:text-[2.5rem]">
            {t.advantages.title}
          </h2>
        </Reveal>

        <div className="mt-8 grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-border bg-border sm:mt-10 lg:grid-cols-3">
          {t.advantages.items.map((a, idx) => {
            const Icon = advantages[idx]?.icon;
            return (
              <Reveal key={idx} delay={idx * 45} className="min-w-0">
                <div className="h-full bg-surface p-6 transition-colors duration-300 hover:bg-warm-white sm:p-7">
                  <div className="flex items-center justify-between">
                    <span className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-foreground-faint tnum">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    {Icon && (
                      <Icon
                        className="h-[18px] w-[18px] text-red-deep"
                        strokeWidth={1.8}
                        aria-hidden="true"
                      />
                    )}
                  </div>
                  <h3 className="mt-4 font-display text-[16px] font-bold leading-snug tracking-[-0.015em] text-foreground">
                    {a.title}
                  </h3>
                  <p className="mt-2 text-[13.5px] leading-6 text-foreground-soft">{a.desc}</p>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

// ============================================================
// SERVICES & POINTS DE RENDEZ-VOUS — deux registres sur encre.
// Les six services et les six lieux sont ceux du projet : aucune
// entrée ajoutée.
// ============================================================
export function ServicesSection() {
  const { t } = useI18n();
  return (
    <section className="bg-ink py-14 text-ivory sm:py-16 lg:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <p className="arc-eyebrow flex items-center gap-2.5 text-[10.5px] font-semibold uppercase tracking-[0.22em] text-red-lift">
            <span className="h-[2px] w-6 shrink-0 bg-red-true" aria-hidden="true" />
            {t.services.eyebrow}
          </p>
          <h2 className="mt-3 max-w-2xl font-display text-[1.75rem] font-extrabold leading-[1.1] tracking-[-0.035em] text-white sm:text-[2.1rem] lg:text-[2.5rem]">
            {t.services.title}
          </h2>
        </Reveal>

        <div className="mt-8 grid grid-cols-1 gap-x-12 sm:mt-10 lg:grid-cols-2">
          {t.services.items.map((s, idx) => {
            const Icon = services[idx]?.icon;
            return (
              <Reveal key={idx} delay={Math.min(idx, 3) * 45}>
                <div className="flex items-start gap-4 border-b border-white/[0.07] py-5 sm:gap-5">
                  {Icon && (
                    <Icon
                      className="mt-0.5 h-[18px] w-[18px] shrink-0 text-red-lift"
                      strokeWidth={1.8}
                      aria-hidden="true"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <h3 className="font-display text-[15.5px] font-bold leading-snug tracking-[-0.015em] text-ivory">
                      {s.title}
                    </h3>
                    <p className="mt-1.5 text-[13px] leading-6 text-on-night-soft">{s.desc}</p>
                  </div>
                  <span className="hidden self-center text-[10.5px] font-semibold tabular-nums text-on-night-faint sm:block">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                </div>
              </Reveal>
            );
          })}
        </div>

        {/* Points de rendez-vous — les lieux réellement proposés par le
            moteur de réservation. */}
        <Reveal delay={60}>
          <div className="mt-10 border-t border-white/[0.07] pt-8">
            <p className="flex items-center gap-2.5 text-[10.5px] font-semibold uppercase tracking-[0.22em] text-on-night-faint">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-red-lift" strokeWidth={2} aria-hidden="true" />
              {t.home.locations}
            </p>
            <ul className="mt-4 grid grid-cols-1 gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
              {pickupLocations.map((l) => (
                <li
                  key={l}
                  className="flex items-center gap-2.5 border-b border-white/[0.05] py-3 text-[13.5px] text-on-night-soft"
                >
                  <span className="h-1 w-1 shrink-0 rounded-full bg-red-true" aria-hidden="true" />
                  {l}
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

// ============================================================
// PROCESS — quatre temps. Mobile : une ligne de fuite verticale
// avec filet et marqueurs. Desktop : quatre colonnes.
// ============================================================
export function ProcessSection() {
  const { t } = useI18n();
  return (
    <section className="bg-warm-white py-14 sm:py-16 lg:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <p className="arc-eyebrow flex items-center gap-2.5 text-[10.5px] font-semibold uppercase tracking-[0.22em] text-red-deep">
            <span className="h-[2px] w-6 shrink-0 bg-red-true" aria-hidden="true" />
            {t.process.eyebrow}
          </p>
          <h2 className="mt-3 max-w-2xl font-display text-[1.75rem] font-extrabold leading-[1.1] tracking-[-0.035em] text-foreground sm:text-[2.1rem] lg:text-[2.5rem]">
            {t.process.title}
          </h2>
        </Reveal>

        <ol className="mt-8 sm:mt-10 lg:grid lg:grid-cols-4 lg:gap-6">
          {t.process.steps.map((p, i) => (
            <li
              key={i}
              className="relative border-s border-border pb-7 ps-6 last:pb-0 lg:border-s-0 lg:pb-0 lg:ps-0"
            >
              {/* Marqueur : sur la ligne de fuite verticale (mobile),
                  à cheval sur le filet supérieur (desktop). */}
              <span
                className="absolute start-[-4.5px] top-[8px] h-2 w-2 rounded-full bg-red-true lg:start-0 lg:top-[-4px]"
                aria-hidden="true"
              />
              <div className="lg:border-t lg:border-border lg:pt-5">
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em] text-foreground-faint tnum">
                  {bookingProcess[i]?.step ?? String(i + 1).padStart(2, "0")}
                </p>
                <h3 className="mt-2.5 font-display text-[16px] font-bold leading-snug tracking-[-0.015em] text-foreground lg:mt-3">
                  {p.title}
                </h3>
                <p className="mt-2 text-[13.5px] leading-6 text-foreground-soft lg:pe-4">{p.desc}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

// ============================================================
// TÉMOIGNAGES — rail éditorial sur mobile, trois colonnes sur
// desktop. Les citations sont celles du projet.
// ============================================================
export function TestimonialsSection() {
  const { t } = useI18n();
  return (
    <section className="bg-ivory py-14 sm:py-16 lg:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <p className="arc-eyebrow flex items-center gap-2.5 text-[10.5px] font-semibold uppercase tracking-[0.22em] text-red-deep">
            <span className="h-[2px] w-6 shrink-0 bg-red-true" aria-hidden="true" />
            {t.testimonials.eyebrow}
          </p>
          <h2 className="mt-3 max-w-2xl font-display text-[1.75rem] font-extrabold leading-[1.1] tracking-[-0.035em] text-foreground sm:text-[2.1rem] lg:text-[2.5rem]">
            {t.testimonials.title}
          </h2>
        </Reveal>

        <div className="snap-rail -mx-4 mt-8 gap-4 px-4 pb-1 sm:-mx-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-3 lg:gap-6 lg:overflow-visible lg:px-0 lg:pb-0">
          {t.testimonials.items.map((tm, idx) => (
            <Reveal
              key={idx}
              delay={idx * 60}
              className="w-[85%] max-w-[22rem] shrink-0 sm:w-[62%] md:w-[46%] lg:w-auto"
            >
              <figure className="flex h-full flex-col rounded-2xl border border-border bg-surface p-6 shadow-soft sm:p-7">
                <div className="flex items-center gap-0.5" aria-hidden="true">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className="h-3.5 w-3.5 fill-red text-red" />
                  ))}
                </div>
                <blockquote className="mt-4 flex-1 text-[14px] leading-7 text-foreground-soft">
                  “{tm.quote}”
                </blockquote>
                <figcaption className="mt-6 flex items-center gap-3 border-t border-border pt-5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ink font-display text-[11px] font-bold text-ivory">
                    {tm.name
                      .split(" ")
                      .map((w) => w[0])
                      .join("")}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-[13px] font-semibold text-foreground">
                      {tm.name}
                    </span>
                    <span className="block truncate text-[11.5px] text-foreground-faint">
                      {tm.role}
                    </span>
                  </span>
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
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
    <section className="bg-warm-white py-14 sm:py-16 lg:py-20">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <p className="arc-eyebrow flex items-center gap-2.5 text-[10.5px] font-semibold uppercase tracking-[0.22em] text-red-deep">
            <span className="h-[2px] w-6 shrink-0 bg-red-true" aria-hidden="true" />
            {t.faq.eyebrow}
          </p>
          <h2 className="mt-3 font-display text-[1.75rem] font-extrabold leading-[1.1] tracking-[-0.035em] text-foreground sm:text-[2.1rem] lg:text-[2.5rem]">
            {t.faq.title}
          </h2>
        </Reveal>

        <div className="mt-8 border-t border-border-strong/60 sm:mt-10">
          {t.faq.items.map((f, idx) => (
            <details key={idx} className="group border-b border-border-strong/60">
              <summary className="flex min-h-[56px] cursor-pointer list-none items-center justify-between gap-4 py-4 text-[14.5px] font-semibold text-foreground transition-colors hover:text-red-deep [&::-webkit-details-marker]:hidden sm:text-[15px]">
                {f.q}
                <ChevronDown
                  className="h-5 w-5 shrink-0 text-foreground-faint transition-transform duration-200 group-open:rotate-180 group-open:text-red"
                  aria-hidden="true"
                />
              </summary>
              <p className="max-w-2xl pb-6 pe-8 text-[13.5px] leading-7 text-foreground-soft">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

// ============================================================
// CONTACT + DERNIÈRE ACTION — une seule lame d'encre qui conclut
// la page : les coordonnées réelles, deux actions directes, puis
// l'appel final. Sur mobile, les coordonnées passent avant tout.
// ============================================================
export function ContactSection({ agency }: { agency?: Agency | null }) {
  const { t } = useI18n();
  const phone = agency?.phone?.trim() || "+212 661 412759";
  const email = agency?.email?.trim() || "contact@ahmed-red-cars.ma";
  const address = agency?.address?.trim()
    ? `${agency.address}${agency.city ? `, ${agency.city}` : ""}`
    : "12 Bd Mohammed V, Rabat-Salé";
  const waNumber = phone.replace(/[^0-9]/g, "");

  const rows = [
    {
      icon: MapPin,
      label: t.contact.address,
      value: address,
      href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`,
      external: true,
    },
    { icon: Phone, label: t.contact.phone, value: phone, href: `tel:${phone}`, ltr: true },
    { icon: Mail, label: t.contact.email, value: email, href: `mailto:${email}` },
    { icon: Clock, label: t.contact.hours, value: "8h – 20h", ltr: true },
  ];

  return (
    <section className="bg-ink text-ivory">
      <div>
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          <Reveal>
            <p className="arc-eyebrow flex items-center gap-2.5 text-[10.5px] font-semibold uppercase tracking-[0.22em] text-red-lift">
              <span className="h-[2px] w-6 shrink-0 bg-red-true" aria-hidden="true" />
              {t.contact.eyebrow}
            </p>
            <h2 className="mt-3 max-w-2xl font-display text-[1.75rem] font-extrabold leading-[1.1] tracking-[-0.035em] text-white sm:text-[2.1rem] lg:text-[2.5rem]">
              {t.contact.title}
            </h2>
          </Reveal>

          <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16">
            {/* Coordonnées — registre à filets, une seule hiérarchie. */}
            <Reveal delay={60}>
              <dl className="border-t border-white/[0.07]">
                {rows.map((r) => (
                  <div
                    key={r.label}
                    className="flex items-start gap-4 border-b border-white/[0.07] py-4"
                  >
                    <r.icon
                      className="mt-0.5 h-4 w-4 shrink-0 text-on-night-faint"
                      strokeWidth={1.8}
                      aria-hidden="true"
                    />
                    <dt className="w-[5.5rem] shrink-0 text-[10.5px] font-semibold uppercase tracking-[0.11em] text-on-night-faint">
                      {r.label}
                    </dt>
                    <dd className="min-w-0 flex-1 text-[13.5px] font-medium leading-6 text-ivory">
                      {r.href ? (
                        <a
                          href={r.href}
                          dir={r.ltr ? "ltr" : undefined}
                          {...(r.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                          className="transition-colors hover:text-red-lift"
                        >
                          {r.value}
                        </a>
                      ) : (
                        <span dir={r.ltr ? "ltr" : undefined} className="tabular-nums">
                          {r.value}
                        </span>
                      )}
                    </dd>
                  </div>
                ))}
              </dl>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <a href={`tel:${phone}`} className="inline-flex">
                  <Button variant="light" size="md">
                    <PhoneCall className="h-4 w-4" strokeWidth={2} />
                    <span dir="ltr" className="tabular-nums">
                      {phone}
                    </span>
                  </Button>
                </a>
                <a
                  href={`https://wa.me/${waNumber}?text=${encodeURIComponent(t.common.whatsappMsg)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 items-center gap-2 rounded-full bg-[#1FA855] px-5 text-sm font-semibold text-white transition-[filter,transform] duration-200 hover:brightness-105 active:scale-[0.98]"
                >
                  <WhatsAppGlyph className="h-4 w-4" />
                  WhatsApp
                </a>
              </div>
            </Reveal>

            {/* Livraison — les zones réelles du projet. */}
            <Reveal delay={120}>
              <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] p-6 sm:p-7">
                <div className="h-[2px] w-10 bg-red-true" aria-hidden="true" />
                <h3 className="mt-5 font-display text-[19px] font-bold tracking-[-0.02em] text-white">
                  {t.contact.deliveryTitle}
                </h3>
                <p className="mt-3 text-[13.5px] leading-6 text-on-night-soft">
                  {t.contact.deliveryDesc}
                </p>

                {/* Zones de livraison : les lieux réels du projet. */}
                <ul className="mt-5 flex flex-wrap gap-2">
                  {t.contact.zones.map((zone) => (
                    <li
                      key={zone}
                      className="inline-flex items-center rounded-full border border-white/[0.09] bg-white/[0.03] px-3 py-1.5 text-[11.5px] font-medium text-on-night-soft"
                    >
                      {zone}
                    </li>
                  ))}
                </ul>

                <Link
                  href="/contact"
                  className="link-night mt-6 inline-flex text-[13.5px]"
                >
                  {t.contact.send}
                  <ArrowUpRight className="h-4 w-4" strokeWidth={2} />
                </Link>
              </div>
            </Reveal>
          </div>

          {/* ————— DERNIÈRE ACTION —————
              Un seul battement pour finir : un filet, un énoncé, une
              action. Aucun décor, aucun halo. */}
          <Reveal delay={60}>
            <div className="mt-14 border-t border-white/[0.07] pt-12 sm:mt-16 lg:mt-20 lg:pt-14">
              <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
                <div className="max-w-2xl">
                  <p className="arc-eyebrow flex items-center gap-2.5 text-[10.5px] font-semibold uppercase tracking-[0.22em] text-red-lift">
                    <span className="h-[2px] w-6 shrink-0 bg-red-true" aria-hidden="true" />
                    {t.finalCta.eyebrow}
                  </p>
                  <h3 className="mt-3 font-display text-[1.6rem] font-extrabold leading-[1.08] tracking-[-0.04em] text-white sm:text-[2rem] lg:text-[2.35rem]">
                    {t.finalCta.title}
                  </h3>
                  <p className="mt-3 max-w-xl text-[14px] leading-6 text-on-night-soft sm:text-[15px] sm:leading-7">
                    {t.finalCta.desc}
                  </p>
                </div>
                <div className="shrink-0">
                  <Link href="/vehicules" className="block">
                    <Button variant="primary" size="lg" className="w-full lg:w-auto">
                      <CalendarCheck className="h-4 w-4" strokeWidth={2.2} />
                      {t.finalCta.cta}
                    </Button>
                  </Link>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
