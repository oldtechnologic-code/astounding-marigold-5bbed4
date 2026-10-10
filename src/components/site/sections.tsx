"use client";

import type { ComponentType, CSSProperties, MouseEvent as ReactMouseEvent, ReactNode } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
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
// Logo de l'agence, posé en HTML sur la carte (jamais cuit dans la photo) :
// net à toute résolution, et repositionnable sans régénérer l'image.
import brandLogo from "@public/fertugf-transparent.png";
// Photo officielle de la flotte 2026 (section « Nos véhicules ») : les cinq
// véhicules de l'agence — Opel Corsa grise, Peugeot noire, Peugeot grise,
// Seat grise et Volkswagen T-Roc — plaques floutées à la source, AUCUN
// texte ni logo incrusté (les textes de la photo sont posés en HTML).
// Pour changer de photo : remplacer ce fichier ou pointer vers un autre.
import fleetPhoto2026 from "@public/flotte/flotte-2026-a.jpg";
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
  CalendarCheck,
  Car,
  CarFront,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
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
  Star,
  Truck,
  User,
  Users,
  UsersRound,
  Wallet,
  Zap,
} from "lucide-react";
import { advantages, bookingProcess } from "@/lib/content";
import { FleetSearchForm } from "@/components/site/fleet-search";
import { PickupSelector } from "@/components/site/pickup-selector";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/components/site/i18n-provider";
import { VehicleCard, VehicleImage, FUEL_LABEL, TRANS_LABEL } from "@/components/site/vehicle-card";
import { vehicleSlug } from "@/lib/utils";
import { requestPickupPreset } from "@/lib/pickup-intent";
import type { Agency, PublicVehicle } from "@/lib/types";
import { WhatsAppGlyph } from "@/components/site/whatsapp-glyph";
import { useLiveVehicles } from "@/components/site/use-live-vehicles";
import { useAutoAdvanceRail, stepRail } from "@/components/site/use-auto-advance-rail";
import { useHeroParallax } from "@/components/site/use-hero-parallax";
import { HeroBackdrop } from "@/components/site/hero-backdrop";
import { HERO_FADE_MS, HeroSlidesProvider, useHeroSlides } from "@/components/site/hero-slides";
import { Reveal, stagger } from "@/components/site/reveal";
import { Eyebrow } from "@/components/site/eyebrow";
import { BrandEmblem } from "@/components/site/brand-emblem";
import { TestimonialsCarousel } from "@/components/site/testimonials-carousel";
import { FaqAccordion } from "@/components/site/faq-accordion";
import { ProQuoteForm } from "@/components/site/pro-quote-form";
import { BRAND_SIGNATURE } from "@/components/ui/brand-signature";
import { isVehicleBookable } from "@/lib/vehicle-status";
import { formatMAD } from "@/lib/format";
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
        {BRAND_SIGNATURE}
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
//   3. fond opaque `#2e2618` sous la photo : jamais de trou blanc.
// Le voile directionnel (globals.css) n'assombrit que le côté du
// texte : le véhicule et la kasbah gardent toute leur lumière.
// ============================================================
/* Les deux photographies, l'art direction `<picture>`, le fondu
   enchaîné et l'indicateur vivent dans `HeroBackdrop` — un composant
   STRICTEMENT interne au héros (src/components/site/hero-backdrop.tsx).
   Ne rien importer d'autre ici : le contenu du héros ne doit jamais
   remonter de rendu quand le fond change. */

/**
 * UNE SCÈNE DE TEXTE — superposée aux autres, une seule lisible.
 *
 * Les deux scènes occupent LA MÊME CELLULE de grille : la hauteur du
 * bloc est celle de la plus haute, donc rien ne bouge au changement —
 * ni le titre, ni le bouton de réservation (zéro CLS). La scène qui
 * part s'efface d'abord, la nouvelle se pose ensuite (`--enter`) :
 * c'est ce léger décalage qui fait la transition « professionnelle »
 * plutôt qu'un simple clignotement.
 *
 * `visibility: hidden` (globals.css) sort la scène inactive de l'ordre
 * de tabulation et de l'arbre d'accessibilité : un lecteur d'écran
 * n'entend jamais les deux textes à la fois.
 */
function HeroScene({
  active,
  entrance,
  enterMs,
  className,
  children,
}: {
  active: boolean;
  /** Scène présente au premier écran : elle seule joue l'ouverture. */
  entrance: boolean;
  enterMs: number;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn("hero-copy__layer", className)}
      data-active={active ? "true" : "false"}
      /* `false` coupe les animations d'ouverture (.hero-rise /
         .arc-title-rise) des scènes qui ne sont pas au premier écran :
         elles arrivent déjà posées, portées par le seul fondu. */
      data-entrance={entrance ? "true" : "false"}
      aria-hidden={active ? undefined : "true"}
      style={{ "--enter": `${enterMs}ms` } as CSSProperties}
    >
      {children}
    </div>
  );
}

/**
 * HÉROS — l'horloge d'abord, la scène ensuite.
 * `HeroSlidesProvider` tient le minuteur commun à la photographie et au
 * texte : ils changent ENSEMBLE, à la même seconde, pour la même durée.
 */
export function Hero() {
  return (
    <HeroSlidesProvider>
      <HeroStage />
    </HeroSlidesProvider>
  );
}

