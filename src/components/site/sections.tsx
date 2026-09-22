"use client";

import type { CSSProperties } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
// `getImageProps` sert l'art direction du hero par `<picture>` : c'est le
// seul moyen de ne télécharger QUE le format utile (portrait sur mobile,
// paysage sur grand écran) tout en gardant l'optimiseur Next.
import Image, { getImageProps } from "next/image";
import heroArcheMobile from "@public/hero-arche-mobile-hd.jpg";
import heroArcheDesktop from "@public/hero-arche-wide-hd.jpg";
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
import { VehicleCard, VehicleImage } from "@/components/site/vehicle-card";
import type { Agency, PublicVehicle } from "@/lib/types";
import { WhatsAppGlyph } from "@/components/site/whatsapp-glyph";
import { useLiveVehicles } from "@/components/site/use-live-vehicles";
import { useAutoAdvanceRail } from "@/components/site/use-auto-advance-rail";
import { useHeroParallax } from "@/components/site/use-hero-parallax";
import { Reveal, stagger } from "@/components/site/reveal";
import { Eyebrow } from "@/components/site/eyebrow";
import { TestimonialsCarousel } from "@/components/site/testimonials-carousel";
import {
  BRAND_SIGNATURE,
  BrandSignatureLine,
} from "@/components/ui/brand-signature";
import { isVehicleBookable } from "@/lib/vehicle-status";
import { formatMAD } from "@/lib/format";
import { cn, vehicleSlug } from "@/lib/utils";

