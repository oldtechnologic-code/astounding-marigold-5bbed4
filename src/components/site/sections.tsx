"use client";

import type { CSSProperties } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
// `getImageProps` sert l'art direction du hero par `<picture>` : c'est le
// seul moyen de ne télécharger QUE le format utile (portrait sur mobile,
// paysage sur grand écran) tout en gardant l'optimiseur Next.
import { getImageProps } from "next/image";
import heroArcheMobile from "@public/hero-arche-208-corsa-mobile.jpg";
import heroArcheDesktop from "@public/hero-arche-208-corsa.jpg";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarCheck,
  Check,
  ChevronDown,
  Clock,
  Headset,
  Mail,
  MapPin,
  Phone,
  PhoneCall,
  SprayCan,
  Star,
} from "lucide-react";
import { advantages, services, bookingProcess, pickupLocations } from "@/lib/content";
import { FleetSearchForm } from "@/components/site/fleet-search";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/components/site/i18n-provider";
import { VehicleCard, SignatureVehicleCard } from "@/components/site/vehicle-card";
import type { Agency, PublicVehicle } from "@/lib/types";
import { WhatsAppGlyph } from "@/components/site/whatsapp-glyph";
import { useLiveVehicles } from "@/components/site/use-live-vehicles";
import { useAutoAdvanceRail } from "@/components/site/use-auto-advance-rail";
import { useHeroParallax } from "@/components/site/use-hero-parallax";
import { Reveal } from "@/components/site/reveal";
import { Eyebrow } from "@/components/site/eyebrow";
import { TestimonialsCarousel } from "@/components/site/testimonials-carousel";
import { isVehicleBookable } from "@/lib/vehicle-status";
import { formatMAD } from "@/lib/format";
import { vehicleSlug } from "@/lib/utils";

// ============================================================
// HERO — PREMIUM AUTOMOTIVE STANDARD
// Photographie « arche mauresque » : Peugeot 208 noire 2025 et
// Opel Corsa grise 2025 sous arche sculptée, soleil couchant
// à travers l'arche — Rabat.
// Mobile-first : composition portrait (3:4) par défaut sur
// mobile, composition paysage (16:9) à partir de lg.
//
// La photographie est PERMANENTE : elle est demandée en priorité
// (art direction par `<picture>`, donc un seul fichier téléchargé
// par format), elle se pose à l'ouverture, puis se déplace d'une
// parallaxe de 18 px pendant la traversée du hero.
// Le voile est plus léger qu'avant (0,30 en desktop) : l'architecture
// marocaine reste lisible ; la lisibilité du titre est garantie par
// un très léger contre-jour radial, sans aplat uniforme.
// ============================================================
const HERO_ALT =
  "Au coucher du soleil sous une arche mauresque sculptée, une Peugeot 208 noire 2025 et une Opel Corsa grise 2025 garées sur un parvis pavé — tour Hassan et palmiers visibles à travers l'arche, Rabat";

/** Art direction : un seul visuel téléchargé selon le format. */
function heroImageSources() {
  const common = { alt: HERO_ALT, sizes: "100vw", quality: 74 };
  const desktop = getImageProps({ ...common, src: heroArcheDesktop });
  const mobile = getImageProps({ ...common, src: heroArcheMobile });
  return {
    desktop: desktop.props.srcSet,
    mobile: mobile.props.srcSet,
    mobileFallback: mobile.props.src,
  };
}