function HeroStage() {
  const { t } = useI18n();
  /* Scène visible — la MÊME valeur que celle qui pilote la
     photographie (hero-slides.tsx). Le texte ne peut pas se
     désynchroniser du fond : il n'y a qu'un seul index. */
  const { index } = useHeroSlides();
  /* Les deux scènes : [0] voyage & sérénité, [1] luxe automobile.
     Repli sur l'ancien contenu si un dictionnaire ne les porte pas. */
  const scenes = t.hero.slides?.length
    ? t.hero.slides
    : [
        {
          eyebrow: t.hero.eyebrow,
          title: t.hero.immersive.title,
          subtitle: t.hero.subtitle,
          trust: t.hero.immersive.trust,
        },
      ];
  /* Garde-fou : si un dictionnaire ne portait qu'une scène, l'index de
     la photographie resterait valide et le texte ne disparaîtrait pas. */
  const sceneIndex = index % scenes.length;
  /* Parallaxe du héros, en un seul endroit :
       · 26 px de débattement au DÉFILEMENT — la profondeur se sent,
         elle ne se voit pas ;
       · 14 px de débattement au POINTEUR (desktop à pointeur fin
         uniquement, jamais au doigt, jamais sous mouvement réduit).
     Le hook n'écrit que des variables CSS, une fois par frame. */
  const parallaxRef = useHeroParallax<HTMLElement>(26);
  /* SÉQUENCE D'OUVERTURE — un seul récit, joué UNE fois :
       0 ms   la photographie se révèle et se dépose (hero-plate-in +
              arc-settle, globals.css) ;
       180 ms l'offre et le territoire (eyebrow) ;
       280 ms le titre — il monte et la lettre se pose ;
       420 ms AHMEDREDCAR, puis son filet de signature (500 ms) ;
       560 ms la phrase de soutien ;
       680 ms le CTA, en dernier : fondu + 4 % d'échelle, aucun rebond ;
       820 ms les trois preuves.
     Le décalage est porté par `--d` ; les durées et les courbes vivent
     dans `.hero-rise` / `.arc-title-rise` (globals.css). */
  const delay = (ms: number) => ({ "--d": `${ms}ms` } as CSSProperties);

  /* RÉSERVER — DÉFILEMENT FLUIDE VERS LA CARTE.
     Le bouton reste une ANCRE (`href="#reservation"`) : sans JavaScript,
     ou si la carte n'était pas dans le document, c'est le navigateur qui
     fait le travail, exactement comme avant. Avec JavaScript, le clic est
     pris en main — `preventDefault` puis `scrollIntoView` en douceur — et
     l'ancre est réécrite dans l'URL (`pushState`, l'API que Next
     synchronise avec son routeur).
     POURQUOI PAS LE COMPORTEMENT NATIF : un second clic sur la même ancre
     (l'URL porte déjà `#reservation`) n'était plus défilé par Next —
     l'ancre identique ne déclenche aucune navigation. Ici, chaque clic
     refait le geste.
     Le défilement s'arrête SOUS l'en-tête fixe : `scroll-margin-top`
     (posé sur la carte, `--header-h` + 1 rem) ménage la place du titre de
     la carte, qui n'est jamais caché. Sous `prefers-reduced-motion`, le
     déplacement est immédiat : aucun mouvement imposé. */
  const scrollToBooking = (event: ReactMouseEvent<HTMLAnchorElement>) => {
    const card = document.getElementById("reservation");
    if (!card) return;
    event.preventDefault();
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    card.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" });
    if (window.location.hash !== "#reservation") {
      window.history.pushState(null, "", "#reservation");
    }
  };

  return (
    <section
      ref={parallaxRef}
      className="hero relative isolate flex min-h-[600px] flex-col overflow-hidden bg-[#2e2618] text-white sm:min-h-[580px] lg:min-h-[640px] xl:min-h-[700px]"
      /* Durée du fondu : UNE seule valeur, définie en JS
         (`HERO_FADE_MS`, hero-slides.tsx) et distribuée en CSS à la
         photographie, au voile et au texte. */
      style={{ "--hero-fade": `${HERO_FADE_MS}ms` } as CSSProperties}
    >
      {/* Photographie — permanente, et désormais DOUBLE : deux visuels
          du même univers qui alternent en fondu enchaîné lent. Le
          conteneur porte la parallaxe ET la photo peinte, chaque plaque
          porte son fondu, le cadre intérieur porte la pose d'ouverture
          puis sa respiration : les mouvements ne se marchent jamais
          dessus, et le contenu ci-dessous n'est JAMAIS remonté. */}
      <HeroBackdrop />

      {/* Contenu — composition asymétrique premium :
          · MOBILE : bloc centré dans la hauteur restante, hiérarchie
            marque → titre → texte → CTA, le véhicule tient la bande
            basse de la photographie ;
          · lg et plus : colonne de lecture calée au début de ligne
            (gauche en FR, droite en AR grâce aux classes logiques et au
            miroir de la photo), largeur bornée à ~600 px — le véhicule
            occupe la moitié dominante du cadre, jamais recouvert. */}
      <div className="hero-content relative z-20 mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 pt-[calc(var(--header-h)+16px)] pb-[76px] sm:px-6 sm:pt-[calc(var(--header-h)+32px)] sm:pb-[120px] lg:px-8 lg:pt-[calc(var(--header-h)+44px)] lg:pb-[150px] xl:px-10 2xl:max-w-[90rem] 2xl:px-12">
        {/* `hero-copy-stack` ne porte aucune règle « desktop » : c'est le
            point d'accroche, en CSS, de l'alignement TÉLÉPHONE. Sur mobile
            le bloc se pose sur la carte de réservation (`justify-end`) au
            lieu de flotter au centre : l'espace vide entre les boutons et
            la carte disparaît (voir globals.css, « PREMIER ÉCRAN
            TÉLÉPHONE »). À partir de 640 px, `justify-center` reste maître. */}
        <div className="hero-copy-stack flex w-full flex-1 flex-col items-center justify-center text-center lg:max-w-[600px] lg:items-start lg:text-start xl:max-w-[640px]">
          {/* ----------------------------------------------------------
              SCÈNES — l'offre + le titre. Les deux scènes sont empilées
              dans la MÊME cellule : la hauteur réservée est celle de la
              plus haute, donc le changement ne déplace rien.
              Scène 01 : le voyage, la sérénité (corniche au couchant).
              Scène 02 : le luxe automobile (signature rouge, studio).
              ---------------------------------------------------------- */}
          <div className="hero-copy w-full">
            {scenes.map((scene, i) => (
              <HeroScene key={i} active={i === sceneIndex} entrance={i === 0} enterMs={380}>
                {/* Eyebrow — l'offre et le territoire en une ligne : ce
                    que propose l'agence, et où, avant même le titre. */}
                <p
                  className="hero-eyebrow hero-rise max-sm:hidden flex items-center gap-2.5 text-[10.5px] font-semibold uppercase leading-4 tracking-[0.19em] text-white/78 sm:text-[11px] sm:tracking-[0.22em]"
                  style={delay(180)}
                >
                  <span className="h-[2px] w-5 shrink-0 bg-red-lift/90" aria-hidden="true" />
                  {scene.eyebrow}
                </p>

                {/* Headline — focal point éditorial. Archivo, gras
                    extrême, interlettre légèrement ouverte : le bloc
                    monte, l'interlettre se pose, la lettre se met en
                    place. La scène 01 porte le H1 de la page (il reste
                    dans le DOM en permanence, référencement intact) ;
                    la scène 02 est une accroche visuelle, jamais un
                    second H1. */}
                {i === 0 ? (
                  <h1
                    className="arc-hero-title arc-title-rise mt-4 max-w-[15ch] text-balance font-hero text-[clamp(2.1rem,min(12.5vw,5.8vh),3.5rem)] font-black uppercase leading-[0.97] text-white [text-shadow:0_2px_28px_rgba(0,0,0,0.42),0_1px_2px_rgba(0,0,0,0.3)] sm:mt-5 sm:max-w-none sm:text-[clamp(2.7rem,5.4vw,3.55rem)] lg:mt-6 lg:text-[3.9rem] xl:text-[4.3rem]"
                    style={{ "--d": "280ms" } as CSSProperties}
                  >
                    {scene.title}
                  </h1>
                ) : (
                  <p
                    className="arc-hero-title arc-title-rise mt-4 max-w-[15ch] text-balance font-hero text-[clamp(2.1rem,min(12.5vw,5.8vh),3.5rem)] font-black uppercase leading-[0.97] text-white [text-shadow:0_2px_28px_rgba(0,0,0,0.42),0_1px_2px_rgba(0,0,0,0.3)] sm:mt-5 sm:max-w-none sm:text-[clamp(2.7rem,5.4vw,3.55rem)] lg:mt-6 lg:text-[3.9rem] xl:text-[4.3rem]"
                  >
                    {scene.title}
                  </p>
                )}
              </HeroScene>
            ))}
          </div>

          {/* Signature de marque — AHMEDREDCAR et sa devise, juste sous
              le titre : la marque se lit avant le texte de soutien. */}
          <BrandSignature night className="hero-rise mt-4 max-sm:hidden lg:hidden" style={delay(420)} />
          <BrandSignature
            night
            align="start"
            className="hero-rise mt-4 hidden lg:inline-flex"
            style={delay(420)}
          />

          {/* Filet de signature : bordeaux prolongé d'un segment
              champagne — la seule pointe d'or du premier écran. */}
          <span
            className="hero-rise mt-5 max-sm:hidden flex h-[2px] w-16 items-stretch overflow-hidden rounded-full sm:w-20"
            style={delay(500)}
            aria-hidden="true"
          >
            <span className="h-full flex-1 bg-red" />
            <span className="h-full w-1/4 bg-gold/80" />
          </span>

          {/* Texte de soutien — propre à la scène, et il entre juste
              après le titre (420 ms) : la phrase de la scène 01 parle
              du voyage, celle de la scène 02 de la flotte premium.
              TÉLÉPHONE : il s'efface (`hidden sm:block`). Le premier
              écran d'un téléphone garde le titre et les deux boutons,
              rien de plus : la carte de réservation remonte donc dans
              l'écran. À partir de 640 px, la phrase est là, inchangée
              — dans les deux scènes, elle est rendue par le même bloc. */}
          <div className="hero-copy w-full">
            {scenes.map((scene, i) => (
              <HeroScene key={i} active={i === sceneIndex} entrance={i === 0} enterMs={460}>
                <p
                  className="hero-rise mt-4 hidden max-w-[38ch] text-[14px] font-medium leading-relaxed text-white/88 [text-shadow:0_1px_14px_rgba(0,0,0,0.38)] sm:mt-5 sm:block sm:text-[15px] lg:max-w-[42ch]"
                  style={delay(560)}
                >
                  {scene.subtitle}
                </p>
              </HeroScene>
            ))}
          </div>

          {/* Téléphone uniquement : UNE phrase courte, la même pour les deux
              scènes (`t.hero.subtitle`). Le paragraphe long de chaque scène
              reste ci-dessus, réservé à partir de 640 px. */}
          <p
            className="hero-rise mt-4 text-[15px] font-medium leading-snug text-white/92 [text-shadow:0_1px_14px_rgba(0,0,0,0.45)] sm:hidden"
            style={delay(560)}
          >
            {t.hero.subtitle}
          </p>

          {/* CTA — un seul geste principal (le bouton clair qui conduit à
              la carte de réservation, ancre #reservation — défilement
              fluide pris en main au clic, voir `scrollToBooking`),
              épaulé d'un lien secondaire discret vers la flotte. Jamais
              deux boutons de même poids. */}
          <div
            className="hero-rise hero-rise--cta mt-6 flex flex-wrap items-center justify-center gap-3 sm:mt-7 sm:gap-4 lg:justify-start"
            style={delay(680)}
          >
            <a
              href="#reservation"
              onClick={scrollToBooking}
              className="btn-luxe group max-sm:hidden inline-flex h-11 items-center justify-center gap-2.5 rounded-xl border border-gold/45 px-7 text-[13px] font-bold uppercase tracking-[0.06em] text-ink hover:border-gold/90 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-gold/60 sm:h-[50px] sm:px-9 sm:text-[13.5px]"
            >
              <span className="btn-luxe__sheen" aria-hidden="true" />
              {t.hero.ctaPrimary}
              <ArrowRight
                className="h-4 w-4 text-gold-deep transition-transform duration-[400ms] ease-out group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1"
                strokeWidth={2.2}
              />
            </a>
            <Link
              href="/vehicules"
              className="group inline-flex h-[52px] w-full max-w-[280px] items-center justify-center gap-2 rounded-xl border border-red bg-red px-8 text-[15px] font-semibold tracking-[-0.01em] text-white backdrop-blur-[2px] transition-all duration-300 ease-out hover:border-red-deep hover:bg-red-deep focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-red/35 focus-visible:ring-offset-2 sm:h-[50px] sm:w-auto sm:max-w-none sm:border-white/35 sm:bg-white/[0.06] sm:px-8 sm:text-[13px] sm:font-semibold sm:uppercase sm:tracking-[0.06em] sm:hover:border-white/70 sm:hover:bg-white/[0.12] sm:focus-visible:ring-white/45 sm:focus-visible:ring-offset-0"
            >
              {t.hero.ctaSecondary}
              <ArrowUpRight
                className="h-4 w-4 opacity-85 transition-transform duration-300 ease-out group-hover:-translate-y-0.5 group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5"
                strokeWidth={2.2}
              />
            </Link>
          </div>

          {/* Preuves — trois garanties existantes (messages.ts), icône +
              mot : l'information n'est jamais portée par la seule
              couleur. Masquées sur téléphone : la réassurance y vit déjà
              sous la carte de réservation, juste en dessous. */}
          {/* `sm:grid` et non `sm:block` : l'utilitaire Tailwind prime sur
              `.hero-copy` — il doit donc rétablir la grille d'empilement,
              sinon les deux scènes se suivraient au lieu de se superposer. */}
          <div className="hero-copy hidden w-full sm:grid">
            {scenes.map((scene, i) => (
              <HeroScene key={i} active={i === sceneIndex} entrance={i === 0} enterMs={540}>
                <ul
                  className="hero-rise mt-7 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 lg:mt-8 lg:justify-start"
                  style={delay(820)}
                >
                  {scene.trust.map((item) => (
                    <li
                      key={item}
                      className="flex items-center gap-1.5 text-[12px] font-medium leading-5 text-white/82 [text-shadow:0_1px_10px_rgba(0,0,0,0.4)]"
                    >
                      <CheckCircle2
                        className="h-3.5 w-3.5 shrink-0 text-gold/95"
                        strokeWidth={2.4}
                        aria-hidden="true"
                      />
                      {item}
                    </li>
                  ))}
                </ul>
              </HeroScene>
            ))}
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
    <section className="relative [--overlap:40px] sm:[--overlap:48px] lg:[--overlap:68px]">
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
            · mobile   : 40 px — le bas de la photographie passe SOUS la
              carte (cible demandée) ; la réserve basse du héros est
              calée sur cette même valeur (`globals.css`, « PREMIER ÉCRAN
              TÉLÉPHONE » : 40 px + 8 px d'air), donc les boutons du héros
              ne sont jamais recouverts ;
            · tablette : 48 px ;
            · desktop  : 68 px (chevauchement plus appuyé, toujours dans
              la fourchette 50-70 px).
          La carte est la PREMIÈRE chose visible dans cette zone : pas
          de titre ni d'eyebrow au-dessus, le titre est DANS l'en-tête
          de la carte. */}
      <div className="relative z-10 mx-auto mt-[calc(var(--overlap)*-1)] max-w-7xl px-3 pb-2.5 sm:px-6 sm:pb-3.5 lg:px-8 lg:pb-4 xl:px-10 2xl:max-w-[90rem] 2xl:px-12">
        <Reveal variant="lead">
          {/* Carte premium intégrée — ivoire neutre légèrement chaud,
              bordure fine, ombre douce : elle flotte sur la photographie
              et lui appartient. Le rouge n'apparaît que dans les accents
              (filet de titre, états actifs). */}
          <div
            id="reservation"
            className="booking-card scroll-mt-[calc(var(--header-h)+1rem)] overflow-hidden rounded-2xl"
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
// RÉASSURANCE — une seule ligne de confiance, immédiatement après
// la réservation. Une hiérarchie claire : avis, flotte, catégories,
// assistance. Les mêmes données réelles sont conservées, mais dans
// un seul geste visuel au lieu de deux bandes concurrentes.
// ============================================================
export function TrustRow({ vehicles = [] }: { vehicles?: PublicVehicle[] }) {
  const { t, locale } = useI18n();
  const fleetCount = vehicles.length;
  const categoryCount = new Set(vehicles.map((v) => v.category.name)).size;
  const short = (s: string) => s.trim().split(/\s+/)[0];
  const stats = [
    { value: fleetCount > 0 ? String(fleetCount) : "—", label: short(t.stats.vehicles) },
    { value: categoryCount > 0 ? String(categoryCount) : "—", label: short(t.stats.categories) },
    { value: "7j/7", label: short(t.stats.support) },
  ];

  return (
    <section className="trust-row bg-background">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 xl:px-10 2xl:max-w-[90rem] 2xl:px-12">
        <Reveal variant="line">
          <dl className="trust-row__grid">
            <div className="trust-row__item trust-row__item--rating">
              <dt className="sr-only">{t.testimonials.eyebrow}</dt>
              <dd
                className="trust-row__rating"
                aria-label={locale === "ar" ? "تقييم 4.8 من 5، أكثر من 250 تقييماً" : "Note de 4,8 sur 5, plus de 250 avis"}
              >
                <span className="trust-row__stars" aria-hidden="true">
                  {Array.from({ length: 5 }).map((_, index) => (
                    <Star key={index} className="h-3.5 w-3.5 fill-gold text-gold" />
                  ))}
                </span>
                <span className="trust-row__rating-value tnum">4,8/5</span>
                <span className="trust-row__rating-count tnum">
                  {locale === "ar" ? "250+ تقييم" : "250+ avis"}
                </span>
              </dd>
            </div>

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
// Mobile : rail à aimantation, grands cadres, le suivant dépasse
// pour inviter au geste. Desktop (≥ 1024 px) : LE MÊME rail reste un
// rail — trois cartes visibles (largeur = (rail − 2 gouttières) / 3),
// défilement horizontal aimanté, avance automatique, flèches en boucle.
// À trois véhicules ou moins, le grand écran renonce au carrousel :
// cartes centrées, aucune flèche, rien qui défile.
// ============================================================
export function FleetShowroom({ vehicles }: { vehicles: PublicVehicle[] }) {
  const { t } = useI18n();
  const liveVehicles = useLiveVehicles(vehicles);

  // Affordance du rail : progression réelle du défilement (0 → 1) pour
  // la barre sous les cartes. Le scrollLeft peut être négatif en RTL :
  // on travaille en valeur absolue.
  const railRef = useRef<HTMLDivElement | null>(null);
  // Zone du carrousel : le rail ET ses flèches. Le focus clavier sur
  // l'un ou l'autre suspend l'avance automatique (voir useAutoAdvanceRail).
  const railZoneRef = useRef<HTMLDivElement | null>(null);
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

  // Grand écran : la flotte ne devient un carrousel que si elle DÉBORDE les
  // trois cartes visibles. À trois véhicules ou moins : cartes centrées,
  // pas de flèches, rien qui défile. Le mobile, lui, garde son rail à
  // aimantation quelle que soit la taille de la flotte.
  const carouselOnDesktop = shown.length > 3;

  // Auto-défilement du rail : une carte toutes les 3 s, boucle sur la
  // première après la dernière, et priorité absolue au geste (appui, swipe,
  // survol, molette, clavier suspendent l'avance). Comportement uniquement —
  // aucune classe, aucun repère visuel n'est touché. Sur grand écran non
  // défilable (≤ 3 cartes), le hook rend simplement la main.
  useAutoAdvanceRail(railRef, shown.length, railZoneRef);

  return (
    <section className="fleet-section bg-background pt-[22px] pb-6 sm:pt-6 sm:pb-8 lg:pt-8 lg:pb-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal variant="lead">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between sm:gap-6">
            <div className="max-w-xl">
              <Eyebrow className="fleet-section__eyebrow">{t.fleet.eyebrow}</Eyebrow>
              <h2 className="arc-section-title !text-[1.35rem] max-sm:!text-[2.5rem] leading-[1.15] sm:!text-[1.85rem] lg:!text-[2.1rem] mt-1.5 text-foreground">
                <span className="fleet-section__title-mobile sm:hidden">{t.home.vehiclesPhotoTitle}</span>
                <span className="fleet-section__title-desktop hidden sm:inline">{t.common.fleetPreviewTitle}</span>
              </h2>
              <p className="fleet-section__description mt-1.5 max-w-lg text-[13.5px] font-medium leading-snug tracking-[-0.01em] text-foreground-soft sm:text-[14.5px] sm:leading-6">
                {t.common.fleetPreviewDesc}
              </p>
            </div>
            <Link
              href="/vehicules"
              className="fleet-section__all link-accent inline-flex items-center gap-1.5 text-[13px] font-semibold sm:mb-0.5 sm:text-[13.5px]"
            >
              {t.home.allFleet}
              <ArrowRight className="rtl-flip h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" strokeWidth={2.2} />
            </Link>
          </div>
        </Reveal>

        {shown.length > 0 ? (
          <>
            <div className="mt-2.5 relative sm:mt-3.5 lg:section-gap" ref={railZoneRef}>
              <div
                ref={railRef}
                className={cn(
                  "snap-rail hide-scrollbar -mx-4 gap-3 scroll-p-4 px-4 pb-1 sm:-mx-6 sm:px-6 sm:scroll-p-6",
                  // Grand écran : le rail RESTE un rail — exactement trois
                  // cartes visibles (largeur = (rail − 2 gouttières) / 3),
                  // défilement horizontal aimanté, gouttières alignées sur
                  // celles de la page. `lg:scroll-p-0` est indispensable :
                  // sans lui, le `scroll-p-6` hérité de `sm:` décalerait
                  // chaque arrêt de 24 px et laisserait dépasser une lanère
                  // de 4ᵉ carte — les arrêts restent affleurants.
                  "lg:mx-0 lg:px-0 lg:pb-0 lg:gap-6 lg:scroll-p-0",
                  // Trois véhicules ou moins : pas de carrousel — les cartes
                  // se posent centrées, même largeur qu'en mode carrousel,
                  // et le rail renonce à tout défilement.
                  !carouselOnDesktop && "lg:justify-center lg:!overflow-visible",
                )}
              >
                {/* Apparition en cascade : la carte entre au moment où
                    elle devient visible — y compris lorsqu'on la fait
                    venir au doigt dans le rail. */}
                {shown.map((v, i) => (
                  <Reveal
                    key={v.id}
                    variant="card"
                    delay={stagger(i)}
                    className="w-[80%] max-w-[20rem] shrink-0 sm:w-[62%] md:w-[46%] lg:w-[calc((100%-3rem)/3)] lg:max-w-none"
                  >
                    <VehicleCard vehicle={v} className="h-full fleet-showroom-card" mobileShowroom />
                  </Reveal>
                ))}
              </div>

              {/* Flèches grand écran — précédent / suivant d'exactement une
                  carte, EN BOUCLE (après la dernière, retour à la première ;
                  avant la première, saut à la dernière). Elles vivent HORS du
                  rail : le défilement compte les enfants du rail comme des
                  cartes. Le focus clavier sur une flèche suspend l'avance
                  automatique (zone de focus `railZoneRef`), et chaque clic
                  laisse les mêmes 4,5 s de calme qu'un swipe. En RTL, les
                  positions logiques (`start`/`end`) et `rtl-flip` inversent
                  le sens : « suivante » regarde vers la gauche. Masquées
                  sous 1024 px — le mobile garde le geste. */}
              {carouselOnDesktop && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      const rail = railRef.current;
                      if (rail) stepRail(rail, -1);
                    }}
                    aria-label={t.home.fleetPrev}
                    className="fleet-arrow absolute start-3 top-1/2 z-20 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-border-strong/60 bg-background/90 text-foreground shadow-[0_10px_28px_rgba(20,14,14,0.25)] backdrop-blur-sm transition-colors duration-200 hover:border-red hover:bg-red hover:text-white focus-visible:border-red focus-visible:bg-red focus-visible:text-white focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-red/30 lg:flex"
                  >
                    <ChevronLeft className="rtl-flip h-5 w-5" strokeWidth={2.4} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const rail = railRef.current;
                      if (rail) stepRail(rail, 1);
                    }}
                    aria-label={t.home.fleetNext}
                    className="fleet-arrow absolute end-3 top-1/2 z-20 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-border-strong/60 bg-background/90 text-foreground shadow-[0_10px_28px_rgba(20,14,14,0.25)] backdrop-blur-sm transition-colors duration-200 hover:border-red hover:bg-red hover:text-white focus-visible:border-red focus-visible:bg-red focus-visible:text-white focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-red/30 lg:flex"
                  >
                    <ChevronRight className="rtl-flip h-5 w-5" strokeWidth={2.4} aria-hidden="true" />
                  </button>
                </>
              )}
            </div>

            {/* Affordance de défilement : barre de progression contrastée
                (rouge de marque sur piste sable) + points de pagination,
                visible à toutes les tailles — le grand écran a lui aussi
                son repère de position. Purement indicatif — le geste et
                les flèches restent maîtres. */}
            <div className="mt-3.5" aria-hidden="true">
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
      <g className="promo-hand stroke-red-photo" style={promoDelay(delay)}>
        <path d="M12 14l3.4-2.9" />
      </g>
    </svg>
  );
}

/**
 * CARTE BARRÉE — « sans carte de crédit ».
 * Les conventions lucide (trait 2, bouts ronds) avec la barre oblique
 * de l'interdiction universelle. Seul picto en rouge : il porte le
 * « non » — le rouge marque, il ne décore pas.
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
      <path d="M4.2 19.8 19.8 4.2" className="stroke-red-photo" />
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
                  "mx-1.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[12px] font-bold tabular-nums sm:h-8 sm:w-8 sm:text-[13px]",
                  active
                    ? "bg-red text-white shadow-[0_0_0_3px_rgba(239,69,85,0.22),0_8px_18px_-10px_rgba(239,69,85,0.85)]"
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
                "w-full text-center text-[10.5px] leading-[1.25] break-words hyphens-auto sm:text-[12px]",
                active ? "font-bold text-white" : "font-medium text-on-night-soft",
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
                i === 1 ? "text-red-photo" : "text-white/90",
              )}
              strokeWidth={2}
            />
            <span
              className={cn(
                "font-medium leading-[1.3] text-on-night-soft",
                mobile ? "text-[9.5px]" : "max-w-[9.5rem] text-[11.5px]",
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
  const bannerBg = locale === "ar" ? promoBannerBgAr : promoBannerBg;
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
              className="promo-el mt-2 font-display text-[clamp(1.5rem,7vw,1.75rem)] font-extrabold leading-[1.08] tracking-[-0.034em] text-on-night"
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
                  <span className="inline-block h-[2px] w-[0.4em] rounded-full bg-red-photo/85" />
                  <span className="inline-block h-[2px] w-[0.24em] rounded-full bg-red-photo/55" />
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
                width={2046}
                height={566}
                sizes="90px"
                className="promo-el h-[24px] w-auto"
                style={promoDelay(300)}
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
              width={2046}
              height={566}
              className="h-[22px] w-auto"
            />
          </div>
          <div className="relative grid min-h-[420px] grid-cols-[minmax(0,54%)_minmax(0,46%)] lg:min-h-[452px]">
            <div className="flex flex-col justify-center py-9 pe-4 ps-8 lg:py-11 lg:ps-11">
              <div className="promo-el" style={promoDelay(220)}>
                <Eyebrow tone="dark">{t.promo.kicker}</Eyebrow>
              </div>
              <p
                className="promo-el mt-3 font-display text-[clamp(2.1rem,3.4vw,2.7rem)] font-extrabold leading-[1.06] tracking-[-0.034em] text-on-night"
                style={promoDelay(300)}
              >
                <span className="block">{t.promo.titleA}</span>
                <span className="block whitespace-nowrap">
                  {t.promo.titleB}
                  <span
                    aria-hidden="true"
                    className="ms-[0.16em] inline-flex items-center gap-[0.13em] rtl-flip"
                  >
                    <span className="inline-block h-[2px] w-[0.4em] rounded-full bg-red-photo/85" />
                    <span className="inline-block h-[2px] w-[0.24em] rounded-full bg-red-photo/55" />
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

// ============================================================
// NOS VÉHICULES — la vitrine et l'offre (ex-section « SIGNATURE »).
// Un seul bloc, deux registers : la PHOTO DE LA FLOTTE 2026 (les cinq
// véhicules de l'agence devant un décor rabatis, textes posés en HTML —
// jamais cuits dans l'image) et la CARTE D'ENCRE qui porte le prix
// d'appel et l'offre de bienvenue. La photo et la carte partagent le
// même cadre arrondi (`rounded-2xl`, coupe nette entre les deux) et
// forment visuellement UN seul objet.
//
// La section ne dit que trois choses : voici les voitures, voici le
// prix de départ, voici l'offre. Aucune pastille d'avantages, aucune
// répétition des sections voisines.
// ============================================================

// Tarif d'appel affiché sous l'offre (consigne de l'agence : « à partir
// de 300 MAD / jour »). Volontairement fixe : c'est un prix d'appel
// commercial, pas le tarif d'une catégorie.
const FLEET_FROM_PRICE = 300;

/**
 * SECTION « NOS VÉHICULES » — l'en-tête, la photo, la carte d'offre.
 *
 * EN-TÊTE — l'Eyebrow « NOS VÉHICULES » (majuscules, interlettre, trait
 * bordeaux à gauche : la grammaire de toutes les sections du site), puis
 * le titre sur DEUX lignes : le nom « Ahmed Red Cars » (l'orthographe
 * exacte du logo : trois mots, avec le S final de « Cars » ; `dir="ltr"` garde l'ordre
 * latin des mots même en arabe) au rouge de la charte, et la devise en
 * grand dans l'encre du titre. Le sous-titre reste générique.
 *
 * LA PHOTO ET LA CARTE forment UN SEUL BLOC : le même `rounded-2xl`
 * (jeton cartes du site) englobe les deux, la coupe entre elles est
 * nette — un objet, pas deux cartes empilées.
 *
 *   · La photo est un FICHIER STATIQUE (public/flotte/ — importé plus
 *     haut) : les cinq véhicules 2026 de l'agence, plaques floutées à
 *     la source, AUCUN texte ni logo incrusté. La légende (« Notre
 *     flotte ») est posée EN HTML dans le coin bas-DÉPART (bas-droite
 *     en arabe via `start`/inset logiques) : traduite, sélectionnable,
 *     repositionnable. Un dégradé sombre de 90 px (transparent → noir
 *     à 70 %) porte son contraste — vertical, donc identique en RTL.
 *
 *   · La carte d'offre, fond noir : sourcil rose/rouge levé (`red-lift`,
 *     la teinte « sur encre » de la charte), titre de l'offre, ligne de
 *     conditions, puis le prix d'appel et le CTA « Voir toute la
 *     flotte » (dégradé bordeaux satiné `btn-satin`, bordure rouge,
 *     pilule — le style des actions principales). Sous 360 px, le
 *     bouton passe SOUS le prix, en pleine largeur ; sa hauteur reste
 *     ≥ 44 px (cible tactile) à toute largeur.
 *
 * RTL — les utilitaires logiques (`start`, `ms`, `rtl-flip`, flexbox)
 * portent toute la symétrie : la légende passe bas-droite, le bloc
 * prix s'inverse, la flèche du bouton pointe vers la gauche. Rien à
 * retourner à la main.
 */
export function SignatureSection() {
  const { t } = useI18n();

  return (
    <section className="relative isolate overflow-hidden bg-background">
      <div className="section-y relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 xl:px-10 2xl:max-w-[90rem] 2xl:px-12">
        {/* ——— EN-TÊTE DE SECTION ——— */}
        <Reveal variant="lead">
          <Eyebrow>{t.home.vehiclesEyebrow}</Eyebrow>
          <h2 className="mt-2.5 text-foreground">
            {/* Ligne 1 — le nom, orthographe du LOGO (3 mots, avec le S
                final de « Cars »), au rouge de la charte. `dir="ltr"` : l'ordre des
                mots reste latin en arabe, l'alignement suit le flux. */}
            <span
              dir="ltr"
              className="block text-[22px] font-bold leading-tight tracking-[0.02em] text-red"
            >
              {t.home.vehiclesBrand}
            </span>
            {/* Ligne 2 — la devise, en grand, dans l'encre du titre. */}
            <span className="mt-1 block font-display text-[clamp(1.75rem,7.5vw,2rem)] font-extrabold leading-[1.12] tracking-[-0.02em]">
              {t.home.vehiclesTitle}
            </span>
          </h2>
          <p className="mt-2 max-w-xl text-[14px] font-medium leading-snug tracking-[-0.01em] text-foreground-soft sm:text-[15px]">
            {t.home.vehiclesSubtitle}
          </p>
        </Reveal>

        {/* ——— LE BLOC : photo + carte d'offre, un seul cadre ——— */}
        <div className="section-gap">
          <Reveal variant="card">
            <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-ink shadow-[var(--shadow-card-night)]">
              {/* PHOTO — la légende est posée en HTML (jamais cuite dans
                  l'image), sur un dégradé sombre de 90 px. */}
              <div className="relative">
                <Image
                  src={fleetPhoto2026}
                  alt={t.home.fleetPhotoAlt}
                  width={1376}
                  height={768}
                  sizes="(max-width: 1280px) 100vw, 1216px"
                  quality={82}
                  className="h-auto w-full"
                />
                {/* Dégradé — transparent → noir à 70 %, 90 px de haut :
                    vertical, donc identique en RTL. */}
                <div
                  className="pointer-events-none absolute inset-x-0 bottom-0 h-[90px] bg-[linear-gradient(180deg,rgba(8,8,10,0)_0%,rgba(8,8,10,0.7)_100%)]"
                  aria-hidden="true"
                />
                {/* Légende — coin bas-DÉPART (bas-droite en arabe),
                    marge 12 px. Aucune autre écriture sur la photo. */}
                <div className="absolute inset-x-0 bottom-0 z-10 p-3">
                  <p className="text-[15px] font-bold leading-tight text-white">
                    {t.home.vehiclesPhotoTitle}
                  </p>
                  <p className="mt-0.5 text-[14px] leading-tight text-white/90">
                    {t.home.vehiclesPhotoSub}
                  </p>
                </div>
              </div>

              {/* CARTE D'OFFRE — fond noir, même cadre que la photo :
                  elle forme un seul bloc avec elle. */}
              <div className="bg-ink p-5 sm:p-7">
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.22em] text-red-lift">
                  {t.home.offerKicker}
                </p>
                <h3 className="mt-2 max-w-[26ch] font-display text-[clamp(1.25rem,5.2vw,1.5rem)] font-extrabold leading-tight tracking-[-0.02em] text-white">
                  {t.home.offerTitle}
                </h3>
                <p className="mt-1.5 text-[13px] font-medium leading-relaxed text-on-night-soft">
                  {t.home.offerTerms}
                </p>

                {/* Prix d'appel + CTA — côte à côte dès 360 px ; en
                    dessous, le bouton passe SOUS le prix, en pleine
                    largeur (le point de rupture DEMANDÉ). Hauteur du
                    bouton ≥ 44 px à toute largeur. */}
                <div className="mt-4 flex flex-col gap-3 min-[360px]:flex-row min-[360px]:items-end min-[360px]:justify-between min-[360px]:gap-6">
                  <p className="shrink-0">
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
                  <Link
                    href="/vehicules"
                    className="btn-satin group inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-red-photo/50 px-5 py-2.5 text-[13px] font-semibold text-white transition-all duration-300 ease-out hover:-translate-y-px min-[360px]:w-auto"
                  >
                    {t.home.allFleet}
                    <ArrowRight
                      className="rtl-flip h-4 w-4 shrink-0 transition-transform duration-300 ease-out group-hover:translate-x-0.5"
                      strokeWidth={2.2}
                      aria-hidden="true"
                    />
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

      {isRecentCar && (
        <span
          className="absolute -bottom-1 -right-1 inline-flex h-4 w-4 items-center justify-center rounded-full bg-red-deep text-white ring-2 ring-surface"
          aria-hidden="true"
        >
          <Check className="h-2.5 w-2.5" strokeWidth={3} />
        </span>
      )}

      {isWithoutCreditCard && (
        <>
          <span
            className="absolute left-1/2 top-1/2 h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border border-red-deep/70"
            aria-hidden="true"
          />
          <span
            className="absolute left-1/2 top-1/2 h-[1.5px] w-7 -translate-x-1/2 -translate-y-1/2 -rotate-45 rounded-full bg-red-deep/80"
            aria-hidden="true"
          />
        </>
      )}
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
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 xl:px-10 2xl:max-w-[90rem] 2xl:px-12">
        <Reveal variant="lead">
          <Eyebrow>{t.advantages.eyebrow}</Eyebrow>
          <h2 className="arc-section-title mt-2.5 max-w-2xl text-foreground">
            {t.advantages.title}
          </h2>
          {t.advantages.desc ? <p className="arc-lede mt-2">{t.advantages.desc}</p> : null}
        </Reveal>

        <div className="adv-grid section-gap grid grid-cols-1 gap-3 sm:grid-cols-2 lg:gap-4">
          {t.advantages.items.map((a, idx) => {
            const Icon = advantages[idx]?.icon;
            return (
              <Reveal key={idx} variant="card" delay={stagger(idx)} className="min-w-0">
                <article className="adv-card group relative flex h-full min-h-[8.75rem] gap-3.5 overflow-hidden rounded-2xl border border-border bg-surface p-4 shadow-[var(--shadow-card)] transition-all duration-500 ease-out hover:-translate-y-0.5 hover:border-gold/40 hover:shadow-[var(--shadow-card-hover)] sm:gap-4 sm:p-5">
                  <div className="shrink-0 pt-0.5">
                    <AdvantagePictogram Icon={Icon} index={idx} />
                  </div>

                  <div className="min-w-0">
                    <h3 className="arc-block-title text-[1.03rem] text-foreground transition-colors duration-300 group-hover:text-red-deep sm:text-[1.07rem]">
                      {a.title}
                    </h3>
                    <p className="mt-1.5 text-[13.5px] leading-[1.6] text-foreground-soft sm:text-[14px]">{a.desc}</p>
                  </div>

                  <span
                    className="rule-gold absolute inset-x-4 bottom-0 h-px opacity-0 transition-opacity duration-500 group-hover:opacity-100"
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
  /** Numéro d'étape, en travers de la carte de groupe. */
  step: string;
  icon: LucideIcon;
  choices: AdvisorChoice[];
}

/* Les trois questions, avec leurs symboles automobiles : aucune icône
   décorative — chaque pictogramme dit ce que l'option engage (une ville, une
   côte, une route de montagne, un équipage, un déplacement professionnel). */
const ADVISOR_GROUPS: AdvisorGroup[] = [
  {
    id: "voyage",
    step: "01",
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
    step: "02",
    icon: Users,
    choices: [
      { value: "1–2", icon: User },
      { value: "3–4", icon: Users },
      { value: "5+", icon: UsersRound },
    ],
  },
  {
    id: "priorite",
    step: "03",
    icon: Gem,
    choices: [
      { value: "Économique", icon: Wallet },
      { value: "Confort", icon: Armchair },
      { value: "Premium", icon: Crown },
      { value: "Espace", icon: Luggage },
    ],
  },
];

export function TravelAdvisorSection({ vehicles }: { vehicles: PublicVehicle[] }) {
  const { t } = useI18n();
  const [trip, setTrip] = useState<string>(ADVISOR_DEFAULTS.trip);
  const [people, setPeople] = useState<string>(ADVISOR_DEFAULTS.people);
  const [priority, setPriority] = useState<string>(ADVISOR_DEFAULTS.priority);
  /* La sélection n'est PROPOSÉE qu'à la demande : tant que le visiteur n'a
     pas cliqué, la section reste un configurateur, pas un catalogue. */
  const [revealed, setRevealed] = useState(false);

  /* LES QUATRE FLÈCHES — chaque carte ouvre un outil EXISTANT de cette
     même page, sans rechargement ni nouvelle route :
     · « J’arrive à Rabat » / « Je découvre Rabat » → la réservation
       existante (#reservation), lieu de prise en charge pré-rempli via
       LE MÊME événement existant que le sélecteur de prise en charge
       (lib/pickup-intent) : index 1 = « Aéroport de Rabat-Salé »,
       index 3 = « Centre-ville de Rabat » dans booking.pickupLocations
       (même ordre en fr et en ar). Le formulaire repasse à l’étape 1,
       la sélection est visible, le visiteur poursuit le parcours.
     · « Je pars en escapade » → la même réservation, SANS lieu
       pré-rempli : le formulaire n’a pas de champ destination
       (Salé / Bouznika / Kénitra / Asilah n’existent pas dans
       pickupLocations) — on se contente du défilement + du flash.
     · « Je fais un road-trip » → le configurateur « Trouvez votre
       voiture idéale », déjà plus bas dans cette même section.
     Un bref flash or confirme l’ouverture de la carte de réservation
     (classe .is-flash → animation booking-flash dans globals.css). */
  const flashTimer = useRef<number | null>(null);
  useEffect(
    () => () => {
      if (flashTimer.current !== null) window.clearTimeout(flashTimer.current);
    },
    [],
  );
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
    { icon: Plane, image: "/travel-card-arrival.jpg", action: () => goReservation(1) },
    { icon: Landmark, image: "/travel-card-discover.jpg", action: () => goReservation(3) },
    { icon: Waves, image: "/travel-escapade-bouznika.jpg", action: () => goReservation() },
    { icon: Mountain, image: "/travel-card-roadtrip.jpg", action: () => scrollToId("voiture-ideale") },
  ] as const;
  /* LE CLASSEMENT — REPRIS TEL QUEL : mêmes critères, mêmes poids, même
     ordre, même repli quand aucun véhicule n'est disponible. Seul le MOMENT
     du calcul change : il est fait à la demande (premier clic), puis il SUIT
     les choix — « vos critères » et « véhicules disponibles » ne peuvent donc
     pas diverger à l'écran. Aucune autre source, aucun autre filtre. */
  const ranked = useMemo<PublicVehicle[] | null>(() => {
    if (!revealed) return null;
    const available = vehicles.filter((v) => v.status === "available");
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
    /* Repli inchangé : sans aucun véhicule disponible, la tête est le
       premier véhicule reçu — exactement le comportement précédent. */
    return scored.length > 0 ? scored.map((entry) => entry.v) : vehicles.slice(0, 1);
  }, [revealed, vehicles, trip, people, priority]);

  const choose = () => {
    setRevealed(true);
    /* Le résultat peut naître sous la ligne de flottaison : on l'amène
       alors doucement en vue — une fois, et seulement s'il est vraiment
       hors de l'écran. Le clic garde donc toujours un effet visible. */
    window.requestAnimationFrame(() => {
      const el = document.getElementById("arc-advisor-results");
      if (!el) return;
      if (el.getBoundingClientRect().top > window.innerHeight * 0.72) {
        scrollToId("arc-advisor-results");
      }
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
    voyage: setTrip,
    personnes: setPeople,
    priorite: setPriority,
  };

  const featured = ranked?.[0] ?? null;
  /* Les suivants du MÊME classement (tous disponibles également) :
     trois au plus — au-delà, la sélection n’est plus une sélection. */
  const alternatives = ranked?.slice(1, 4) ?? [];
  const availableCount = vehicles.filter((v) => v.status === "available").length;

  /* Où en est le visiteur dans le parcours : la découverte (1), l’affinage
     dès qu’un choix s’écarte des valeurs de départ (2), le choix (3). */
  const refined =
    trip !== ADVISOR_DEFAULTS.trip ||
    people !== ADVISOR_DEFAULTS.people ||
    priority !== ADVISOR_DEFAULTS.priority;
  const stage = featured ? 3 : refined ? 2 : 1;

  return (
    <section className="arc-advisor">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 xl:px-10 2xl:max-w-[90rem] 2xl:px-12">

        {/* ── LE CHAPITRE ────────────────────────────────────────────────
            Le titre ouvre le récit ; il reste volontairement plus bas que
            le titre du configurateur, qui est le vrai sujet de la section. */}
        <Reveal variant="lead" className="min-w-0">
          <div className="arc-advisor__head">
            <div className="arc-advisor__intro-block">
              <Eyebrow>{t.travelAdvisor.eyebrow}</Eyebrow>
              <h2 className="arc-advisor__title">
                {t.travelAdvisor.titleMain}
                <span className="arc-advisor__title-accent"> {t.travelAdvisor.titleAccent}</span>
              </h2>
            </div>
            <div className="arc-advisor__aside">
              <p className="arc-lede">
                {t.travelAdvisor.desc}
              </p>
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
            </div>
          </div>
        </Reveal>

        {/* ── DÉCOUVRIR ──────────────────────────────────────────────────
            Quatre intentions de voyage. Ce sont les SEULES photographies de
            la section : le reste est en ivoire. Sur téléphone, les quatre
            tiennent en deux rangées — aucune bande à faire défiler pour
            voir ce qui existe. */}
        <div className="arc-intents">
          {intentDefs.map((def, index) => {
            const item = t.travelAdvisor.intents[index] ?? {
              title: "",
              desc: "",
              aria: "",
            };
            const Icon = def.icon;
            return (
              <Reveal key={index} variant="card" delay={stagger(index)} className="arc-intents__cell">
                <article className="arc-intent">
                  <span className="arc-intent__photo" style={{ backgroundImage: `url(${def.image})` }} aria-hidden="true" />
                  <span className="arc-intent__shade" aria-hidden="true" />
                  <span className="arc-intent__top">
                    <span className="arc-intent__icon">
                      <Icon size={15} strokeWidth={1.7} aria-hidden="true" />
                    </span>
                  </span>
                  <div className="arc-intent__copy">
                    <h3>{item.title}</h3>
                    <p>{item.desc}</p>
                  </div>
                  <button type="button" className="arc-intent__go" aria-label={item.aria} onClick={def.action}>
                    <ArrowRight className="rtl-flip" size={15} strokeWidth={2} aria-hidden="true" />
                  </button>
                </article>
              </Reveal>
            );
          })}
        </div>

        {/* ── AFFINER ────────────────────────────────────────────────────
            Le configurateur : trois groupes de choix — jamais trois rangées
            de boutons. Chaque groupe est une carte ; chaque choix est une
            pastille qui ne s'éclaire au rouge de la marque QUE lorsqu'elle
            est retenue. */}
        <div id="voiture-ideale" className="arc-config scroll-mt-[calc(var(--header-h)+1rem)]">
          <div className="arc-config__intro">
            <Eyebrow>{t.travelAdvisor.configEyebrow}</Eyebrow>
            <h3 className="arc-config__title">{t.travelAdvisor.configTitle}</h3>
            <p className="arc-config__lede">
              {t.travelAdvisor.configDesc}
            </p>
          </div>

          <div className="arc-config__groups">
            {ADVISOR_GROUPS.map((group) => {
              const GroupIcon = group.icon;
              const groupData = t.travelAdvisor.groups[group.id];
              const value = selections[group.id];
              return (
                <div
                  className="arc-group"
                  key={group.id}
                  role="group"
                  aria-labelledby={`arc-group-${group.id}`}
                >
                  <div className="arc-group__head">
                    <span className="arc-group__icon" aria-hidden="true">
                      <GroupIcon size={14} strokeWidth={1.8} />
                    </span>
                    <span className="arc-group__label" id={`arc-group-${group.id}`}>{groupData.label}</span>
                    <span className="arc-group__step tnum" aria-hidden="true">{group.step}</span>
                  </div>
                  <div className={cn("arc-options", `arc-options--${group.id}`)}>
                    {group.choices.map((choice) => {
                      const ChoiceIcon = choice.icon;
                      const selected = choice.value === value;
                      const choiceLabel = groupData.options[choice.value] ?? choice.value;
                      return (
                        <button
                          key={choice.value}
                          type="button"
                          className={cn("arc-option", selected && "is-selected")}
                          aria-pressed={selected}
                          onClick={() => setSelection[group.id](choice.value)}
                        >
                          <ChoiceIcon className="arc-option__icon" size={15} strokeWidth={1.7} aria-hidden="true" />
                          <span className="arc-option__label">{choiceLabel}</span>
                          <Check className="arc-option__check" size={13} strokeWidth={2.8} aria-hidden="true" />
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
                  <li className="arc-criteria__item" key={group.id}>
                    <span className="arc-criteria__key">{groupData.short}</span>
                    <span className="arc-criteria__value">{displayVal}</span>
                  </li>
                );
              })}
            </ul>
            <button
              type="button"
              className="arc-config__cta btn-satin"
              onClick={choose}
              aria-controls="arc-advisor-results"
            >
              {t.travelAdvisor.cta}
              <ArrowRight className="rtl-flip" size={16} strokeWidth={2.2} aria-hidden="true" />
            </button>
          </div>

          {/* ── CHOISIR ──────────────────────────────────────────────────
              La séparation entre « VOS CRITÈRES » (au-dessus) et
              « VÉHICULES DISPONIBLES » : un libellé tenu entre deux filets
              champagne, puis le classement réel. Le bloc vit en permanence
              dans le DOM (région annoncée) et reste vide avant le clic. */}
          <div
            id="arc-advisor-results"
            className="arc-results scroll-mt-[calc(var(--header-h)+1rem)]"
            aria-live="polite"
          >
            {featured && (
              <Reveal variant="card" className="min-w-0">
                <div className="arc-results__bar">
                  <span className="arc-results__rule" aria-hidden="true" />
                  <span className="arc-results__label">{t.travelAdvisor.resultsLabel}</span>
                  <span className="arc-results__rule" aria-hidden="true" />
                </div>

                <p className="arc-results__count">
                  {(1 + alternatives.length > 1
                    ? t.travelAdvisor.resultsSummaryMany
                    : t.travelAdvisor.resultsSummaryOne
                  )
                    .replace("{shown}", String(1 + alternatives.length))
                    .replace("{available}", String(availableCount))}
                </p>

                <div className="arc-results__grid">
                  <div className="arc-featured">
                    <p className="arc-featured__flag">
                      <Sparkles size={13} strokeWidth={1.8} aria-hidden="true" />
                      {t.travelAdvisor.recommendationFlag}
                    </p>
                    {/* LA CARTE VÉHICULE PARTAGÉE : photographie, emblème de
                        marque piloté par `vehicle.brand`, caractéristiques,
                        tarif, statut de disponibilité et action. */}
                    <VehicleCard vehicle={featured} priority className="h-full" />
                    <p className="arc-featured__why">
                      <CheckCircle2 size={14} strokeWidth={2} aria-hidden="true" />
                      <span>{t.travelAdvisor.selectedFor}</span>
                      <b>
                        {t.travelAdvisor.groups.voyage.options[trip] ?? trip} · {people}{" "}
                        {t.travelAdvisor.peopleUnit} ·{" "}
                        {t.travelAdvisor.groups.priorite.options[priority] ?? priority}
                      </b>
                    </p>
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
                                    {vehicle.category.name} · {transText} · {fuelText} · {seatsText}
                                  </span>
                                  <span className="arc-alt__price">
                                    <b className="tnum">{formatMAD(vehicle.category.basePriceDay)}</b>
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
    <section className="section-y section-y--tight bg-background text-foreground">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 xl:px-10 2xl:max-w-[90rem] 2xl:px-12">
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
// ESPACE PRO — « Solutions Mobilité Pro à Rabat » (ancre #pro).
// La SEULE lame d'encre du parcours commercial : après les sections
// grand public (blanc unique), l'anthracite marque la rupture B2B
// (`band-pro` — même grammaire que `band-dark`, base charcoal →
// graphite + halos bordeaux). Polices, icônes et cartes restent
// celles du site : `arc-section-title`, `arc-block-title`, médaille
// d'icône (`icon-medal--night`, la matière inversée de `icon-medal`).
// La preuve sociale (chiffres clés) siège sous le titre ; la
// facturation centralisée ouvre les bénéfices (l'argument décisif
// pour les décideurs et les comptables) ; le CTA « Demander un
// Devis Pro » est un anti-satin (`btn-pro` : anthracite, liseré et
// icône bordeaux levé) et le mini-formulaire inline (envoi par
// email, sans stockage en base) remplace l'ancien lien WhatsApp.
// ============================================================
const PRO_BENEFIT_ICONS = [FileText, Zap, Handshake] as const;

export function ProSection({
  vehicles = [],
  agency,
}: {
  vehicles?: PublicVehicle[];
  agency?: Agency | null;
}) {
  const { t } = useI18n();
  // Flotte réelle (même source que TrustRow : aucune donnée inventée).
  const fleetCount = vehicles.length;
  const phone = agency?.phone?.trim() || process.env.NEXT_PUBLIC_CONTACT_PHONE || "+212 661 412759";
  const whatsappMessage = encodeURIComponent(t.pro.form.whatsappMsg);

  const stats = [
    // ⚠️ PLACEHOLDER — chiffre réel à renseigner dans `pro.stats`
    // du dictionnaire (src/lib/messages.ts).
    { value: t.pro.stats.companiesValue, label: t.pro.stats.companiesLabel },
    { value: fleetCount > 0 ? String(fleetCount) : "—", label: t.pro.stats.fleetLabel },
    { value: t.pro.stats.responseValue, label: t.pro.stats.responseLabel },
  ];

  return (
    <section
      id="pro"
      aria-labelledby="pro-title"
      className="band-pro section-y relative isolate scroll-mt-[calc(var(--header-h)+1rem)] overflow-hidden text-on-night"
    >
      {/* Entrée de lame : le filet champagne qui encadre les surfaces
          d'encre du site (voir la conclusion de page). */}
      <div className="rule-gold rule-gold--night absolute inset-x-0 top-0 h-px w-full" aria-hidden="true" />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 xl:px-10 2xl:max-w-[90rem] 2xl:px-12">
        <Reveal variant="lead" className="min-w-0">
          <Eyebrow tone="dark">{t.pro.eyebrow}</Eyebrow>
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-end sm:justify-between sm:gap-8">
            <h2 id="pro-title" className="arc-section-title max-w-2xl text-ivory">
              {t.pro.titlePre} <span className="text-red-photo">{t.pro.titleAccent}</span>{" "}
              {t.pro.titlePost}
            </h2>
            {/* `arc-lede` écrit en gris clair par défaut : la lame d'encre
                impose son équivalent de nuit (`text-on-night-soft`), comme
                la conclusion de page. */}
            <p className="arc-lede text-on-night-soft sm:mb-1 sm:max-w-sm sm:text-end">
              {t.pro.lede}
            </p>
          </div>

          {/* ————— PREUVE SOCIALE B2B ————— la ligne de chiffres clés,
              entre filets clairs. Le nombre de véhicules est calculé en
              direct depuis la flotte réelle. */}
          <dl className="mt-6 grid grid-cols-1 gap-x-8 gap-y-4 border-y border-hairline py-4 sm:grid-cols-3">
            {stats.map((stat, i) => (
              <div
                key={stat.label}
                className={cn(
                  "flex flex-col gap-1",
                  i > 0 && "sm:border-s sm:border-hairline sm:ps-8",
                )}
              >
                {/* `dt` précède `dd` dans le source (spec) ; l'ordre VISUEL
                    est porté par order-1 / order-2 : la valeur au-dessus. */}
                <dt className="order-2 text-[11.5px] font-medium leading-4 text-on-night-faint">
                  {stat.label}
                </dt>
                <dd className="tnum order-1 font-display text-[26px] font-bold leading-none tracking-[-0.02em] text-ivory sm:text-[30px]">
                  {stat.value}
                </dd>
              </div>
            ))}
          </dl>
        </Reveal>

        {/* ————— BÉNÉFICES + FORMULAIRE ————— deux colonnes sur desktop :
            les arguments à gauche (la facturation centralisée EN TÊTE),
            le devis à droite. Sur mobile : arguments, puis formulaire. */}
        <div className="section-gap grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-10">
          <div className="flex min-w-0 flex-col gap-3">
            {t.pro.benefits.map((benefit, i) => {
              const Icon = PRO_BENEFIT_ICONS[i] ?? FileText;
              return (
                <Reveal key={benefit.title} variant="card" delay={stagger(i)} className="min-w-0">
                  <article
                    className={cn(
                      "group relative flex h-full items-start gap-3.5 overflow-hidden rounded-2xl border bg-white/[0.03] p-4 transition-all duration-500 ease-out hover:-translate-y-0.5 hover:border-hairline-gold sm:p-5",
                      // L'argument comptable ouvre le bal : filet champagne
                      // au repos pour le distinguer des deux suivants.
                      i === 0 ? "border-hairline-gold" : "border-hairline",
                    )}
                  >
                    <span
                      className="icon-medal--night h-11 w-11 shrink-0 transition-transform duration-500 ease-out group-hover:-translate-y-0.5"
                      aria-hidden="true"
                    >
                      <Icon className="h-[18px] w-[18px]" strokeWidth={2} />
                    </span>
                    <div className="min-w-0">
                      <h3 className="arc-block-title text-ivory transition-colors duration-300 group-hover:text-gold-lift">
                        {benefit.title}
                      </h3>
                      <p className="mt-1.5 text-[13.5px] leading-[1.6] text-on-night-soft">
                        {benefit.desc}
                      </p>
                    </div>
                    <span
                      className="rule-gold absolute inset-x-4 bottom-0 h-px opacity-0 transition-opacity duration-500 group-hover:opacity-100"
                      aria-hidden="true"
                    />
                  </article>
                </Reveal>
              );
            })}

            {/* Réassurance + issue de secours WhatsApp : le B2B marocain
                se traite aussi par messagerie. */}
            <Reveal variant="line" delay={stagger(3)} className="mt-auto min-w-0 pt-2">
              <ul className="space-y-2">
                {t.pro.reassurance.map((item) => (
                  <li
                    key={item}
                    className="flex items-center gap-2.5 text-[13px] font-medium text-on-night-soft"
                  >
                    <Check
                      className="h-3.5 w-3.5 shrink-0 text-gold-lift"
                      strokeWidth={2.6}
                      aria-hidden="true"
                    />
                    {item}
                  </li>
                ))}
              </ul>
              <a
                href={`https://wa.me/${phone.replace(/[^0-9]/g, "")}?text=${whatsappMessage}`}
                target="_blank"
                rel="noreferrer"
                className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/[0.09] bg-white/[0.04] px-4 text-[13px] font-semibold text-ivory/85 transition-colors duration-300 hover:border-white/20 hover:text-ivory"
              >
                <WhatsAppGlyph className="h-3.5 w-3.5 shrink-0" />
                {t.pro.form.orWhatsapp}
              </a>
            </Reveal>
          </div>

          {/* ————— MINI-FORMULAIRE DE DEVIS ————— envoi par email via
              /api/public/quote-pro (aucun stockage en base). */}
          <Reveal variant="card" delay={stagger(4)} className="min-w-0">
            <div className="h-full rounded-2xl border border-hairline-strong bg-charcoal/60 p-4 sm:p-6">
              <h3 className="arc-block-title text-[17px] text-ivory">{t.pro.formTitle}</h3>
              <p className="mt-1.5 text-[13px] leading-6 text-on-night-soft">{t.pro.formDesc}</p>
              <div className="mt-5">
                <ProQuoteForm />
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

// ============================================================
// PROCESS — trois temps. Mobile : une ligne de fuite verticale
// avec filet et marqueurs. Desktop : trois colonnes.
// ============================================================
export function ProcessSection() {
  const { t } = useI18n();
  return (
    <section className="section-y bg-background">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 xl:px-10 2xl:max-w-[90rem] 2xl:px-12">
        <Reveal variant="lead">
          <Eyebrow>{t.process.eyebrow}</Eyebrow>
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-end sm:justify-between sm:gap-8">
            <h2 className="arc-section-title max-w-2xl text-foreground">{t.process.title}</h2>
            <p className="arc-lede sm:max-w-sm sm:text-end">{t.process.desc}</p>
          </div>
        </Reveal>

        <ol className="process-steps section-gap sm:grid sm:grid-cols-3 sm:gap-x-8 lg:gap-8">
          {t.process.steps.map((p, i) => (
            <li
              key={i}
              className="process-step group relative border-s border-border pb-5 ps-6 last:pb-0 sm:border-s-0 sm:pb-0 sm:ps-0"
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
  const { t, locale } = useI18n();
  const isAr = locale === "ar";
  return (
    <section className="section-y bg-background">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 xl:px-10 2xl:max-w-[90rem] 2xl:px-12">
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
              <span className="tnum">{isAr ? "4.8/5 · 250+ تقييم" : "4,8/5 · 250+ avis"}</span>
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
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 xl:px-10 2xl:max-w-[90rem] 2xl:px-12">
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

          <FaqAccordion items={t.faq.items} />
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
        <div className="mx-auto max-w-7xl px-4 pt-5 pb-7 sm:px-6 sm:pt-6 sm:pb-8 lg:px-8 lg:pt-7 lg:pb-9 xl:px-10 2xl:max-w-[90rem] 2xl:px-12">
          <Reveal variant="lead">
            <Eyebrow tone="dark">{t.contact.eyebrow}</Eyebrow>
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-end sm:justify-between sm:gap-8">
              <h2 className="arc-section-title max-w-2xl text-ivory">
                {t.contact.title}
              </h2>
              <p className="max-w-md text-[13.5px] leading-6 text-on-night-soft sm:mb-1 sm:text-end">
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