/**
 * SIGNATURE DE MARQUE — le nom s'écrit d'un seul mot, sans tiret.
 * Le nom commercial reste « AHMED-RED-CARS » partout ailleurs (raison
 * sociale, documents, référencement) ; cette forme-ci est un TIMBRE
 * typographique : elle se lit d'un coup d'œil.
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
        {BRAND_SIGNATURE}
      </span>
      <span className="sig-lockup__tagline">— {t.hero.tagline}</span>
    </span>
  );
}

// ============================================================
// HERO — PREMIUM AUTOMOTIVE STANDARD
// Photographie « arche mauresque » : deux berlines compactes
// premium — une noire, une gris métal — sous une arche sculptée,
// soleil couchant à travers l'arche — Rabat.
// Mobile-first : composition portrait (3:4) sur mobile, composition
// paysage (16:9) à partir de lg.
//
// La photographie est PERMANENTE, et cela repose sur TROIS
// garanties qui ne dépendent ni l'une ni l'autre du même mécanisme :
//   1. art direction par `<picture>` — un seul fichier par format ;
//   2. `background-image` peint sur le conteneur (globals.css) : même
//      si l'optimiseur d'images ou la balise <img> sont indisponibles,
//      le fond reste une photo ;
//   3. fond opaque `#2a2119` sous la photo : jamais de trou blanc.
// Le voile est un dégradé à quatre arrêts (plus dense sous l'en-tête
// et sous la lame de réservation, mince au centre) : l'architecture
// garde sa matière, le titre garde son contraste. Une vignette ferme
// les coins, un contre-jour radial redresse la lisibilité du titre.
// ============================================================
const HERO_ALT =
  "Au coucher du soleil sous une arche mauresque sculptée, une berline compacte noire et une berline compacte gris métal, phares allumés, garées sur un parvis pavé et luisant — tour et palmiers visibles à travers l'arche, Rabat";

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
  const { t } = useI18n();
  /* 26 px de débattement : la profondeur se sent, elle ne se voit pas. */
  const parallaxRef = useHeroParallax<HTMLElement>(26);
  const sources = heroImageSources();
  const delay = (ms: number) => ({ "--d": `${ms}ms` } as CSSProperties);

  return (
    <section
      ref={parallaxRef}
      className="hero relative isolate flex min-h-[560px] flex-col overflow-hidden bg-[#2a2119] text-white sm:min-h-[600px] lg:min-h-[680px] xl:min-h-[740px]"
    >
      {/* Photographie — permanente. Le conteneur porte la parallaxe ET la
          photo peinte, le cadre intérieur porte la pose d'ouverture puis
          sa respiration : les mouvements ne se marchent jamais dessus. */}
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
          gardent leur matière. Un peu plus dense en haut (sous l'en-tête)
          et en bas (là où le CTA blanc doit rester net). */}
      <div className="hero-scrim absolute inset-0" aria-hidden="true" />
      {/* Vignette — elle ferme les quatre coins sans assombrir le centre :
          c'est ce qui donne à la photographie son cadrage de cinéma. */}
      <div className="hero-vignette pointer-events-none absolute inset-0" aria-hidden="true" />
      {/* Contre-jour radial : garantit le contraste du titre sur le ciel,
          sans redevenir un aplat. Sa portée est volontairement large
          pour rester invisible en tant que forme. */}
      <div
        className="hero-backlight pointer-events-none absolute inset-x-[-20%] top-[16%] h-[64%] lg:inset-x-[6%]"
        aria-hidden="true"
      />
      {/* Le fondu bas n'est plus une <div> : l'ancien `.hero-fade`
          (clamp 180–320px, ≈ 35 % du héros) a été SUPPRIMÉ — il
          couvrait presque la moitié basse de l'image et la rendait
          floue. Il est remplacé par `.hero::after`, une bande FIXE
          de 120px collée au tout dernier bas de la photographie,
          dégradé transparent → #ffffff (le fond exact de la section
          « Réservez votre véhicule », jeton --color-background).
          z-index 5 : au-dessus de la photo, sous le contenu (z-20) —
          le titre, AHMEDREDCAR et le bouton RÉSERVER restent
          strictement inchangés. Voir globals.css. */}

      {/* Contenu — espacement intentionnel sous le header, véhicules préservés */}
      <div className="relative z-20 mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 pt-[calc(var(--header-h)+28px)] pb-[128px] sm:px-6 sm:pt-[calc(var(--header-h)+36px)] sm:pb-[144px] lg:px-8 lg:pt-[calc(var(--header-h)+48px)] lg:pb-[160px]">
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          {/* Eyebrow — le repère géographique, discret, qui met le titre
              en valeur au lieu de le concurrencer. */}
          <p
            className="hero-rise flex max-w-[34ch] items-center gap-2.5 text-[10px] font-medium uppercase leading-4 tracking-[0.19em] text-white/68 sm:max-w-none sm:text-[10.5px] sm:tracking-[0.22em]"
            style={delay(60)}
          >
            <span className="hidden h-[2px] w-5 shrink-0 bg-red-lift/80 sm:block" aria-hidden="true" />
            {t.hero.immersive.kicker}
          </p>

          {/* Headline — focal point éditorial. Archivo, gras extrême,
              interlettre légèrement ouverte : le bloc monte, l'interlettre
              se pose, la lettre se met en place. */}
          <h1
            className="arc-hero-title arc-title-rise mx-auto mt-6 max-w-[11ch] text-balance font-hero text-[clamp(2.4rem,10vw,3.25rem)] font-black uppercase leading-[0.92] text-white [text-shadow:0_2px_28px_rgba(0,0,0,0.4),0_1px_2px_rgba(0,0,0,0.28)] sm:mt-7 sm:max-w-[13ch] sm:text-[clamp(3rem,6vw,4rem)] lg:text-[4.35rem] xl:text-[4.9rem]"
            style={{ "--d": "140ms" } as CSSProperties}
          >
            {t.hero.immersive.title}
          </h1>

          {/* Signature de marque — juste sous le titre, juste au-dessus
              du filet. Elle entre avec le reste du bloc (même geste de
              fondu + montée), à sa place dans la chorégraphie. */}
          <BrandSignature night className="hero-rise mt-5 sm:mt-6" style={delay(215)} />

          {/* Filet de signature : bordeaux prolongé d'un segment
              champagne — la seule pointe d'or du premier écran. */}
          <span
            className="hero-rise mt-7 flex h-[2px] w-16 items-stretch overflow-hidden rounded-full sm:mt-8 sm:w-20"
            style={delay(260)}
            aria-hidden="true"
          >
            <span className="h-full flex-1 bg-red" />
            <span className="h-full w-1/4 bg-gold/80" />
          </span>

          {/* CTA principal — le seul bouton blanc du site. Sa profondeur
              est construite (trois ombres + filet intérieur), son survol
              est un geste : la forme se soulève, le cerclage d'or
              s'allume, un balayage champagne la traverse une seule fois. */}
          <div className="hero-rise mt-8 flex justify-center sm:mt-9" style={delay(330)}>
            <Link
              href="#reservation"
              className="btn-luxe group inline-flex h-12 items-center justify-center gap-2.5 rounded-full border border-gold/45 px-8 text-[13.5px] font-bold uppercase tracking-[0.06em] text-ink hover:border-gold/90 sm:h-[54px] sm:px-10 sm:text-[14px]"
            >
              <span className="btn-luxe__sheen" aria-hidden="true" />
              {t.hero.ctaPrimary}
              <ArrowRight
                className="h-4 w-4 text-gold-deep transition-transform duration-[400ms] ease-out group-hover:translate-x-1"
                strokeWidth={2.2}
              />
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
      <div className="relative z-10 mx-auto mt-[-72px] max-w-7xl px-4 pt-3 pb-4 sm:mt-[-80px] sm:px-6 sm:pt-4 sm:pb-5 lg:mt-[-88px] lg:px-8 lg:pt-5 lg:pb-6">
        <Reveal variant="lead">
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
            className="relative mt-4 scroll-mt-[calc(var(--header-h)+1rem)] overflow-hidden rounded-[20px] border border-gold/30 bg-white shadow-[0_1px_2px_rgba(22,21,26,0.04),0_14px_34px_-16px_rgba(201,164,76,0.22),0_24px_52px_-30px_rgba(8,8,10,0.28)] sm:mt-5 sm:rounded-[22px] lg:rounded-[24px]"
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
        <Reveal delay={120} variant="line">
          <ul className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2.5 sm:gap-x-6">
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
          <p className="mt-3 text-[11px] leading-5 text-foreground-faint">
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
    <section className="bg-background pt-1 pb-4 sm:pb-5 lg:pb-5">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal variant="line">
          <div className="mx-auto flex max-w-[600px] items-start gap-4 rounded-[1.15rem] border border-border bg-surface px-5 py-4 shadow-[var(--shadow-card)] transition-shadow duration-500 hover:shadow-[var(--shadow-lift)] sm:items-center sm:px-6 sm:py-5">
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
          {stats.map((s, i) => (
            /* La cellule est un enfant du Reveal, jamais le Reveal lui-même :
               `transition-colors` est un utilitaire Tailwind, donc dans une
               couche SUPÉRIEURE à celle de `.reveal` — porté par l'élément
               animé, il écrasait son `transition` et le fondu d'apparition
               sautait d'un coup. Ici la révélation garde sa transition,
               la cellule garde la sienne. */
            <Reveal key={s.label} variant="line" delay={stagger(i)} className="h-full">
              <div className="group relative h-full bg-background px-3.5 py-4 transition-colors duration-300 hover:bg-gold-soft/25 sm:px-6 lg:py-5">
                {/* Filet champagne posé au ras du sol de la cellule : il ne
                    s'allume qu'au survol, sur la ligne qui sépare les chiffres. */}
                <span
                  className="rule-gold absolute inset-x-0 bottom-0 h-px opacity-0 transition-opacity duration-500 group-hover:opacity-100"
                  aria-hidden="true"
                />
                <dd className="font-display text-[1.5rem] font-extrabold leading-none tracking-[-0.038em] text-foreground tnum transition-transform duration-500 ease-out group-hover:-translate-y-px sm:text-[1.6rem] lg:text-[1.8rem]">
                  {s.value}
                </dd>
                <dt className="mt-1.5 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-foreground-faint transition-colors duration-300 group-hover:text-gold-deep">
                  <span className="h-1 w-1 rounded-full bg-gold/70" aria-hidden="true" />
                  {s.label}
                </dt>
              </div>
            </Reveal>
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
    <section className="section-y bg-background">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal variant="lead">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between sm:gap-8">
            <div className="max-w-xl">
              <Eyebrow>{t.fleet.eyebrow}</Eyebrow>
              <h2 className="arc-section-title mt-2.5 text-foreground">
                {t.common.fleetPreviewTitle}
              </h2>
              <p className="arc-lede mt-2">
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
            <div className="section-gap relative">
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
                    variant="card"
                    delay={stagger(i)}
                    className="w-[80%] max-w-[20rem] shrink-0 sm:w-[62%] md:w-[46%] lg:w-auto"
                  >
                    <VehicleCard vehicle={v} className="h-full" />
                  </Reveal>
                ))}
              </div>
            </div>

            {/* Affordance de défilement : barre de progression contrastée
                (rouge de marque sur piste sable) + points de pagination.
                Purement indicatif — le geste reste le swipe. */}
            <div className="mt-3.5 lg:hidden" aria-hidden="true">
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

            <div className="mt-3 flex items-center justify-between gap-4">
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
              <ul className="mt-2.5 flex flex-wrap gap-1.5 sm:gap-2">
                {categories.map((c) => (
                  <li key={c}>
                    <Link
                      href={`/vehicules?categorie=${encodeURIComponent(c)}`}
                      className="group/chip inline-flex h-8 min-w-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-border bg-surface px-3 text-[11.5px] font-medium text-foreground-soft transition-all duration-300 hover:-translate-y-px hover:border-gold/50 hover:text-foreground hover:shadow-[0_6px_14px_-8px_rgba(201,164,76,0.5)] sm:h-9 sm:px-3.5 sm:text-[12.5px]"
                    >
                      <span
                        className="h-1 w-1 rounded-full bg-border-strong transition-colors duration-300 group-hover/chip:bg-gold"
                        aria-hidden="true"
                      />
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
// Le fond reste le blanc unique du site : la scène est portée PAR
// LE GRAND CADRE DE PRÉSENTATION DE LA FLOTTE, pleine largeur
// (photo officielle des 3 voitures — celle importée pour le
// Renault Mégane, relue depuis la même donnée que sa carte).
// ============================================================

// Tarif d'appel affiché sur le cadre de présentation (consigne de
// l'agence : « à partir de 300 MAD / jour »). Volontairement fixe :
// c'est un prix d'appel commercial, pas le tarif d'une catégorie.
const FLEET_FROM_PRICE = 300;

/**
 * TITRE DE L'AFFICHE — « Découvrez nos offres exceptionnelles. »
 *
 * Deux gestes, jamais plus :
 *   1. l'ENTRÉE — le titre se pose (fondu, montée de 14 px, interlettre
 *      qui se resserre) au moment où il entre dans le champ, une seule
 *      fois. Le déclencheur est le titre lui-même : le cadre peut être
 *      visible depuis longtemps, l'apparition reste juste à propos ;
 *   2. le FIL DE CHAMPAGNE — un éclat d'or traverse lentement le texte
 *      et revient toutes les sept secondes environ (voir `.sig-title`,
 *      `globals.css`) : c'est lui qui retient l'œil sur l'affiche.
 *
 * Le texte reste du TEXTE (sélectionnable, lu par les lecteurs d'écran,
 * traduit) : rien n'est découpé en mots ou en lettres.
 */
function FleetCardHeadline({ text }: { text: string }) {
  const ref = useRef<HTMLHeadingElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Environnement sans IntersectionObserver : le titre est là, simplement.
    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.3 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <h3 ref={ref} data-visible={visible ? "true" : "false"} className="sig-title">
      {text}
    </h3>
  );
}

/**
 * CADRE DE PRÉSENTATION DE LA FLOTTE — « Découvrez nos offres
 * exceptionnelles. »
 * Une affiche, pas une fiche véhicule : ni caractéristiques (automatique,
 * places, carburant…) ni lien vers un modèle — la photo présente toute la
 * flotte.
 *
 * CADRAGE — la photo officielle (les 3 voitures ET le logo à droite) est
 * affichée ENTIÈRE : le cadre adopte le RATIO NATUREL de la photo (mesuré
 * au chargement), jamais l'inverse. Plus de `object-cover` qui rognait
 * les voitures et le logo sur mobile comme sur desktop — et aucun
 * compromis qualité : l'image reste à sa définition d'origine, sans
 * étirement ni mise à l'échelle forcée.
 *
 * Les textes vivent SOUS la photo (et non plus en surimpression) : ils ne
 * recouvrent jamais la flotte, et restent parfaitement lisibles sur le
 * fond d'encre du carton. Sans photo (préview hors-ligne, base
 * injoignable), le cadre reste une affiche de nuit avec le monogramme.
 */
function FleetPresentationCard({ photo }: { photo: PublicVehicle | null }) {
  const { t } = useI18n();
  // Ratio naturel de la photo (largeur ÷ hauteur), mesuré au chargement.
  // Avant mesure (squelette), le cadre propose un 16/9 neutre.
  const [ratio, setRatio] = useState<number | null>(null);

  return (
    <div className="card-vehicle--night relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[linear-gradient(160deg,#17171b_0%,#101013_60%,#0b0b0d_100%)] shadow-[var(--shadow-card-night)]">
      {/* Photo — exactement la même donnée que la carte Renault Mégane :
          si la photo change dans l'application de gestion, le cadre la
          reflète automatiquement (≤ 60 s). Le bloc photo prend le ratio
          naturel de l'image : `object-contain` n'a alors rien à rogner
          (contenance = couverture pile à ce ratio) — les 3 voitures et le
          logo restent entiers, à toute largeur d'écran. */}
      <div
        className="card-vehicle__media relative w-full"
        style={{ aspectRatio: (ratio ?? 16 / 9).toFixed(4) }}
      >
        {photo ? (
          <VehicleImage
            vehicle={photo}
            className="absolute inset-0 bg-transparent"
            imgClassName="object-contain object-center"
            sizes="(max-width: 1280px) 100vw, 1216px"
            quality={82}
            alt={t.home.fleetPhotoAlt}
            onMeasure={(w, h) => {
              if (w > 0 && h > 0) setRatio(w / h);
            }}
          />
        ) : (
          <div className="absolute inset-0 bg-[linear-gradient(160deg,#17171b_0%,#101013_60%,#0b0b0d_100%)]">
            <div
              className="absolute inset-0 opacity-[0.07] [background-image:radial-gradient(circle_at_26%_22%,#ffffff_0,transparent_46%)]"
              aria-hidden="true"
            />
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
              <span className="font-display text-[3.25rem] font-extrabold uppercase leading-none tracking-[0.1em] text-ivory/90">
                AR
              </span>
              <span className="h-px w-10 bg-red/70" aria-hidden="true" />
            </div>
          </div>
        )}
      </div>

      <span
        className="pointer-events-none absolute inset-0 z-[3] rounded-2xl ring-1 ring-inset ring-white/[0.06]"
        aria-hidden="true"
      />

      {/* Textes — grands, clairs, contrastés, SOUS la photo : le titre et
          le prix ne couvrent ni les voitures ni le logo. La taille du
          titre est réglée dans `.sig-title` (globals.css) pour que la
          phrase tienne dans le cadre sur une ou deux lignes, jamais
          davantage — et jamais tronquée. */}
      <div className="relative z-10 flex flex-col gap-4 border-t border-white/[0.08] p-5 sm:p-7 lg:p-8">
        {/* Signature de marque — en tête du carton, au-dessus du titre :
            c'est le timbre de l'agence posé sur son affiche. */}
        <BrandSignature align="start" night />
        <FleetCardHeadline text={t.home.fleetCardTitle} />
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
          <p>
            <span className="block text-[10.5px] font-semibold uppercase tracking-[0.14em] text-ivory/70">
              {t.common.from}
            </span>
            <span className="mt-1.5 flex items-baseline gap-1.5">
              <span className="tnum font-display text-[1.7rem] font-extrabold leading-none tracking-[-0.03em] text-ivory sm:text-[2rem]">
                {formatMAD(FLEET_FROM_PRICE)}
              </span>
              <span className="text-[12px] font-medium text-ivory/60">
                {t.home.fleetCardPerDay}
              </span>
            </span>
          </p>
          {/* Pastille d'appel : anneau champagne qui pulse lentement et
              balayage de lumière toutes les six secondes — de quoi
              remarquer le bouton sans jamais qu'il clignote. */}
          <span className="sig-cta">
            <Link
              href="/vehicules"
              className="sig-cta__btn btn-satin group inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2 text-[12.5px] font-semibold text-white ring-1 ring-gold/35 transition-all duration-300 ease-out hover:-translate-y-px hover:shadow-[0_12px_24px_-12px_rgba(201,164,76,0.35)] hover:ring-gold/60 sm:px-5 sm:py-2.5 sm:text-[13.5px]"
            >
              <span className="sig-cta__sheen" aria-hidden="true" />
              {t.home.allFleet}
              <ArrowRight
                className="rtl-flip h-4 w-4 transition-transform duration-300 ease-out group-hover:translate-x-0.5"
                strokeWidth={2.2}
                aria-hidden="true"
              />
            </Link>
          </span>
        </div>
      </div>
    </div>
  );
}

export function SignatureSection({ vehicles }: { vehicles: PublicVehicle[] }) {
  const { t } = useI18n();
  const liveVehicles = useLiveVehicles(vehicles);
  // La photo de présentation = celle du Renault Mégane (importée depuis
  // l'application de gestion). Comparaison sans accent ni casse pour
  // tolérer les variantes de saisie en base ; on ne retient que la
  // première Mégane qui possède une photo.
  const fleetPhoto = useMemo(() => {
    const norm = (value: string) =>
      value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    return (
      liveVehicles.find(
        (v) =>
          norm(v.brand).includes("renault") &&
          norm(v.model).includes("megane") &&
          !!v.imageUrl,
      ) ?? null
    );
  }, [liveVehicles]);

  if (liveVehicles.length === 0) return null;

  return (
    <section className="relative isolate overflow-hidden bg-background">
      <div className="section-y relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal variant="lead">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between sm:gap-8">
            <div className="max-w-2xl">
              <Eyebrow>{t.home.signature}</Eyebrow>
              <h2 className="arc-section-title mt-2.5 text-foreground">
                {/* Signature de marque EN LIGNE, juste avant la devise : le
                    nom au rouge de la charte (celui des titres de section),
                    la devise dans l'encre du titre. Fond clair = rouge du
                    thème ; sur les fonds sombres (photo du carton), c'est le
                    verrou `.sig-lockup--night` qui écrit. */}
                <BrandSignatureLine />
              </h2>
              <p className="arc-lede mt-2">{t.home.topOfFleetDesc}</p>
            </div>
            <p className="hidden items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-gold-deep sm:mb-1 sm:flex">
              <span className="h-[2px] w-6 shrink-0 bg-gold/60" aria-hidden="true" />
              {t.home.topOfFleet}
            </p>
          </div>
        </Reveal>

        {/* L'affiche de flotte seule, PLEINE LARGEUR : un seul geste,
            une scène — pas une grille de cartes. */}
        <div className="section-gap">
          <Reveal variant="card">
            <FleetPresentationCard photo={fleetPhoto} />
          </Reveal>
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
    <section className="section-y bg-background">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal variant="lead">
          <Eyebrow>{t.advantages.eyebrow}</Eyebrow>
          <h2 className="arc-section-title mt-2.5 max-w-2xl text-foreground">
            {t.advantages.title}
          </h2>
          <p className="arc-lede mt-2">{t.advantages.desc}</p>
        </Reveal>

        {/* Six blocs, une seule trame. Hauteur resserrée (p-4 / p-5),
            médaille d'icône, chiffre fantôme en filigrane : chaque case
            porte du contenu au lieu d'être un carré vide. */}
        <div className="section-gap grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-border bg-border lg:grid-cols-3">
          {t.advantages.items.map((a, idx) => {
            const Icon = advantages[idx]?.icon;
            return (
              <Reveal key={idx} variant="card" delay={stagger(idx)} className="min-w-0">
                <div className="group relative h-full overflow-hidden bg-surface p-4 transition-colors duration-300 hover:bg-surface-muted/40 sm:p-5">
                  {/* Chiffre fantôme — la seule décoration, à 3,5 % d'encre. */}
                  <span
                    className="tnum pointer-events-none absolute -right-1 -top-4 select-none font-hero text-[4.75rem] font-black leading-none text-foreground/[0.035] transition-colors duration-500 group-hover:text-gold/20"
                    aria-hidden="true"
                  >
                    {String(idx + 1).padStart(2, "0")}
                  </span>

                  {Icon && (
                    <span className="icon-medal relative h-10 w-10 transition-transform duration-500 ease-out group-hover:-translate-y-0.5">
                      <Icon className="h-[18px] w-[18px]" strokeWidth={2} aria-hidden="true" />
                    </span>
                  )}

                  <h3 className="arc-block-title relative mt-3.5 text-foreground transition-colors duration-300 group-hover:text-red-deep">
                    {a.title}
                  </h3>
                  <p className="relative mt-1.5 text-[13px] leading-[1.55] text-foreground-soft">{a.desc}</p>

                  {/* Liseré champagne au pied du bloc, au survol. */}
                  <span
                    className="rule-gold absolute inset-x-4 bottom-0 h-px opacity-0 transition-opacity duration-500 group-hover:opacity-100"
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
    /* Registre SERRÉ : `section-y--tight` divise la respiration de la
       section par deux (10 / 11 / 14 px selon le palier). Le contenu est
       une suite de lignes à filets qui porte déjà son propre rythme —
       le padding de section complet ajoutait un vide visible entre le
       titre et la première ligne, et surtout entre cette section et ses
       voisines (les paddings s'additionnent). */
    <section className="section-y section-y--tight bg-background text-foreground">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal variant="lead">
          <Eyebrow>{t.services.eyebrow}</Eyebrow>
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-end sm:justify-between sm:gap-8">
            <h2 className="arc-section-title max-w-2xl text-foreground">{t.services.title}</h2>
            <Link href="/services" className="link-accent shrink-0 text-[13px] sm:mb-1.5">
              {t.services.eyebrow}
              <ArrowUpRight className="rtl-flip h-3.5 w-3.5" strokeWidth={2.2} />
            </Link>
          </div>
        </Reveal>

        {/* Deux registres côte à côte, serrés :
              · à gauche, le chapeau de la section et les lieux de prise en
                charge — l'information pratique, celle qui manquait ;
              · à droite, les six services en registre à filets sur deux
                colonnes.
            La section double ainsi sa densité sans ajouter un seul bloc :
            c'est la même donnée, posée en deux colonnes au lieu d'un vide. */}
        <div className="section-gap grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,0.7fr)_minmax(0,1.3fr)] lg:gap-7 xl:gap-9">
          <Reveal variant="line" className="min-w-0">
            <div className="flex h-full flex-col gap-3.5">
              <p className="arc-lede">{t.services.desc}</p>

              {/* Points de rendez-vous — les lieux réellement proposés par
                  le moteur de réservation. Encart, pas un bloc titré :
                  il complète le chapeau au lieu de lutter avec lui. */}
              <div className="rounded-xl border border-gold/20 bg-gradient-to-b from-gold-soft/50 to-surface-muted/30 p-3.5 sm:p-4">
                <p className="flex items-center gap-2.5 text-[10.5px] font-semibold uppercase tracking-[0.2em] text-foreground-faint">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-red-deep" strokeWidth={2} aria-hidden="true" />
                  {t.home.locations}
                </p>
                <ul className="mt-1.5 grid grid-cols-1 gap-x-5 min-[420px]:grid-cols-2">
                  {pickupLocations.map((l) => (
                    <li
                      key={l}
                      className="group/loc flex items-center gap-2.5 border-b border-border/80 py-[7px] text-[12.5px] leading-5 text-foreground-soft transition-colors duration-200 last:border-b-0 hover:text-foreground"
                    >
                      <span
                        className="h-1.5 w-1.5 shrink-0 rounded-full bg-gold transition-transform duration-300 group-hover/loc:scale-125"
                        aria-hidden="true"
                      />
                      {l}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Passerelle vers le tunnel de réservation : le rail gauche
                  ne se termine plus sur un vide. */}
              <Link
                href="#reservation"
                className="group/cta inline-flex w-fit items-center gap-2 text-[13px] font-semibold text-red-deep transition-colors duration-200 hover:text-red"
              >
                {t.hero.ctaPrimary}
                <ArrowRight
                  className="rtl-flip h-4 w-4 transition-transform duration-300 group-hover/cta:translate-x-1"
                  strokeWidth={2.2}
                  aria-hidden="true"
                />
              </Link>
            </div>
          </Reveal>

          {/* Les six services — registre à filets, deux colonnes : chaque
              ligne porte son rang en chiffres tabulaires, sa médaille
              d'icône et un liseré champagne au survol. Rythme resserré
              (py-3) : la section se lit d'un bloc, pas en rangées détachées. */}
          <div className="grid grid-cols-1 gap-x-8 sm:grid-cols-2">
            {t.services.items.map((s, idx) => {
              const Icon = services[idx]?.icon;
              return (
                <Reveal key={idx} variant="line" delay={stagger(idx)} className="min-w-0">
                  <div className="group relative flex items-start gap-3.5 border-b border-border py-3 transition-colors duration-300 hover:border-gold/45">
                    {Icon && (
                      <span className="icon-medal mt-0.5 h-9 w-9 transition-transform duration-500 ease-out group-hover:-translate-y-0.5">
                        <Icon className="h-[17px] w-[17px]" strokeWidth={2} aria-hidden="true" />
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <h3 className="arc-block-title text-foreground transition-colors duration-300 group-hover:text-red-deep">
                        {s.title}
                      </h3>
                      <p className="mt-1 text-[12.5px] leading-[1.55] text-foreground-soft">{s.desc}</p>
                    </div>
                    <span className="tnum mt-0.5 shrink-0 text-[10.5px] font-bold tracking-[0.06em] text-gold-deep/70 transition-colors duration-300 group-hover:text-gold-deep">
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
        </div>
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
    <section className="section-y bg-background">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal variant="lead">
          <Eyebrow>{t.process.eyebrow}</Eyebrow>
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-end sm:justify-between sm:gap-8">
            <h2 className="arc-section-title max-w-2xl text-foreground">{t.process.title}</h2>
            <p className="arc-lede sm:max-w-sm sm:text-right">{t.process.desc}</p>
          </div>
        </Reveal>

        <ol className="section-gap sm:grid sm:grid-cols-2 sm:gap-x-8 lg:grid-cols-4 lg:gap-6">
          {t.process.steps.map((p, i) => (
            <li
              key={i}
              className="group relative border-s border-border pb-5 ps-6 last:pb-0 sm:ps-0"
            >
              {/* Marqueur : sur la ligne de fuite verticale (mobile),
                  à cheval sur le filet supérieur (desktop). */}
              <span
                className="absolute start-[-5px] top-[8px] h-2.5 w-2.5 rounded-full bg-gold ring-4 ring-background transition-transform duration-500 ease-out group-hover:scale-125 sm:start-0 sm:top-[-5px]"
                aria-hidden="true"
              />
              <Reveal variant="line" delay={stagger(i)}>
                <div className="sm:border-t sm:border-border sm:pt-4">
                  <p className="tnum text-[11px] font-bold uppercase tracking-[0.2em] text-gold-deep">
                    {bookingProcess[i]?.step ?? String(i + 1).padStart(2, "0")}
                  </p>
                  <h3 className="arc-block-title mt-1.5 text-foreground lg:mt-2">{p.title}</h3>
                  <p className="mt-1.5 text-[12.5px] leading-[1.6] text-foreground-soft lg:pe-4">
                    {p.desc}
                  </p>
                </div>
              </Reveal>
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
    <section className="section-y bg-background">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal variant="lead">
          <Eyebrow>{t.testimonials.eyebrow}</Eyebrow>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between sm:gap-8">
            <div className="max-w-2xl">
              <h2 className="arc-section-title text-foreground">{t.testimonials.title}</h2>
              <p className="arc-lede mt-2">{t.testimonials.desc}</p>
            </div>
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

        <Reveal variant="card" delay={60}>
          <TestimonialsCarousel items={t.testimonials.items} />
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
    <section className="section-y bg-background">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,0.7fr)_minmax(0,1.3fr)] lg:gap-10">
          {/* Rail gauche — la question posée au lecteur, pas un titre
              solitaire : chapeau, mesure, et une porte de sortie
              (contacter l'agence) pour ceux dont la question n'y est pas. */}
          <Reveal variant="lead" className="min-w-0 lg:sticky lg:top-[calc(var(--header-h)+2rem)] lg:self-start">
            <Eyebrow>{t.faq.eyebrow}</Eyebrow>
            <h2 className="arc-section-title mt-2.5 text-foreground">{t.faq.title}</h2>
            <p className="arc-lede mt-2.5">{t.faq.desc}</p>
            <Link
              href="/contact"
              className="group/faq mt-5 inline-flex items-center gap-2 text-[13px] font-semibold text-red-deep transition-colors duration-200 hover:text-red"
            >
              {t.contact.send}
              <ArrowUpRight
                className="h-4 w-4 transition-transform duration-300 group-hover/faq:translate-x-0.5 group-hover/faq:-translate-y-0.5"
                strokeWidth={2.2}
                aria-hidden="true"
              />
            </Link>
          </Reveal>

          <div className="min-w-0 border-t border-border-strong/60">
            {t.faq.items.map((f, idx) => (
              <Reveal key={idx} variant="line" delay={stagger(idx)}>
                <details className="group border-b border-border-strong/60">
                  <summary className="flex min-h-[50px] cursor-pointer list-none items-center justify-between gap-4 py-3 text-[14.5px] font-semibold text-foreground transition-colors duration-300 hover:text-red-deep [&::-webkit-details-marker]:hidden sm:text-[15px]">
                    <span className="flex items-baseline gap-3">
                      <span className="tnum hidden text-[10.5px] font-bold tracking-[0.06em] text-gold-deep/70 transition-colors duration-300 group-hover:text-gold-deep sm:inline">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      {f.q}
                    </span>
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border transition-all duration-300 group-hover:border-gold/60 group-open:border-gold/70 group-open:bg-gold-soft/50">
                      <ChevronDown
                        className="h-4 w-4 text-foreground-faint transition-transform duration-300 group-open:rotate-180 group-open:text-red-deep"
                        aria-hidden="true"
                      />
                    </span>
                  </summary>
                  {/* Réponse repliée par une grille animée : l'ouverture se
                      déploie au lieu de sauter. Si un navigateur ignore
                      `0fr`, la déclaration est abandonnée et la réponse
                      reste simplement visible — jamais perdue. */}
                  <div className="arc-acc__panel">
                    <div className="overflow-hidden">
                      <p className="max-w-2xl pb-4 pe-8 text-[13.5px] leading-7 text-foreground-soft">
                        {f.a}
                      </p>
                    </div>
                  </div>
                </details>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

// ============================================================
// CONTACT + DERNIÈRE ACTION — une seule lame d'encre qui conclut
// la page : les coordonnées réelles, deux actions directes, puis
// l'appel final. Sur mobile, les coordonnées passent avant tout.
// Fond : photographie de remise de clés (main qui tend les clés, voiture
// blanche) — thème « location de voitures » assumé, voilée d'encre pour
// que TOUS les textes restent clairs et lisibles.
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
       les employer ici rendait les libellés invisibles.
       La lame est COMPACTE : la dissolution blanc → encre est courte,
       les paddings serrés — la conclusion de page est dense, pas un
       réservoir de vide noir. */
    <section className="band-dark relative isolate overflow-hidden text-on-night">
      {/* Fond photographique — la remise de clés (photo retenue : main qui
          tend les clés, voiture blanche en arrière-plan). La photo dit
          « location de voitures » ; le voile d'encre garantit que chaque
          texte reste clair et lisible — même sur les zones claires
          (carrosserie blanche, phares). */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <Image
          src="/contact-remise-cles.jpg"
          alt=""
          fill
          sizes="100vw"
          quality={82}
          className="object-cover object-[40%_50%]"
        />
        {/* Voile de lisibilité — dense partout : la scène reste lisible
            (main, clés, voiture) sans jamais concurrencer le texte. */}
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(8,8,10,0.92)_0%,rgba(8,8,10,0.82)_38%,rgba(8,8,10,0.86)_72%,rgba(8,8,10,0.95)_100%)]" />
        {/* Signature rouge de la marque, repeinte AU-DESSUS de la photo :
            la lame garde son halo d'encre malgré le fond photographique. */}
        <div className="absolute inset-0 bg-[radial-gradient(900px_420px_at_78%_-28%,rgba(140,21,36,0.16),transparent_62%),radial-gradient(700px_380px_at_10%_118%,rgba(140,21,36,0.08),transparent_60%)]" />
      </div>
      {/* Entrée en matière : le blanc de la section précédente se dissout
          sur 24 px — juste de quoi adoucir l'arête. Plus haut, cette
          transition devenait elle-même une zone vide (blanc dégradé puis
          noir) AVANT le premier mot : c'était une partie du « grand vide
          noir » de la conclusion. */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-6 bg-[linear-gradient(180deg,#ffffff_0%,rgba(255,255,255,0)_100%)]"
        aria-hidden="true"
      />
      <div className="relative">
        {/* Le contenu remonte au plus près du bord (20 / 24 / 28 px) :
            une conclusion de page se lit, elle ne s'attend pas. */}
        <div className="mx-auto max-w-7xl px-4 pt-5 pb-7 sm:px-6 sm:pt-6 sm:pb-8 lg:px-8 lg:pt-7 lg:pb-9">
          <Reveal variant="lead">
            <Eyebrow tone="dark">{t.contact.eyebrow}</Eyebrow>
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-end sm:justify-between sm:gap-8">
              <h2 className="arc-section-title max-w-2xl text-ivory">
                {t.contact.title}
              </h2>
              <p className="max-w-md text-[13.5px] leading-6 text-on-night-soft sm:mb-1 sm:text-right">
                {t.contact.desc}
              </p>
            </div>
          </Reveal>

          <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-9">
            {/* Coordonnées — registre à filets, une seule hiérarchie. */}
            <Reveal variant="line" delay={60}>
              <dl className="border-t border-hairline-strong">
                {rows.map((r) => (
                  <div
                    key={r.label}
                    className="group relative flex items-start gap-3.5 border-b border-hairline py-2.5 transition-colors duration-300 hover:border-hairline-gold"
                  >
                    <r.icon
                      className="mt-0.5 h-4 w-4 shrink-0 text-on-night-faint transition-colors duration-300 group-hover:text-gold-lift"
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

              <div className="mt-4 flex flex-wrap items-center gap-3">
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

            {/* Livraison — les zones réelles du projet. Deux registres
                empilés dans la même colonne : la carte de livraison, puis
                la DERNIÈRE ACTION. Les deux se répondent au lieu d'être
                séparés par un grand vide noir. */}
            <Reveal variant="line" delay={120} className="min-w-0">
              <div className="flex h-full flex-col gap-4">
                <div className="group relative overflow-hidden rounded-xl border border-hairline-strong bg-charcoal p-4 transition-colors duration-500 hover:border-hairline-gold sm:p-5">
                  <span className="flex h-[2px] w-10 overflow-hidden rounded-full" aria-hidden="true">
                    <span className="h-full flex-1 bg-red-lift" />
                    <span className="h-full w-1/3 bg-gold-lift/80" />
                  </span>
                  <h3 className="arc-block-title mt-3 text-[16.5px] text-ivory">
                    {t.contact.deliveryTitle}
                  </h3>
                  <p className="mt-1.5 text-[13px] leading-6 text-on-night-soft">
                    {t.contact.deliveryDesc}
                  </p>

                  {/* Zones de livraison : les lieux réels du projet. */}
                  <ul className="mt-3 flex flex-wrap gap-1.5">
                    {t.contact.zones.map((zone) => (
                      <li
                        key={zone}
                        className="inline-flex items-center rounded-full border border-hairline-strong bg-white/[0.05] px-2.5 py-1 text-[11px] font-medium text-on-night-soft transition-all duration-300 hover:-translate-y-px hover:border-hairline-gold hover:text-ivory"
                      >
                        {zone}
                      </li>
                    ))}
                  </ul>

                  <Link
                    href="/contact"
                    className="link-night mt-3.5 inline-flex text-[13px]"
                  >
                    {t.contact.send}
                    <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2} />
                  </Link>
                </div>

                {/* ————— DERNIÈRE ACTION —————
                    Un seul battement pour finir : un filet, un énoncé, une
                    action. Aucun décor, aucun halo. */}
                <div className="relative mt-auto rounded-xl border border-hairline-gold bg-white/[0.03] p-4 sm:p-5">
                  <Eyebrow tone="dark">{t.finalCta.eyebrow}</Eyebrow>
                  <h3 className="arc-block-title mt-2.5 text-[17px] text-ivory sm:text-[18px]">
                    {t.finalCta.title}
                  </h3>
                  <p className="mt-2 text-[13px] leading-6 text-on-night-soft">
                    {t.finalCta.desc}
                  </p>
                  <Link
                    href="/vehicules"
                    className="btn-satin mt-3.5 inline-flex h-11 w-full select-none items-center justify-center gap-2 rounded-full px-6 text-[14.5px] font-semibold tracking-[-0.01em] text-white transition-all duration-300 ease-out hover:-translate-y-px focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-red-lift/45 focus-visible:ring-offset-2 focus-visible:ring-offset-ink active:scale-[0.985] sm:h-12"
                  >
                    <CalendarCheck className="h-4 w-4" strokeWidth={2.2} />
                    {t.finalCta.cta}
                  </Link>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </div>
      {/* Sortie de lame : un filet champagne d'un pixel sépare l'encre du
          pied de page blanc. C'est cette ligne — et non une coupe nette —
          qui referme la page. */}
      <div className="rule-gold rule-gold--night relative h-px w-full" aria-hidden="true" />
    </section>
  );
}