export function Hero() {
  const { t, dir } = useI18n();
  const parallaxRef = useHeroParallax<HTMLElement>(18);
  const sources = heroImageSources();
  const delay = (ms: number) => ({ "--d": `${ms}ms` } as CSSProperties);

  return (
    <section
      ref={parallaxRef}
      className="relative isolate flex min-h-[560px] flex-col overflow-hidden bg-[#33291f] text-white sm:min-h-[600px] lg:min-h-[680px] xl:min-h-[740px]"
    >
      {/* Photographie — permanente. Le conteneur porte la parallaxe, le
          cadre intérieur porte la pose d'ouverture : les deux mouvements
          ne se marchent jamais dessus. */}
      <div className="hero-media">
        <picture>
          <source media="(min-width: 1024px)" srcSet={sources.desktop} sizes="100vw" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={sources.mobileFallback}
            srcSet={sources.mobile}
            sizes="100vw"
            alt={HERO_ALT}
            width={896}
            height={1200}
            decoding="async"
            fetchPriority="high"
            loading="eager"
            className="hero-media__frame absolute inset-0 h-full w-full object-cover object-center lg:object-[50%_45%] xl:object-[50%_48%]"
          />
        </picture>
      </div>

      {/* Voile — plus léger qu'auparavant : l'arche et les voitures
          gardent leur matière. Un peu plus dense en bas, là où le CTA
          blanc doit rester net, et en haut sous l'en-tête. */}
      <div
        className="absolute inset-0 bg-[linear-gradient(180deg,rgba(8,8,10,0.5)_0%,rgba(8,8,10,0.34)_34%,rgba(8,8,10,0.32)_62%,rgba(8,8,10,0.58)_100%)] lg:bg-[linear-gradient(180deg,rgba(8,8,10,0.42)_0%,rgba(8,8,10,0.26)_34%,rgba(8,8,10,0.26)_62%,rgba(8,8,10,0.5)_100%)]"
        aria-hidden="true"
      />
      {/* Contre-jour radial : garantit le contraste du titre sur le ciel,
          sans redevenir un aplat. Sa portée est volontairement large
          pour rester invisible en tant que forme. */}
      <div
        className="pointer-events-none absolute inset-x-[-20%] top-[18%] h-[62%] bg-[radial-gradient(closest-side,rgba(8,8,10,0.46),rgba(8,8,10,0)_100%)] lg:inset-x-[6%]"
        aria-hidden="true"
      />
      {/* Fondu vers la page : la route termine la photographie sans
          arête. Il prolonge la lame blanche de la section réservation. */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-36 bg-[linear-gradient(180deg,rgba(255,255,255,0)_0%,rgba(255,255,255,0.9)_100%)] sm:h-40 lg:h-44"
        aria-hidden="true"
      />

      {/* Contenu — espacement intentionnel sous le header, véhicules préservés */}
      <div className="relative z-20 mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 sm:px-6 lg:px-8 pt-[calc(var(--header-h)+28px)] sm:pt-[calc(var(--header-h)+36px)] lg:pt-[calc(var(--header-h)+48px)] pb-[128px] sm:pb-[144px] lg:pb-[160px]">
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          {/* Eyebrow — le repère géographique, discret, qui met le titre
              en valeur au lieu de le concurrencer. */}
          <p
            className="hero-rise flex max-w-[34ch] items-center gap-2.5 text-[10px] font-medium uppercase leading-4 tracking-[0.18em] text-white/62 sm:max-w-none sm:text-[10.5px] sm:tracking-[0.2em]"
            style={delay(40)}
          >
            <span className="hidden h-[2px] w-5 shrink-0 bg-red-lift/80 sm:block" aria-hidden="true" />
            {t.hero.immersive.kicker}
          </p>

          {/* Headline — focal point editorial. Archivo, gras extrême,
              interlettre resserrée : le bloc se pose, la lettre se
              ferme pendant l'apparition. */}
          <h1
            className="arc-hero-title arc-title-rise mx-auto mt-6 max-w-[11ch] text-balance font-hero text-[clamp(2.5rem,10.4vw,3.35rem)] font-black uppercase leading-[0.9] tracking-[-0.022em] text-white [text-shadow:0_2px_24px_rgba(0,0,0,0.34)] sm:mt-7 sm:max-w-[13ch] sm:text-[clamp(3rem,6vw,4rem)] lg:text-[4.35rem] lg:tracking-[-0.024em] xl:text-[4.9rem]"
            style={
              {
                "--d": "110ms",
                "--title-track": dir === "rtl" ? "0em" : "-0.024em",
              } as CSSProperties
            }
          >
            {t.hero.immersive.title}
          </h1>

          {/* Filet de signature : bordeaux prolongé d'un segment
              champagne — la seule pointe d'or du premier écran. */}
          <span
            className="hero-rise mt-7 flex h-[2px] w-16 items-stretch overflow-hidden rounded-full sm:mt-8 sm:w-20"
            style={delay(210)}
            aria-hidden="true"
          >
            <span className="h-full flex-1 bg-red" />
            <span className="h-full w-1/4 bg-gold/80" />
          </span>

          {/* CTA — blanc premium, tappable, radius raffiné, liseré
              champagne au survol. */}
          <div className="hero-rise mt-8 flex justify-center sm:mt-9" style={delay(270)}>
            <Link
              href="#reservation"
              className="group inline-flex h-12 items-center justify-center gap-2.5 rounded-full border border-gold/40 bg-white px-8 text-[14px] font-bold tracking-[-0.01em] text-ink shadow-[0_8px_20px_-10px_rgba(0,0,0,0.42),0_1px_2px_rgba(0,0,0,0.08)] ring-1 ring-inset ring-black/[0.04] transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#fdfbf6] hover:border-gold hover:shadow-[0_16px_34px_-14px_rgba(201,164,76,0.35)] hover:ring-gold/45 active:scale-[0.985] sm:h-[52px] sm:px-9 sm:text-[15px]"
            >
              {t.hero.ctaPrimary.toUpperCase()}
              <ArrowRight className="h-4 w-4 text-gold-deep transition-transform duration-300 group-hover:translate-x-1" strokeWidth={2.2} />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

// ============================================================
// RÉSERVATION RAPIDE — transition architecturale premium
// Fond blanc unique, coupe franche, overlap contrôlé 30–40px mobile,
// carte ancrée, hiérarchie resserrée.
// ============================================================
export function QuickBooking() {
  const { t } = useI18n();
  return (
    <section className="relative bg-background">
      {/* Overlap contrôlé : la section chevauche le hero de 72px mobile
          pour permettre à la carte de chevaucher le hero de 32px sans
          recouvrir le label/titre. Le fond ivoire couvre 72px de route,
          pas les véhicules (object-position 42% garde les voitures haut). */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mt-[-72px] sm:mt-[-80px] lg:mt-[-88px] relative z-10 pt-3 sm:pt-4 lg:pt-5 pb-8 sm:pb-9 lg:pb-11">
        <Reveal>
          <div className="max-w-xl">
            <Eyebrow>{t.booking.eyebrow}</Eyebrow>
            <h2 className="arc-section-title mt-2.5 text-foreground sm:mt-3">
              {t.booking.title}
            </h2>
          </div>
        </Reveal>

        <Reveal delay={70}>
          {/* Carte premium — liseré or champagne et ombre portée soignée */}
          <div
            id="reservation"
            className="relative mt-5 scroll-mt-[calc(var(--header-h)+1rem)] overflow-hidden rounded-[20px] border border-gold/30 bg-white shadow-[0_12px_32px_-14px_rgba(201,164,76,0.18),0_4px_12px_-3px_rgba(0,0,0,0.06)] sm:mt-6 sm:rounded-[22px] lg:rounded-[24px]"
          >
            {/* Header noir — proportions raffinées, responsive sans collision */}
            <div className="flex flex-col gap-2.5 border-b border-border bg-surface-muted/60 px-5 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:px-6 sm:py-3.5">
              <p className="flex items-center gap-2.5 text-[10.5px] font-semibold uppercase tracking-[0.20em] text-foreground">
                <span className="h-[2px] w-5 shrink-0 bg-red-true" aria-hidden="true" />
                {t.booking.subt}
              </p>
              <p className="flex items-center gap-2 text-[11px] font-medium leading-none text-foreground-soft">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-ok" aria-hidden="true" />
                {t.hero.live}
              </p>
            </div>
            <FleetSearchForm />
          </div>
        </Reveal>

        {/* Garanties — hiérarchie resserrée, premium */}
        <Reveal delay={120}>
          <ul className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2.5 sm:gap-x-6">
            {t.home.guaranteeItems.map((g) => (
              <li
                key={g}
                className="flex items-center gap-2 text-[12.5px] font-medium leading-5 text-foreground-soft sm:text-[13px]"
              >
                <span className="flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full bg-ok-bg ring-1 ring-ok-border">
                  <Check className="h-2.5 w-2.5 shrink-0 text-ok" strokeWidth={3} aria-hidden="true" />
                </span>
                {g}
              </li>
            ))}
          </ul>
          <p className="mt-3.5 text-[11px] leading-5 text-foreground-faint">
            Tarifs HT affichés · TVA 20 % détaillée · Aucun frais caché · Paiement sécurisé
          </p>
        </Reveal>
      </div>
    </section>
  );
}

// ============================================================
// TÉMOIGNAGE HERO — déplacé sous la fold, après booking.
// Avatar à monogramme cerclé d'or + étoiles champagne : un seul avis,
// mais un avis qui a l'air d'en valoir 250.
// ============================================================
export function HeroTestimonial() {
  const { t } = useI18n();
  return (
    <section className="bg-background pb-8 pt-1 sm:pb-9 lg:pb-11">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="mx-auto flex max-w-[600px] items-start gap-4 rounded-[1.15rem] border border-border bg-surface px-5 py-4 shadow-[var(--shadow-card)] sm:items-center sm:px-6 sm:py-5">
            {/* Avatar rond avec initiales */}
            <div className="flex shrink-0 items-center gap-3 sm:gap-3.5">
              <span
                className="flex h-11 w-11 items-center justify-center rounded-full bg-ink font-display text-[12px] font-bold tracking-[0.02em] text-ivory ring-1 ring-gold/40"
                aria-hidden="true"
              >
                YB
              </span>
              <div className="sm:hidden">
                <div className="flex items-center gap-0.5" aria-hidden="true">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className="h-3.5 w-3.5 fill-gold text-gold" />
                  ))}
                </div>
                <p className="mt-1 text-[11px] font-semibold text-foreground">
                  {t.hero.immersive.testimonialName}
                  <span className="ms-1.5 text-[10px] font-medium text-foreground-faint">· Vérifié</span>
                </p>
              </div>
            </div>

            <div className="min-w-0 flex-1">
              {/* Desktop : étoiles + nom sur une ligne */}
              <div className="hidden items-center gap-2 sm:flex">
                <div className="flex items-center gap-0.5" aria-hidden="true">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className="h-3.5 w-3.5 fill-gold text-gold" />
                  ))}
                </div>
                <p className="text-[12px] font-semibold text-foreground">
                  {t.hero.immersive.testimonialName}
                  <span className="ms-2 inline-flex items-center rounded-full bg-ok-bg px-2 py-0.5 text-[10px] font-medium text-ok ring-1 ring-ok-border">
                    Vérifié · 250+ avis
                  </span>
                </p>
              </div>

              <blockquote className="text-[13.5px] font-medium leading-6 text-foreground-soft sm:mt-1.5 sm:text-[14px] sm:leading-7">
                “{t.hero.immersive.testimonialQuote}”
              </blockquote>
              {/* Mobile : badge vérifié sous la citation */}
              <p className="mt-2 inline-flex items-center rounded-full bg-ok-bg px-2 py-0.5 text-[10px] font-medium text-ok ring-1 ring-ok-border sm:hidden">
                Vérifié · 4,8/5 · 250+ avis
              </p>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

