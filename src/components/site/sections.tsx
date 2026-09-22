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
// Bannière promotionnelle « Réservations en 2 minutes » — fichiers copies
// en permanence dans le site (public/banners/), INDÉPENDANTS des photos de
// véhicules lues en base : supprimer ou remplacer la photo d'un véhicule
// (ex. la BMW Série 3) n'a aucun effet sur cette bannière.
import promoBannerDesktop from "@public/banners/reservations-2min.jpg";
import promoBannerMobile from "@public/banners/reservations-2min-mobile.jpg";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  CalendarCheck,
  Car,
  CarFront,
  Check,
  ChevronDown,
  Clock,
  Crown,
  Fuel,
  Headset,
  Mail,
  MapPin,
  Package,
  Phone,
  PhoneCall,
  SprayCan,
  Star,
  Truck,
} from "lucide-react";
import { advantages, bookingProcess } from "@/lib/content";
import { FleetSearchForm } from "@/components/site/fleet-search";
import { PickupSelector } from "@/components/site/pickup-selector";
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
      className="hero relative isolate flex min-h-[500px] flex-col overflow-hidden bg-[#2a2119] text-white sm:min-h-[560px] lg:min-h-[640px] xl:min-h-[700px]"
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
      {/* Aucun fondu blanc en bas du héros — la carte de réservation
          flotte directement sur la photographie. La transition hero →
          réservation est portée par la carte elle-même (fond ivoire,
          ombre douce, bordure subtile), pas par un dégradé artificiel. */}

      {/* Contenu — espacement intentionnel sous le header, véhicules préservés.
          MOBILE : la réserve basse est resserrée (100 → 76 px). Le bloc
          textuel reste CENTRÉ dans la hauteur restante, donc ce qui part
          est du vide pur — le hero se pose ~20 px plus haut, la carte de
          réservation remonte d'autant, et l'écart entre le CTA et le bord
          bas reste franc (~56 px) : aucune collision.
          À partir de 640 px, les paliers d'origine sont repris tels quels. */}
      <div className="relative z-20 mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 pt-[calc(var(--header-h)+16px)] pb-[76px] sm:px-6 sm:pt-[calc(var(--header-h)+32px)] sm:pb-[120px] lg:px-8 lg:pt-[calc(var(--header-h)+44px)] lg:pb-[140px]">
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
            className="arc-hero-title arc-title-rise mx-auto mt-5 max-w-[11ch] text-balance font-hero text-[clamp(2.25rem,9.5vw,3rem)] font-black uppercase leading-[0.92] text-white [text-shadow:0_2px_28px_rgba(0,0,0,0.4),0_1px_2px_rgba(0,0,0,0.28)] sm:mt-6 sm:max-w-[13ch] sm:text-[clamp(2.75rem,5.5vw,3.75rem)] lg:mt-7 lg:text-[4.1rem] xl:text-[4.6rem]"
            style={{ "--d": "140ms" } as CSSProperties}
          >
            {t.hero.immersive.title}
          </h1>

          {/* Signature de marque — juste sous le titre, juste au-dessus
              du filet. Elle entre avec le reste du bloc (même geste de
              fondu + montée), à sa place dans la chorégraphie. */}
          <BrandSignature night className="hero-rise mt-4 sm:mt-5" style={delay(215)} />

          {/* Filet de signature : bordeaux prolongé d'un segment
              champagne — la seule pointe d'or du premier écran. */}
          <span
            className="hero-rise mt-5 flex h-[2px] w-16 items-stretch overflow-hidden rounded-full sm:mt-6 sm:w-20"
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
          <div className="hero-rise mt-6 flex justify-center sm:mt-7" style={delay(330)}>
            <Link
              href="#reservation"
              className="btn-luxe group inline-flex h-11 items-center justify-center gap-2.5 rounded-full border border-gold/45 px-7 text-[13px] font-bold uppercase tracking-[0.06em] text-ink hover:border-gold/90 sm:h-[50px] sm:px-9 sm:text-[13.5px]"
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
// RÉSERVATION RAPIDE — carte intégrée au héros.
// La carte de réservation flotte sur la partie basse du héros,
// sans séparation visuelle. Elle appartient visuellement au héros,
// pas à une section indépendante. Le fond blanc de la page ne
// commence qu'après la carte, avec les garanties.
// ============================================================
export function QuickBooking() {
  const { t } = useI18n();
  return (
    <section className="relative [--overlap:32px] sm:[--overlap:48px] lg:[--overlap:68px]">
      {/* Fond de page : il commence EXACTEMENT au bas du héros, jamais
          au-dessus. La marge négative de la carte fait remonter le bord
          de cette section jusqu'au niveau du haut de la carte ; en
          donnant à ce calque la même valeur de chevauchement, le blanc
          ne mord jamais sur la photographie. Conséquence voulue : dans
          les gouttières, toute la bande de chevauchement reste de la
          photo, et la couture « photo / blanc » se confond avec la fin
          naturelle du héros — pas une bande, pas une ligne décorative,
          pas de dégradé. C'est la carte, avec son élévation, qui porte
          la transition. Une seule source de vérité : `--overlap`. */}
      <div
        className="absolute inset-x-0 bottom-0 bg-background"
        style={{ top: "var(--overlap)" }}
        aria-hidden="true"
      />

      {/* Carte de réservation — chevauche le héros (`--overlap`) :
            · mobile   : 32 px (cible demandée : 25-35 px) — la carte
              entre dans le bas du héros et la photographie continue
              de vivre derrière son bord supérieur ;
            · tablette : 48 px ;
            · desktop  : 68 px (chevauchement plus appuyé, toujours dans
              la fourchette 50-70 px).
          La carte est la PREMIÈRE chose visible dans cette zone : pas
          de titre ni d'eyebrow au-dessus, le titre est DANS l'en-tête
          de la carte. */}
      <div className="relative z-10 mx-auto mt-[calc(var(--overlap)*-1)] max-w-7xl px-3 pb-2.5 sm:px-6 sm:pb-3.5 lg:px-8 lg:pb-4">
        <Reveal variant="lead">
          {/* Carte premium intégrée — ivoire neutre légèrement chaud,
              bordure fine, ombre douce : elle flotte sur la photographie
              et lui appartient. Le rouge n'apparaît que dans les accents
              (filet de titre, états actifs). */}
          <div
            id="reservation"
            className="booking-card scroll-mt-[calc(var(--header-h)+1rem)] overflow-hidden rounded-[16px] sm:rounded-[20px] lg:rounded-[22px]"
          >
            {/* En-tête de carte — titre d'action + indicateur de disponibilité.
                MOBILE : tout l'informationnel, rien de plus. Interlignes
                resserrés et réserve verticale réduite (20 px au lieu de
                24) : le premier champ « Lieu de prise en charge » remonte
                d'environ 14 px sans qu'aucune information ne disparaisse.
                À partir de 640 px, la ligne redevient horizontale. */}
            <div className="booking-card__header flex flex-col gap-1 px-4 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3 sm:px-6 sm:py-3.5">
              <h2 className="flex items-center gap-2.5 text-[13px] font-bold leading-[1.15] tracking-[-0.01em] text-foreground sm:text-[14px]">
                <span className="h-[2px] w-5 shrink-0 bg-red-true" aria-hidden="true" />
                {t.booking.title}
              </h2>
              <p className="flex items-center gap-2 text-[11px] font-medium leading-none text-foreground-soft">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-ok" aria-hidden="true" />
                {t.hero.live}
              </p>
            </div>
            <FleetSearchForm />
          </div>
        </Reveal>

        {/* Réassurance compacte — sous la carte, sur le fond de page.
            Une seule rangée légère et condensée : preuves principales puis
            filet secondaire, sans répétition. */}
        <Reveal delay={120} variant="line">
          <div className="mt-2.5 sm:mt-3">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span className="flex items-center gap-1.5 text-[11.5px] font-medium leading-tight text-foreground-soft sm:text-[12px] sm:leading-5">
                <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-ok-bg ring-1 ring-ok-border">
                  <Check className="h-2.5 w-2.5 shrink-0 text-ok" strokeWidth={3} aria-hidden="true" />
                </span>
                Tarifs transparents · TVA détaillée
              </span>
              <span className="flex items-center gap-1.5 text-[11.5px] font-medium leading-tight text-foreground-soft sm:text-[12px] sm:leading-5">
                <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-ok-bg ring-1 ring-ok-border">
                  <Check className="h-2.5 w-2.5 shrink-0 text-ok" strokeWidth={3} aria-hidden="true" />
                </span>
                Annulation gratuite jusqu&apos;à 24 h · Assistance 7j/7
              </span>
            </div>
            <p className="mt-1 text-[10.5px] leading-tight text-foreground-faint">
              Aucun frais caché · Sans carte de crédit
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

// ============================================================
// TÉMOIGNAGE HERO — compact, élégant, fond blanc, ombre discrète.
// Un avis authentique et vérifié.
// ============================================================
export function HeroTestimonial() {
  const { t } = useI18n();
  return (
    <section className="bg-background pt-0 pb-2 sm:pb-2.5">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal variant="line">
          <div className="mx-auto max-w-[560px] rounded-xl border border-border/60 bg-white px-3.5 py-2 shadow-[0_1px_3px_rgba(0,0,0,0.03)] sm:px-4 sm:py-2.5">
            {/* Ligne 1 : note + volume d'avis (donnée existante du site). */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <span className="flex items-center gap-0.5" aria-hidden="true">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className="h-2.5 w-2.5 fill-gold text-gold sm:h-3 sm:w-3" />
                  ))}
                </span>
                <span className="font-display text-[12.5px] font-bold leading-none tnum text-foreground sm:text-[13px]">
                  4,8/5
                </span>
              </div>
              <span className="text-[10px] font-medium leading-none text-foreground-faint tnum sm:text-[10.5px]">
                250+ avis
              </span>
            </div>
            {/* Ligne 2 : auteur + indicateur de vérification discret. */}
            <p className="mt-1 flex items-center gap-1 text-[11px] font-semibold leading-tight text-foreground sm:text-[11.5px]">
              {t.hero.immersive.testimonialName}
              <span className="font-medium text-foreground-faint">·</span>
              <span className="inline-flex items-center gap-0.5 text-[10px] font-medium text-ok sm:text-[10.5px]">
                <BadgeCheck className="h-3 w-3 shrink-0" strokeWidth={2.2} aria-hidden="true" />
                Avis vérifié
              </span>
            </p>
            {/* Ligne 3 : la citation, compacte. */}
            <blockquote className="mt-0.5 text-[12px] font-medium leading-snug text-foreground-soft sm:text-[12.5px]">
              « {t.hero.immersive.testimonialQuote} »
            </blockquote>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
// ============================================================
// CHIFFRES — bande compacte et sobre.
// 3 stats réelles : véhicules, catégories, assistance.
// Filets verticaux très subtils, transition fluide vers la flotte.
// ============================================================
export function StatsBar({ vehicles = [] }: { vehicles?: PublicVehicle[] }) {
  const { t } = useI18n();
  const fleetCount = vehicles.length;
  const categoryCount = new Set(vehicles.map((v) => v.category.name)).size;
  // Libellé court : on ne garde que le premier mot (« Véhicules récents » →
  // « Véhicules ») pour une bande sobre, sans majuscules ni interlettrage.
  const short = (s: string) => s.trim().split(/\s+/)[0];
  const stats = [
    { value: fleetCount > 0 ? String(fleetCount) : "—", label: short(t.stats.vehicles) },
    { value: categoryCount > 0 ? String(categoryCount) : "—", label: short(t.stats.categories) },
    { value: "7j/7", label: short(t.stats.support) },
  ];
  return (
    <section className="border-t border-border/40 bg-background">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Bande compacte : une seule révélation, trois colonnes séparées
            par de très fins filets verticaux subtils, valeurs en display et libellés en
            casse normale. Hauteur maîtrisée. */}
        <Reveal variant="line">
          <dl className="grid grid-cols-3 divide-x divide-border/30">
            {stats.map((s) => (
              <div key={s.label} className="flex flex-col items-center justify-center px-2 py-2 text-center sm:py-2.5">
                <dd className="font-display text-[1.25rem] font-bold leading-none tracking-[-0.02em] text-foreground tnum sm:text-[1.35rem]">
                  {s.value}
                </dd>
                <dt className="mt-0.5 text-[10.5px] font-medium leading-tight text-foreground-soft sm:text-[11px]">
                  {s.label}
                </dt>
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

  // Auto-défilement du rail : une carte toutes les 3 s, boucle sur la
  // première après la dernière, et priorité absolue au geste (appui, swipe,
  // molette, clavier suspendent l'avance). Comportement uniquement — aucune
  // classe, aucun repère visuel n'est touché.
  useAutoAdvanceRail(railRef, shown.length);

  return (
    <section className="bg-background pt-[22px] pb-6 sm:pt-6 sm:pb-8 lg:pt-8 lg:pb-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal variant="lead">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between sm:gap-6">
            <div className="max-w-xl">
              <Eyebrow>{t.fleet.eyebrow}</Eyebrow>
              <h2 className="arc-section-title !text-[1.35rem] leading-[1.15] sm:!text-[1.85rem] lg:!text-[2.1rem] mt-1.5 text-foreground">
                {t.common.fleetPreviewTitle}
              </h2>
              <p className="mt-1.5 max-w-lg text-[13.5px] font-medium leading-snug tracking-[-0.01em] text-foreground-soft sm:text-[14.5px] sm:leading-6">
                {t.common.fleetPreviewDesc}
              </p>
            </div>
            <Link
              href="/vehicules"
              className="link-accent inline-flex items-center gap-1.5 text-[13px] font-semibold sm:mb-0.5 sm:text-[13.5px]"
            >
              {t.home.allFleet}
              <ArrowRight className="rtl-flip h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" strokeWidth={2.2} />
            </Link>
          </div>
        </Reveal>

        {shown.length > 0 ? (
          <>
            <div className="mt-2.5 relative sm:mt-3.5 lg:section-gap">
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

            {/* (Rangée de filtres par catégorie retirée — la découverte
                de la flotte passe par « Voir toute la flotte ».) */}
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
// BANNIÈRE PROMO — « Réservations en 2 minutes »
// Bloc de conversion qui FAIT PARTIE de la section « LIEU DE PRISE
// EN CHARGE » : elle ouvre le bloc, et le titre « Votre arrivée,
// notre priorité » se lit juste en dessous (voir PickupSection).
//
// Le message (titre, avantages, logo au smartphone) vit DANS le
// visuel : aucune superposition HTML de texte, donc rien qui puisse
// déborder ou se recouvrir aux petits écrans. L'attribut `alt`
// restitue l'intégralité du message aux lecteurs d'écran.
//
// Art direction `<Image>` comme le hero — un seul fichier est
// téléchargé selon l'écran :
//   · mobile (≤ 639 px) : affiche dédiée reprise en 16/9
//     (`object-cover`, fenêtre calée à 50 % 25 %) — le recadrage
//     ne retire que la bande de route sombre sous les avantages
//     et un liseré de ciel au-dessus du bandeau : titre, chrono,
//     description, les trois bénéfices, le smartphone, la voiture
//     et le logo restent entiers, y compris à 320 px. La bannière
//     ouvre la section de prise en charge (padding de section en
//     haut) et laisse 24–32 px (mb du <figure>) avant son titre ;
//   · tablette & desktop : affiche PAYSAGE, composition complète,
//     ratio naturel inchangé.
//
// MISE EN SCÈNE (une fois, au défilement) — les glyphes restent
// PIXELS : chaque élément qui bouge possède sa fenêtre opaque
// découpée en `clip-path` (« volet ») contenant une copie de
// l'affiche. Au repos, le volet est rigoureusement superposé à
// l'image de fond (pixels identiques = invisible) ; pendant
// l'entrée, seule la copie du volet bouge (fondu + translation)
// dans sa fenêtre, sans jamais laisser transparaître l'image de
// fond. Aucun détourage, aucun réédition de texte, aucun masque :
// le texte brodé (encre + rouge) est purement statique.
// Chronologie déclenchée à ~18 % visibles (IntersectionObserver,
// puis déconnexion — strictement une fois) :
//   t=0     bannière entière : fondu + montée 18px, 650ms ;
//   t=220ms titre blanc (« Réservations en ») 550ms ;
//   t=320ms « 2 minutes » rouge, +100ms après le blanc ;
//   t=380ms l'aiguille rouge du chrono pivote 17° puis revient,
//           650ms, origine au centre du cadran ;
//   t=480ms écran du smartphone : fondu + montée + léger 0.98→1 ;
//   t=640/740/840ms les trois avantages, en cascade de 100ms.
// État de repos = état final ; sous `prefers-reduced-motion` ou
// sans JavaScript, tout est simplement visible.
// ============================================================
const PROMO_ALT =
  "Réservations en 2 minutes — choisissez votre voiture, réservez en quelques clics et prenez la route en toute simplicité. Sans carte de crédit, confirmation immédiate. AHMED RED CARS.";

/**
 * Volet d'animation : fenêtre découpée dans la scène (clip-path +
 * teinte de repli échantillonnée sur le fond de l'affiche) contenant
 * une copie complète de l'affiche. C'est cette copie — et elle seule,
 * dans les limites fixes de la fenêtre — qui s'anime.
 */
function PromoPane({
  clip,
  background,
  origin,
  role,
  delay = 0,
  art,
}: {
  /** `inset(...)` ou `polygon(...)` exprimé dans le repère de la scène. */
  clip: string;
  /** Teinte plate sous l'image flottante (visible en fondu). */
  background: string;
  /** `transform-origin` de la copie (cadran du chrono, centre écran). */
  origin?: string;
  role: "title" | "benefit" | "phone" | "watch";
  /** Décalage d'apparition `--d`, en ms. */
  delay?: number;
  art: "m" | "d";
}) {
  return (
    <div
      aria-hidden="true"
      className={`promo-pane promo-pane--${role}${
        role === "title" || role === "benefit" ? " promo-pane--rise" : ""
      }`}
      style={{ clipPath: clip, background, "--d": `${delay}ms` } as CSSProperties}
    >
      <Image
        src={art === "m" ? promoBannerMobile : promoBannerDesktop}
        alt=""
        aria-hidden="true"
        quality={82}
        sizes={
          art === "m"
            ? "calc(100vw - 32px)"
            : "(max-width: 1088px) calc(100vw - 48px), 1024px"
        }
        className={
          art === "m"
            ? "promo-pane__img absolute inset-0 h-full w-full object-cover object-[50%_25%]"
            : "promo-pane__img absolute inset-0 h-full w-full object-cover"
        }
        style={origin ? { transformOrigin: origin } : undefined}
      />
    </div>
  );
}

export function PromoBanner() {
  // « armed » : la bannière attend le déclenchement (ou la réduction de
  // mouvement / l'absence de JS, où elle s'affiche telle quelle) ;
  // « play » : les animations uniques se déclenchent, puis tout reste
  // définitivement statique.
  const [promo, setPromo] = useState<"armed" | "play">("armed");
  const promoFigureRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = promoFigureRef.current;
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
    /* Affiche centrée, largeur plafonnée : elle reste un bloc de
        conversion élégant, jamais un plein-cadre écrasant. Le fond
        encre sous l'image évite tout flash blanc au chargement ;
        l'ombre est celle des cartes nuit existantes. Le rayon
        `rounded-2xl` est celui des cartes véhicule.
        La bannière n'apporte ni <section> ni conteneur propre : elle
        vit dans le conteneur de la section « LIEU DE PRISE EN CHARGE »
        (PickupSection), au-dessus du titre. Le `mb` (24/28/32 px) est
        l'écart entre la bannière et ce titre. */
    <figure
      ref={promoFigureRef}
      data-promo={promo}
      aria-label="Réservations en 2 minutes"
      className="promo-banner mx-auto mb-6 w-full max-w-5xl overflow-hidden rounded-2xl border border-black/[0.07] bg-[#101013] shadow-[var(--shadow-card-night)] sm:mb-7 lg:mb-8"
    >
      {/* Mobile (≤ 639 px) : composition dédiée, cadrée en 16/9
          (−15 % de hauteur environ) sans réduire la lisibilité.
          Repère des volets : la bande visible de l'affiche source
          1536×1024 (y 40→904) → x% = x/15.36, y% = (y−40)/8.64. */}
      <div className="relative sm:hidden">
        <Image
          src={promoBannerMobile}
          alt={PROMO_ALT}
          quality={82}
          sizes="calc(100vw - 32px)"
          className="aspect-[16/9] w-full object-cover object-[50%_25%] sm:hidden"
        />
        {/* Titre blanc « Réservations en » (fenêtres séparées, sans
            recouvrement : les fonds de repli ne masquent jamais les
            glyphes voisins). */}
        <PromoPane
          art="m"
          role="title"
          delay={220}
          clip="inset(28.01% 55.73% 60.76% 7.75%)"
          background="#08090b"
        />
        <PromoPane
          art="m"
          role="title"
          delay={220}
          clip="inset(42.36% 84.96% 48.96% 7.62%)"
          background="#08090b"
        />
        {/* « 2 minutes » en rouge, 100ms après le blanc. */}
        <PromoPane
          art="m"
          role="title"
          delay={320}
          clip="inset(40.16% 55.66% 48.96% 16.02%)"
          background="#08090b"
        />
        {/* Aiguilles du chrono : double aiguille mobile (verticale +
            diagonale) autour de la bulle centrale. La fenêtre est un
            secteur arrondi (disque + éventail) tourné de −17° à +17°
            ; le pivot est exactement le centre du cadran. */}
        <PromoPane
          art="m"
          role="watch"
          delay={380}
          origin="50.91% 38.08%"
          clip="polygon(49.40% 33.18%, 50.71% 32.88%, 51.32% 32.94%, 52.18% 33.01%, 53.23% 34.36%, 53.88% 36.36%, 54.03% 37.89%, 51.80% 38.81%, 51.16% 39.76%, 50.35% 39.50%, 49.94% 38.23%, 49.72% 37.08%)"
          background="#070809"
        />
        {/* Écran du smartphone (quad en perspective, marges propres
            aux bords de l'écran — les doigts du décor ne bougent
            jamais). Interface = logo, carte, coche, texte. */}
        <PromoPane
          art="m"
          role="phone"
          delay={480}
          origin="75.31% 64.81%"
          clip="polygon(63.87% 39.58%, 79.29% 36.81%, 86.52% 88.54%, 71.55% 94.33%)"
          background="#0a0e12"
        />
        {/* Les trois avantages (icône blanche + deux lignes blanches),
            cascade de 100ms. Le troisième frôle le bord chaud du
            décor : son fond de repli est un léger dégradé. */}
        <PromoPane
          art="m"
          role="benefit"
          delay={640}
          clip="inset(71.41% 83.27% 10.65% 7.68%)"
          background="#08090b"
        />
        <PromoPane
          art="m"
          role="benefit"
          delay={740}
          clip="inset(71.30% 66.15% 10.65% 23.37%)"
          background="#0a0b0c"
        />
        <PromoPane
          art="m"
          role="benefit"
          delay={840}
          clip="inset(71.30% 53.45% 10.65% 37.43%)"
          background="linear-gradient(93deg, #0c0d0d, #2a221e)"
        />
      </div>
      {/* Tablette & desktop : affiche paysage (même message, l'alt
          est vide pour ne pas doubler la lecture du lecteur d'écran).
          Repère des voletx : scène 1264×848 → x% = x/12.64,
          y% = y/8.48. */}
      <div className="relative hidden sm:block">
        <Image
          src={promoBannerDesktop}
          alt=""
          aria-hidden="true"
          quality={82}
          sizes="(max-width: 1088px) calc(100vw - 48px), 1024px"
          className="hidden h-auto w-full sm:block"
        />
        <PromoPane
          art="d"
          role="title"
          delay={220}
          clip="inset(26.06% 52.37% 63.21% 4.83%)"
          background="#0c1014"
        />
        <PromoPane
          art="d"
          role="title"
          delay={220}
          clip="inset(39.27% 86.63% 52.24% 4.59%)"
          background="#0c1014"
        />
        <PromoPane
          art="d"
          role="title"
          delay={320}
          clip="inset(37.03% 53.80% 52.00% 14.08%)"
          background="#0c1014"
        />
        {/* Aiguille unique (tulipe) du chrono. */}
        <PromoPane
          art="d"
          role="watch"
          delay={380}
          origin="52.65% 42.22%"
          clip="polygon(52.16% 39.48%, 53.24% 39.52%, 54.15% 40.47%, 54.52% 41.73%, 53.69% 42.78%, 53.21% 43.65%, 52.27% 43.77%, 51.61% 42.78%, 51.69% 41.39%, 52.37% 40.62%)"
          background="#0b1015"
        />
        <PromoPane
          art="d"
          role="phone"
          delay={480}
          origin="82.67% 53.30%"
          clip="inset(28.07% 9.49% 21.46% 74.84%)"
          background="#0e1216"
        />
        <PromoPane
          art="d"
          role="benefit"
          delay={640}
          clip="inset(74.06% 83.54% 8.61% 4.43%)"
          background="#0c1014"
        />
        <PromoPane
          art="d"
          role="benefit"
          delay={740}
          clip="inset(74.06% 67.25% 8.61% 20.73%)"
          background="#0c1014"
        />
        <PromoPane
          art="d"
          role="benefit"
          delay={840}
          clip="inset(74.06% 52.77% 8.61% 35.05%)"
          background="#0c1014"
        />
      </div>
    </figure>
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
      {/* Photo — exactement la même donnée que la carte Peugeot 208__2/3 :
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
  // Photo portée par la fiche Peugeot 208__2/3 indiquée par l'agence.
  // Même slug que sa page publique : tolère les séparateurs de saisie,
  // sans sélectionner par erreur une autre 208. Cette photo reste liée
  // à la fiche véhicule dans l'application de gestion.
  const fleetPhoto = useMemo(
    () => liveVehicles.find(
      (v) => vehicleSlug(v) === "peugeot-208-2-3" && !!v.imageUrl,
    ) ?? null,
    [liveVehicles],
  );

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
// LIEU DE PRISE EN CHARGE — un sélecteur, pas une vitrine.
// Quatre points Rabat–Salé, quatre pilules, un seul panneau dont le
// contenu est remplacé. Casablanca n'y figure pas : le bloc sert le
// bassin de l'agence. Le détail vit dans `pickup-selector.tsx`.
//
// La bannière promo « Réservations en 2 minutes » FAIT PARTIE de
// cette section : elle ouvre le bloc, et le titre « Votre arrivée,
// notre priorité » (chapeau du sélecteur) se lit juste en dessous.
// ============================================================
export function PickupSection() {
  return (
    /* Registre SERRÉ : `section-y--tight` divise la respiration de la
       section par deux (10 / 11 / 14 px selon le palier). Le sélecteur
       (chapeau, pilules, panneau) reste un OUTIL compact qui doit tenir
       dans un seul écran de téléphone (≈ 380–470 px) ; la bannière promo
       qui ouvre la section apporte son propre écart (mb du <figure>).

       Ni photo, ni fond : le site a déjà son hero et sa section
       « Signature » pour l'image. Ici, on choisit et on réserve. */
    <section className="section-y section-y--tight bg-background text-foreground">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Bannière promo « Réservations en 2 minutes » — partie
            intégrante de la section : elle ouvre le bloc, et le titre
            « Votre arrivée, notre priorité » se lit juste en dessous. */}
        <PromoBanner />
        <Reveal variant="lead" className="min-w-0">
          <PickupSelector />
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