// ============================================================
// CHIFFRES — bande d'encre à filets. TVA déclassée : n'est plus
// un gros chiffre, devient disclaimer légal près du CTA.
// On garde 3 stats réelles : véhicules, catégories, support.
// ============================================================
export function StatsBar({ vehicles = [] }: { vehicles?: PublicVehicle[] }) {
  const { t } = useI18n();
  const fleetCount = vehicles.length;
  const categoryCount = new Set(vehicles.map((v) => v.category.name)).size;
  const stats = [
    { value: fleetCount > 0 ? String(fleetCount) : "—", label: t.stats.vehicles },
    { value: categoryCount > 0 ? String(categoryCount) : "—", label: t.stats.categories },
    { value: "7j/7", label: t.stats.support },
  ];
  return (
    <section className="border-y border-border bg-background">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <dl className="grid grid-cols-3 gap-px bg-border">
          {stats.map((s) => (
            <div key={s.label} className="group bg-background px-3 py-5 sm:px-6 lg:py-6 transition-colors duration-200 hover:bg-gold-soft/20">
              <dd className="font-display text-[1.45rem] font-extrabold leading-none tracking-[-0.03em] text-foreground tnum sm:text-[1.5rem] lg:text-[1.7rem]">
                {s.value}
              </dd>
              <dt className="mt-1.5 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-foreground-faint transition-colors duration-200 group-hover:text-gold-deep">
                <span className="h-1 w-1 rounded-full bg-gold/70" aria-hidden="true" />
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

  // Affordance du rail : progression réelle du défilement (0 → 1) pour
  // la barre sous les cartes. Le scrollLeft peut être négatif en RTL :
  // on travaille en valeur absolue.
  const railRef = useRef<HTMLDivElement | null>(null);
  const [railProgress, setRailProgress] = useState(0);

  useEffect(() => {
    const el = railRef.current;
    if (!el) return;
    const update = () => {
      const max = el.scrollWidth - el.clientWidth;
      if (max <= 1) {
        setRailProgress(1);
        return;
      }
      setRailProgress(Math.min(1, Math.max(0, Math.abs(el.scrollLeft) / max)));
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    const ro =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(update) : null;
    ro?.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      ro?.disconnect();
    };
  }, [vehicles.length]);
  // Sélection : les véhicules réellement disponibles, dans l'ordre de la
  // flotte. Aucun classement « populaire » inventé.
  // TOUTE la flotte disponible est dans le rail : le défilement automatique
  // doit passer par chaque véhicule, le nombre de cartes visibles à l'écran
  // ne limite jamais le nombre de positions.
  const available = useMemo(
    () => liveVehicles.filter((v) => v.status === "available"),
    [liveVehicles],
  );
  const shown = available;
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

  // Auto-défilement du rail : une carte toutes les 3 s, boucle sur la
  // première après la dernière, et priorité absolue au geste (appui, swipe,
  // molette, clavier suspendent l'avance). Comportement uniquement — aucune
  // classe, aucun repère visuel n'est touché.
  useAutoAdvanceRail(railRef, shown.length);

  return (
    <section className="bg-background py-12 sm:py-13 lg:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="flex flex-col gap-3.5 sm:flex-row sm:items-end sm:justify-between sm:gap-8">
            <div className="max-w-xl">
              <Eyebrow>{t.fleet.eyebrow}</Eyebrow>
              <h2 className="arc-section-title mt-3 text-foreground">
                {t.common.fleetPreviewTitle}
              </h2>
              <p className="mt-2.5 max-w-md text-[14px] leading-6 text-foreground-soft sm:text-[15px] sm:leading-7">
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
            <div className="relative mt-7">
              <div
                ref={railRef}
                className="snap-rail hide-scrollbar -mx-4 gap-3 scroll-p-4 px-4 pb-1 sm:-mx-6 sm:px-6 sm:scroll-p-6 lg:mx-0 lg:grid lg:grid-cols-3 lg:gap-6 lg:overflow-visible lg:px-0 lg:pb-0"
              >
                {/* Apparition en cascade : la carte entre au moment où
                    elle devient visible — y compris lorsqu'on la fait
                    venir au doigt dans le rail. */}
                {shown.map((v, i) => (
                  <Reveal
                    key={v.id}
                    delay={Math.min(i, 5) * 70}
                    className="reveal--card w-[80%] max-w-[20rem] shrink-0 sm:w-[62%] md:w-[46%] lg:w-auto"
                  >
                    <VehicleCard vehicle={v} className="h-full" />
                  </Reveal>
                ))}
              </div>
            </div>

            {/* Affordance de défilement : barre de progression contrastée
                (rouge de marque sur piste sable) + points de pagination.
                Purement indicatif — le geste reste le swipe. */}
            <div className="mt-4 lg:hidden" aria-hidden="true">
              <div className="relative h-[3px] overflow-hidden rounded-full bg-border-strong/70">
                <div
                  className="absolute inset-y-0 start-0 rounded-full bg-red transition-[width] duration-150 ease-out"
                  style={{ width: `${Math.max(railProgress * 100, 12)}%` }}
                />
              </div>
              <div className="mt-2.5 flex items-center justify-center gap-1.5">
                {shown.map((v, i) => {
                  const active =
                    shown.length > 1 &&
                    Math.round(railProgress * (shown.length - 1)) === i;
                  return (
                    <span
                      key={v.id}
                      className={`h-1.5 rounded-full transition-all duration-200 ${active ? "w-4 bg-red" : "w-1.5 bg-border-strong"}`}
                    />
                  );
                })}
              </div>
            </div>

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
              <ul className="mt-3 flex flex-wrap gap-1.5 sm:mt-4 sm:gap-2">
                {categories.map((c) => (
                  <li key={c}>
                    <Link
                      href={`/vehicules?categorie=${encodeURIComponent(c)}`}
                      className="inline-flex h-8 min-w-0 items-center whitespace-nowrap rounded-full border border-border bg-surface px-3 text-[11.5px] font-medium text-foreground-soft transition-colors duration-200 hover:border-border-strong hover:text-foreground sm:h-9 sm:px-3.5 sm:text-[12.5px]"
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
// Le fond reste le blanc unique du site : ce sont les deux cartes
// d'encre du haut de flotte (données réelles) qui portent la scène.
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
    <section className="relative isolate overflow-hidden bg-background">
      <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-13 lg:px-8 lg:py-16">
        <Reveal>
          <Eyebrow>{t.home.signature}</Eyebrow>
          <h2 className="arc-section-title mt-3 max-w-2xl text-foreground">
            {t.hero.tagline}
          </h2>
          <p className="mt-2.5 max-w-xl text-[14px] leading-6 text-foreground-soft sm:text-[15px] sm:leading-7">
            {t.home.topOfFleetDesc}
          </p>
        </Reveal>

        <div className="mt-7 grid grid-cols-1 gap-4 sm:mt-8 sm:grid-cols-2 sm:gap-5 lg:gap-6">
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

// ============================================================
// POURQUOI AHMED RED CAR — registre à filets, pas un empilement
// de cartes identiques : une colonne sur mobile, trois sur grand
// écran, et l'index numérique comme seule ponctuation.
// ============================================================
export function AdvantagesSection() {
  const { t } = useI18n();
  return (
    <section className="bg-background py-11 sm:py-12 lg:py-15">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <Eyebrow>{t.advantages.eyebrow}</Eyebrow>
          <h2 className="arc-section-title mt-3 max-w-2xl text-foreground">
            {t.advantages.title}
          </h2>
        </Reveal>

        {/* Six blocs, une seule trame. Hauteur resserrée (p-5 / p-6),
            médaille d'icône, chiffre fantôme en filigrane : chaque case
            porte du contenu au lieu d'être un carré vide. */}
        <div className="mt-7 grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-border bg-border sm:mt-8 lg:grid-cols-3">
          {t.advantages.items.map((a, idx) => {
            const Icon = advantages[idx]?.icon;
            return (
              <Reveal key={idx} delay={idx * 40} className="min-w-0">
                <div className="group relative h-full overflow-hidden bg-surface p-5 transition-colors duration-300 hover:bg-surface-muted/40 sm:p-6">
                  {/* Chiffre fantôme — la seule décoration, à 3,5 % d'encre. */}
                  <span
                    className="tnum pointer-events-none absolute -right-1 -top-4 select-none font-hero text-[4.75rem] font-black leading-none text-foreground/[0.035] transition-colors duration-500 group-hover:text-gold/20"
                    aria-hidden="true"
                  >
                    {String(idx + 1).padStart(2, "0")}
                  </span>

                  {Icon && (
                    <span className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-gold/35 bg-gold-soft/70 text-gold-deep shadow-[0_1px_3px_rgba(201,164,76,0.15)] transition-all duration-300 group-hover:scale-105 group-hover:border-gold group-hover:bg-gold-soft">
                      <Icon className="h-[18px] w-[18px]" strokeWidth={2} aria-hidden="true" />
                    </span>
                  )}

                  <h3 className="arc-block-title relative mt-4 text-foreground">{a.title}</h3>
                  <p className="relative mt-1.5 text-[13px] leading-6 text-foreground-soft">{a.desc}</p>

                  {/* Liseré champagne au pied du bloc, au survol. */}
                  <span
                    className="rule-gold absolute inset-x-5 bottom-0 h-px opacity-0 transition-opacity duration-500 group-hover:opacity-100"
                    aria-hidden="true"
                  />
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
    <section className="bg-background py-11 text-foreground sm:py-12 lg:py-15">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <Eyebrow>{t.services.eyebrow}</Eyebrow>
          <h2 className="arc-section-title mt-3 max-w-2xl text-foreground">{t.services.title}</h2>
        </Reveal>

        {/* Registre à filets, densifié : chaque service tient sur deux
            lignes, l'icône est portée par une médaille, et le liseré
            champagne marque la ligne survolée. */}
        <div className="mt-7 grid grid-cols-1 gap-x-10 sm:mt-8 lg:grid-cols-2">
          {t.services.items.map((s, idx) => {
            const Icon = services[idx]?.icon;
            return (
              <Reveal key={idx} delay={Math.min(idx, 3) * 40}>
                <div className="group relative flex items-start gap-4 border-b border-border py-4 transition-colors duration-200 hover:border-gold/40">
                  {Icon && (
                    <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gold/30 bg-gold-soft/60 text-gold-deep transition-all duration-300 group-hover:scale-105 group-hover:border-gold group-hover:bg-gold-soft">
                      <Icon className="h-[17px] w-[17px]" strokeWidth={1.9} aria-hidden="true" />
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <h3 className="arc-block-title text-foreground">{s.title}</h3>
                    <p className="mt-1 text-[13px] leading-6 text-foreground-soft">{s.desc}</p>
                  </div>
                  <span className="tnum hidden self-center text-[11px] font-bold text-gold-deep transition-colors duration-300 group-hover:text-red-deep sm:block">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <span
                    className="rule-gold absolute inset-x-0 bottom-0 h-px opacity-0 transition-opacity duration-500 group-hover:opacity-100"
                    aria-hidden="true"
                  />
                </div>
              </Reveal>
            );
          })}
        </div>

        {/* Points de rendez-vous — les lieux réellement proposés par
            le moteur de réservation. */}
        <Reveal delay={60}>
          <div className="mt-8 border-t border-border pt-6">
            <p className="flex items-center gap-2.5 text-[10.5px] font-semibold uppercase tracking-[0.22em] text-foreground-faint">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-red-deep" strokeWidth={2} aria-hidden="true" />
              {t.home.locations}
            </p>
            <ul className="mt-3.5 grid grid-cols-1 gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
              {pickupLocations.map((l) => (
                <li
                  key={l}
                  className="flex items-center gap-2.5 border-b border-border py-2.5 text-[13px] text-foreground-soft transition-colors duration-200 hover:text-foreground"
                >
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-gold" aria-hidden="true" />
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
    <section className="bg-background py-11 sm:py-12 lg:py-15">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <Eyebrow>{t.process.eyebrow}</Eyebrow>
          <h2 className="arc-section-title mt-3 max-w-2xl text-foreground">{t.process.title}</h2>
        </Reveal>

        <ol className="mt-7 sm:mt-8 lg:grid lg:grid-cols-4 lg:gap-6">
          {t.process.steps.map((p, i) => (
            <li
              key={i}
              className="relative border-s border-border pb-6 ps-6 last:pb-0 lg:border-s-0 lg:pb-0 lg:ps-0"
            >
              {/* Marqueur : sur la ligne de fuite verticale (mobile),
                  à cheval sur le filet supérieur (desktop). */}
              <span
                className="absolute start-[-5px] top-[8px] h-2.5 w-2.5 rounded-full bg-gold ring-4 ring-background lg:start-0 lg:top-[-5px]"
                aria-hidden="true"
              />
              <div className="lg:border-t lg:border-border lg:pt-4">
                <p className="tnum text-[11px] font-bold uppercase tracking-[0.2em] text-gold-deep">
                  {bookingProcess[i]?.step ?? String(i + 1).padStart(2, "0")}
                </p>
                <h3 className="arc-block-title mt-2 text-foreground lg:mt-2.5">{p.title}</h3>
                <p className="mt-1.5 text-[13px] leading-6 text-foreground-soft lg:pe-4">{p.desc}</p>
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
    <section className="bg-background py-11 sm:py-12 lg:py-15">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <Eyebrow>{t.testimonials.eyebrow}</Eyebrow>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between sm:gap-8">
            <h2 className="arc-section-title max-w-2xl text-foreground">{t.testimonials.title}</h2>
            <p className="flex items-center gap-2 text-[11.5px] font-medium uppercase tracking-[0.12em] text-foreground-faint sm:mb-1">
              <span className="flex items-center gap-0.5" aria-hidden="true">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className="h-3 w-3 fill-gold text-gold" />
                ))}
              </span>
              <span className="tnum">4,8/5 · 250+ avis</span>
            </p>
          </div>
        </Reveal>

        <TestimonialsCarousel items={t.testimonials.items} />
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
    <section className="bg-background py-11 sm:py-12 lg:py-15">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <Eyebrow>{t.faq.eyebrow}</Eyebrow>
          <h2 className="arc-section-title mt-3 text-foreground">{t.faq.title}</h2>
        </Reveal>

        <div className="mt-7 border-t border-border-strong/60 sm:mt-8">
          {t.faq.items.map((f, idx) => (
            <details key={idx} className="group border-b border-border-strong/60">
              <summary className="flex min-h-[54px] cursor-pointer list-none items-center justify-between gap-4 py-3.5 text-[14.5px] font-semibold text-foreground transition-colors hover:text-red-deep [&::-webkit-details-marker]:hidden sm:text-[15px]">
                {f.q}
                <ChevronDown
                  className="h-5 w-5 shrink-0 text-foreground-faint transition-transform duration-300 group-open:rotate-180 group-open:text-red"
                  aria-hidden="true"
                />
              </summary>
              <p className="max-w-2xl pb-5 pe-8 text-[13.5px] leading-7 text-foreground-soft">{f.a}</p>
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
    /* Lame d'encre : tout le texte appartient au REGISTRE SOMBRE
       (on-night / red-lift / filets blancs). Les jetons clairs
       (foreground, border, red-deep) sont réservés aux fonds blancs :
       les employer ici rendait les libellés invisibles. */
    <section className="band-dark relative isolate overflow-hidden text-on-night">
      {/* Entrée en matière : la page ne tombe plus d'un coup dans le noir.
          Le blanc de la section précédente se dissout sur les 96 premiers
          pixels, puis l'encre prend toute la place. */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-[linear-gradient(180deg,#ffffff_0%,rgba(255,255,255,0)_100%)]"
        aria-hidden="true"
      />
      <div className="relative">
        <div className="mx-auto max-w-7xl px-4 pb-14 pt-16 sm:px-6 sm:pb-15 sm:pt-18 lg:px-8 lg:pb-16 lg:pt-20">
          <Reveal>
            <Eyebrow tone="dark">{t.contact.eyebrow}</Eyebrow>
            <h2 className="arc-section-title mt-3 max-w-2xl text-ivory">
              {t.contact.title}
            </h2>
          </Reveal>

          <div className="mt-7 grid grid-cols-1 gap-9 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-14">
            {/* Coordonnées — registre à filets, une seule hiérarchie. */}
            <Reveal delay={60}>
              <dl className="border-t border-hairline-strong">
                {rows.map((r) => (
                  <div
                    key={r.label}
                    className="group flex items-start gap-4 border-b border-hairline py-3.5 transition-colors duration-300 hover:border-hairline-gold"
                  >
                    <r.icon
                      className="mt-0.5 h-4 w-4 shrink-0 text-on-night-faint"
                      strokeWidth={1.8}
                      aria-hidden="true"
                    />
                    <dt className="w-[5.5rem] shrink-0 text-[10.5px] font-semibold uppercase tracking-[0.11em] text-on-night-faint">
                      {r.label}
                    </dt>
                    <dd className="min-w-0 flex-1 text-[13.5px] font-medium leading-6 text-on-night">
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
                <a href={`tel:${phone}`} className="inline-flex focus-visible:outline-none">
                  <Button variant="outline-light" size="md" className="focus-visible:ring-offset-ink">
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
                  className="inline-flex h-11 items-center gap-2 rounded-full bg-[#1FA855] px-5 text-sm font-semibold text-white transition-[filter,transform] duration-200 hover:brightness-110 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-white/40 focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
                >
                  <WhatsAppGlyph className="h-4 w-4" />
                  WhatsApp
                </a>
              </div>
            </Reveal>

            {/* Livraison — les zones réelles du projet. */}
            <Reveal delay={120}>
              <div className="relative overflow-hidden rounded-2xl border border-hairline-strong bg-charcoal p-6 sm:p-7">
                <span className="flex h-[2px] w-10 overflow-hidden rounded-full" aria-hidden="true">
                  <span className="h-full flex-1 bg-red-lift" />
                  <span className="h-full w-1/3 bg-gold-lift/80" />
                </span>
                <h3 className="arc-block-title mt-4 text-[17px] text-ivory">
                  {t.contact.deliveryTitle}
                </h3>
                <p className="mt-2.5 text-[13.5px] leading-6 text-on-night-soft">
                  {t.contact.deliveryDesc}
                </p>

                {/* Zones de livraison : les lieux réels du projet. */}
                <ul className="mt-4 flex flex-wrap gap-2">
                  {t.contact.zones.map((zone) => (
                    <li
                      key={zone}
                      className="inline-flex items-center rounded-full border border-hairline-strong bg-white/[0.05] px-3 py-1.5 text-[11.5px] font-medium text-on-night-soft transition-colors duration-300 hover:border-hairline-gold"
                    >
                      {zone}
                    </li>
                  ))}
                </ul>

                <Link
                  href="/contact"
                  className="link-night mt-5 inline-flex text-[13.5px]"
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
            <div className="relative mt-12 border-t border-hairline-gold pt-10 sm:mt-14 lg:mt-16 lg:pt-12">
              <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
                <div className="max-w-2xl">
                  <Eyebrow tone="dark">{t.finalCta.eyebrow}</Eyebrow>
                  <h3 className="arc-section-title mt-3 text-ivory">{t.finalCta.title}</h3>
                  <p className="mt-3 max-w-xl text-[14px] leading-6 text-on-night-soft sm:text-[15px] sm:leading-7">
                    {t.finalCta.desc}
                  </p>
                </div>
                <div className="shrink-0">
                                <Link href="/vehicules" className="btn-satin inline-flex w-full select-none items-center justify-center gap-2 rounded-full font-semibold tracking-[-0.01em] text-white transition-all duration-300 ease-out hover:-translate-y-px active:scale-[0.985] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-offset-2 focus-visible:ring-offset-ink focus-visible:ring-red-lift/45 h-12 px-7 text-[15px] sm:h-13 lg:w-auto">
                <CalendarCheck className="h-4 w-4" strokeWidth={2.2} />
                {t.finalCta.cta}
              </Link>
                </div>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
      {/* Sortie de lame : un filet champagne d'un pixel sépare l'encre du
          pied de page blanc. C'est cette ligne — et non une coupe nette —
          qui referme la page. */}
      <div className="rule-gold rule-gold--night relative h-px w-full" aria-hidden="true" />
    </section>
  );
}
