"use client";

import type { CSSProperties } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import heroRabatSunset from "@public/hero-rabat-sunset.jpg";
import heroArcWide from "@public/hero-arc-wide.jpg";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarCheck,
  Car,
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
import { VehicleCard } from "@/components/site/vehicle-card";
import type { Agency, PublicVehicle } from "@/lib/types";
import { WhatsAppGlyph } from "@/components/site/whatsapp-glyph";
import { useLiveVehicles } from "@/components/site/use-live-vehicles";
import { useAutoAdvanceRail } from "@/components/site/use-auto-advance-rail";
import { Reveal } from "@/components/site/reveal";
import { isVehicleBookable } from "@/lib/vehicle-status";
import { formatMAD } from "@/lib/format";
import { vehicleSlug } from "@/lib/utils";

/**
 * TITRE DU HERO — la petite voiture de la marque roule sur le mot « voyage ».
 *
 * Icône posée sur le HAUT des deux dernières lettres (« ge »), sans jeu :
 *   · 16 px (h-4 w-4), rouge du logo #E63946, inclinée à -8° (elle « roule »
 *     le long de l'arête des lettres) ;
 *   · `bottom: 0.553em`, calculé pour que l'encre des roues tombe exactement sur
 *     le haut des lettres rondes de Manrope 800 (hauteur d'x 0,540 em,
 *     dépassement 0,555 em), quelle que soit la taille du titre :
 *       0,097em → ligne de base au-dessus du bas de la boîte de ligne
 *                 (leading 0,96 : (0,96 + 0,300 − 1,066)/2) ;
 *       0,456em → roues au-dessus de la ligne de base, marge basse interne de
 *                 l'icône lucide comprise (roues à 19/24 du cadre de 16 px,
 *                 plus le demi-trait) et inclinaison −8° comprise.
 *     Vérifié de 33,6 px (mobile) à 54,4 px (desktop) : écart ≤ 0,25 px.
 *   · position absolue + `left-1/2` : elle n'élargit ni ne décale aucune lettre,
 *     et elle reste AU-DESSUS de la première ligne — jamais sur « commence ici. ».
 *
 * Les deux `inline-block` gardent le mot atomique : aucun retour à la ligne ne
 * peut apparaître entre « voya » et « ge ». Les traductions qui ne contiennent
 * pas le mot (arabe) sont rendues telles quelles, sans icône.
 */
function HeroTitle({ text }: { text: string }) {
  const found = text.match(/voyage/i);
  if (!found || found.index === undefined) return <>{text}</>;
  const start = found.index;
  const end = start + found[0].length;
  return (
    <>
      {text.slice(0, start)}
      <span className="relative inline-block">
        {text.slice(start, end - 2)}
        <span className="relative inline-block">
          {text.slice(end - 2, end)}
          <Car
            aria-hidden="true"
            strokeWidth={2.2}
            className="pointer-events-none absolute bottom-[0.553em] left-1/2 h-4 w-4 -translate-x-1/2 rotate-[-8deg] text-[#E63946]"
          />
        </span>
      </span>
      {text.slice(end)}
    </>
  );
}

/**
 * SIGNATURE DU HERO — « LUXE, TRANSPARENCE, SÉRÉNITÉ. »
 *
 * L'or (#D4AF37, token `gold`) porte uniquement les deux mots extérieurs ; le
 * mot central, les virgules et le point final restent blancs. Le tout est rendu
 * dans UN SEUL <span> : le texte demeure un unique item flex, donc les tirets
 * rouges, la casse, l'interlettre et le retour à la ligne mobile sont inchangés.
 * La règle (premier / dernier mot) suit la traduction — l'arabe garde la même
 * hiérarchie sans texte codé en dur.
 */
function HeroSignature({ text }: { text: string }) {
  const tokens = text.split(/(\s+)/);
  const wordIndexes = tokens
    .map((token, i) => (token.trim() ? i : -1))
    .filter((i) => i >= 0);
  const gold = new Set([wordIndexes[0], wordIndexes[wordIndexes.length - 1]]);
  return (
    <span>
      {tokens.map((token, i) => {
        if (!gold.has(i)) return token;
        // Le mot prend l'or, la ponctuation qui le suit reste blanche.
        const parts = token.match(/^(\p{L}[\p{L}\p{N}]*)(\p{P}*)$/u);
        if (!parts) return token;
        return (
          <span key={i}>
            <span className="text-gold">{parts[1]}</span>
            {parts[2]}
          </span>
        );
      })}
    </span>
  );
}

// ============================================================
// HERO — LUXURY, TRANSPARENT, REASSURING — VERSION ÉPURÉE
// Fond : golden-hour cityscape conservée, mais voile unique
// 15% → 55% pour contraste WCAG AA sur tout le ciel.
// Contenu : headline + subheadline (tagline) + CTA uniquement.
// Trust bar + témoignage déplacés sous la fold (après booking).
// Hauteur condensée pour prioriser la conversion mobile.
// Transition : fondu doux + divider courbe vers le beige.
// ============================================================
export function Hero() {
  const { t } = useI18n();
  const delay = (ms: number) => ({ "--d": `${ms}ms` } as CSSProperties);

  return (
    <section className="relative isolate flex min-h-[68svh] flex-col overflow-hidden bg-ink text-white sm:min-h-[72svh] lg:min-h-[78svh]">
      {/* ——— FOND — photo golden-hour conservée —
          Au-dessus de la ligne de flottaison : chargement prioritaire
          (eager + preload), servi en AVIF/WebP par l'optimiseur Next.js
          avec srcset responsive. Fond couleur dominante + placeholder
          flou pendant le téléchargement : aucun flash blanc. */}
      <div
        className="absolute inset-0 bg-[#a47f68]"
        aria-hidden="true"
      />
      <Image
        src={heroRabatSunset}
        alt="Peugeot 208 noire à gauche et Seat Ateca gris foncé à droite sur l'avenue du Bouregreg à Rabat au coucher du soleil — Tour Hassan illuminée, Mausolée Mohammed V toit vert, pont à haubans, pavés mouillés reflets dorés — prêtes au départ, ambiance voyage premium"
        fill
        priority
        fetchPriority="high"
        quality={72}
        sizes="100vw"
        placeholder="blur"
        className="hero-settle absolute inset-0 h-full w-full object-cover object-[50%_32%]"
      />

      {/* Voile principal : 15% → 55% noir, progressif, sur toute la hauteur
          — lisibilité du titre blanc contre le ciel, pas seulement bas */}
      <div
        className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.18)_0%,rgba(0,0,0,0.28)_28%,rgba(0,0,0,0.42)_58%,rgba(0,0,0,0.56)_100%)]"
        aria-hidden="true"
      />
      {/* Renfort très léger en haut pour ciel doré (WCAG AA) */}
      <div
        className="absolute inset-x-0 top-0 h-[48%] bg-[linear-gradient(180deg,rgba(0,0,0,0.22)_0%,rgba(0,0,0,0.10)_55%,transparent_100%)]"
        aria-hidden="true"
      />

      {/* ——— CONTENU — épuré : headline + subheadline + CTA — */}
      <div className="relative z-30 mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 pb-24 pt-[calc(var(--header-h)+2rem)] sm:px-6 sm:pb-28 sm:pt-[calc(var(--header-h)+3rem)] lg:px-8">
        {/* ——— ACCROCHE — sous le logo, alignée sur sa gouttière (jamais
            centrée avec le titre) : motif « tiret + label » repris des
            sections (RÉSERVATION EN LIGNE…). Position absolue : le titre,
            le sous-titre et le CTA restent exactement où ils sont.
            Couleur : l'or `gold` (#D4AF37) — exactement celui des mots
            « LUXE … SÉRÉNITÉ » de la signature (HeroSignature). Le tiret
            reste rouge : seule la couleur du texte change. — */}
        <p
          dir="ltr"
          className="hero-rise absolute left-4 top-[calc(env(safe-area-inset-top,0px)+var(--header-h)+14px)] flex items-center gap-2 text-left text-[11px] font-medium uppercase tracking-[0.08em] text-gold [text-shadow:0_1px_12px_rgba(0,0,0,0.55)] sm:left-6 sm:text-[12px] lg:left-8 rtl:tracking-normal"
          style={delay(60)}
        >
          <span className="h-[2px] w-4 shrink-0 bg-[#E63946]" aria-hidden="true" />
          {t.hero.immersive.kicker}
        </p>
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <h1
            className="hero-rise arc-hero-title mx-auto max-w-[14ch] font-display text-[clamp(2.1rem,9.5vw,3.1rem)] font-extrabold leading-[0.96] tracking-[-0.04em] text-white [text-shadow:0_2px_28px_rgba(0,0,0,0.65)] sm:max-w-[18ch] sm:text-[clamp(2.4rem,5.2vw,3.4rem)]"
            style={delay(120)}
          >
            <HeroTitle text={t.hero.immersive.title} />
          </h1>
          <p
            className="hero-rise arc-hero-tracked mt-4 flex items-center justify-center gap-3 text-[11px] font-semibold uppercase tracking-[0.26em] text-white/90 [text-shadow:0_1px_12px_rgba(0,0,0,0.55)] sm:mt-5 sm:text-[12px] sm:tracking-[0.28em]"
            style={delay(220)}
          >
            <span className="h-px w-7 shrink-0 bg-red-true/90 sm:w-9" aria-hidden="true" />
            <HeroSignature text={t.hero.immersive.sub} />
            <span className="h-px w-7 shrink-0 bg-red-true/90 sm:w-9" aria-hidden="true" />
          </p>

          {/* CTA unique — conversion prioritaire */}
          <Reveal delay={100} className="mt-8 flex justify-center sm:mt-10">
            <Link href="#reservation" className="group">
              <span className="inline-flex h-[48px] items-center justify-center gap-2 rounded-full bg-white px-7 text-[14px] font-bold tracking-[-0.01em] text-ink shadow-[0_10px_28px_rgba(0,0,0,0.32)] transition-all duration-200 hover:bg-ivory hover:shadow-[0_14px_36px_rgba(0,0,0,0.36)] active:scale-[0.98] sm:h-[52px] sm:px-8 sm:text-[15px]">
                {t.hero.ctaPrimary.toUpperCase()}
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" strokeWidth={2.2} />
              </span>
            </Link>
          </Reveal>
        </div>
      </div>

      {/* ——— TRANSITION DOUCE VERS BOOKING — fondu + courbe — */}
      {/* Fondu progressif vers le beige #F3F2EF — zone étendue
          (~160px mobile / ~208px desktop) avec paliers intermédiaires
          pour que la photo se dissolve dans le fond au lieu d'être
          coupée net par la courbe. */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-40 bg-[linear-gradient(0deg,#F3F2EF_0%,rgba(243,242,239,0.94)_18%,rgba(243,242,239,0.72)_40%,rgba(243,242,239,0.38)_65%,rgba(243,242,239,0)_100%)] sm:h-52"
        aria-hidden="true"
      />
      {/* Divider courbe subtile */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-10 w-full overflow-hidden sm:h-14" aria-hidden="true">
        <svg
          viewBox="0 0 1440 56"
          preserveAspectRatio="none"
          className="h-full w-full"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M0,24 C180,40 360,52 720,52 C1080,52 1260,40 1440,24 L1440,56 L0,56 Z"
            fill="#F3F2EF"
          />
        </svg>
      </div>
    </section>
  );
}

// ============================================================
// RÉSERVATION RAPIDE — immédiatement après le hero condensé :
// priorité conversion. La console reste le composant existant
// (logique, API, disponibilité réelle) ; seul l'habillage évolue.
// ============================================================
export function QuickBooking() {
  const { t } = useI18n();
  return (
    <section className="bg-[#F3F2EF] py-10 sm:py-12 lg:py-14">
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
          </div>
        </Reveal>

        <Reveal delay={80}>
          {/* `id` posé sur la console : le bouton WhatsApp sait quand s'effacer */}
          {/* Carte premium : ombre améliorée pour profondeur élégante */}
          <div
            id="reservation"
            className="mt-6 scroll-mt-[calc(var(--header-h)+1rem)] overflow-hidden rounded-[1.5rem] border border-border/80 bg-surface shadow-[0_24px_64px_-20px_rgba(0,0,0,0.18),0_12px_24px_-12px_rgba(0,0,0,0.10),0_0_0_1px_rgba(0,0,0,0.04)] sm:mt-7"
          >
            <div className="flex items-center justify-between gap-3 border-b border-border/80 bg-ink px-6 py-3.5">
              <p className="arc-eyebrow font-display text-[10.5px] font-bold uppercase tracking-[0.18em] text-red-lift">
                {t.booking.subt}
              </p>
              <p className="flex shrink-0 items-center gap-2 text-[10.5px] font-medium text-on-night-soft">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-ok shadow-[0_0_8px_rgba(31,116,73,0.5)]" aria-hidden="true" />
                {t.hero.live}
              </p>
            </div>
            <FleetSearchForm />
          </div>
        </Reveal>

        {/* Garanties au point de conversion : checkmarks verts premium */}
        <Reveal delay={140}>
          <ul className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
            {t.home.guaranteeItems.map((g) => (
              <li
                key={g}
                className="flex items-center gap-2.5 text-[13px] font-medium text-foreground-soft"
              >
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-50 ring-1 ring-emerald-200">
                  <Check className="h-3 w-3 shrink-0 text-emerald-600" strokeWidth={3} aria-hidden="true" />
                </span>
                {g}
              </li>
            ))}
          </ul>
          {/* Disclaimer légal discret */}
          <p className="mt-4 text-[11px] leading-5 text-foreground-faint">
            Tarifs HT affichés · TVA 20% incluse · Aucun frais caché · Paiement sécurisé
          </p>
        </Reveal>
      </div>
    </section>
  );
}

// ============================================================
// TÉMOIGNAGE HERO — déplacé sous la fold, après booking.
// Avatar rond + étoiles pour authenticité (Yassir B.).
// ============================================================
export function HeroTestimonial() {
  const { t } = useI18n();
  return (
    <section className="relative bg-warm-white pb-10 pt-1 sm:pb-12 lg:pb-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="mx-auto flex max-w-[580px] items-start gap-4 rounded-[1.15rem] border border-border bg-surface px-5 py-4 shadow-soft sm:items-center sm:px-6 sm:py-5">
            {/* Avatar rond avec initiales */}
            <div className="flex shrink-0 items-center gap-3 sm:gap-3.5">
              <span
                className="flex h-11 w-11 items-center justify-center rounded-full bg-ink font-display text-[12px] font-bold tracking-[0.02em] text-ivory ring-1 ring-black/10"
                aria-hidden="true"
              >
                YB
              </span>
              <div className="sm:hidden">
                <div className="flex items-center gap-0.5" aria-hidden="true">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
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
                    <Star key={i} className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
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
                Vérifié · 4.8/5 · 250+ avis
              </p>
            </div>
          </div>
        </Reveal>
      </div>
      {/* Pont de fondu vers la bande de chiffres (encre) : le fond clair
          se dissout sur 40 px au lieu d'une arête franche — le défilement
          reste continu, sans ligne, ni bordure, ni ombre. */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-[linear-gradient(to_bottom,#faf9f6,#08080a)]"
        aria-hidden="true"
      />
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
    <section className="bg-ink">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <dl className="grid grid-cols-3 gap-px bg-white/[0.08]">
          {stats.map((s) => (
            <div key={s.label} className="bg-ink px-3 py-5 sm:px-6 lg:py-6">
              <dd className="font-display text-[1.45rem] font-extrabold leading-none tracking-[-0.03em] text-ivory tnum sm:text-[1.5rem] lg:text-[1.7rem]">
                {s.value}
              </dd>
              <dt className="mt-1.5 text-[9px] font-medium uppercase tracking-[0.12em] text-on-night-faint sm:text-[10px]">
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
  // la barre sous les cartes, et détection de fin de rail pour estomper
  // le voile du bord droit. Le scrollLeft peut être négatif en RTL :
  // on travaille en valeur absolue.
  const railRef = useRef<HTMLDivElement | null>(null);
  const [railProgress, setRailProgress] = useState(0);
  const [railAtEnd, setRailAtEnd] = useState(false);

  useEffect(() => {
    const el = railRef.current;
    if (!el) return;
    const update = () => {
      const max = el.scrollWidth - el.clientWidth;
      if (max <= 1) {
        setRailProgress(1);
        setRailAtEnd(true);
        return;
      }
      const p = Math.min(1, Math.max(0, Math.abs(el.scrollLeft) / max));
      setRailProgress(p);
      setRailAtEnd(p > 0.96);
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

  // Auto-défilement du rail : une carte toutes les 3 s, boucle sur la
  // première après la dernière, et priorité absolue au geste (appui, swipe,
  // molette, clavier suspendent l'avance). Comportement uniquement — aucune
  // classe, aucun repère visuel n'est touché.
  useAutoAdvanceRail(railRef, shown.length);

  return (
    <section className="relative bg-warm-white py-14 sm:py-16 lg:py-20">
      {/* Pont de fondu depuis la bande de chiffres (encre) : la bande
          n'ayant aucun rembourrage, le dégradé vit dans le haut du
          showroom plutôt que sur ses libellés. */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-8 bg-[linear-gradient(to_bottom,#08080a,#faf9f6)]"
        aria-hidden="true"
      />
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
              <div className="relative mt-7">
                <div
                  ref={railRef}
                  className="snap-rail hide-scrollbar -mx-4 gap-3 scroll-p-4 px-4 pb-1 sm:-mx-6 sm:px-6 sm:scroll-p-6 lg:mx-0 lg:grid lg:grid-cols-3 lg:gap-6 lg:overflow-visible lg:px-0 lg:pb-0"
                >
                  {shown.map((v) => (
                    <VehicleCard
                      key={v.id}
                      vehicle={v}
                      className="w-[80%] max-w-[20rem] shrink-0 sm:w-[62%] md:w-[46%] lg:w-auto"
                    />
                  ))}
                </div>
                {/* Voile du bord de fuite : signale qu'une carte dépasse
                    l'écran. S'efface en fin de rail. Fond = warm-white. */}
                <div
                  className={`pointer-events-none absolute bottom-1 top-0 end-[-1rem] z-10 w-12 bg-[linear-gradient(to_left,#faf9f6_12%,rgba(250,249,246,0)_100%)] transition-opacity duration-300 rtl:bg-[linear-gradient(to_right,#faf9f6_12%,rgba(250,249,246,0)_100%)] sm:end-[-1.5rem] lg:hidden ${railAtEnd ? "opacity-0" : "opacity-100"}`}
                  aria-hidden="true"
                />
              </div>
            </Reveal>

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
      {/* Pont de fondu vers la signature (encre) : le fond clair du
          showroom se dissout sur 56 px — plus d'arête franche entre
          « Notre flotte à la une » et le bloc signature. */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-[linear-gradient(to_bottom,#faf9f6,#08080a)]"
        aria-hidden="true"
      />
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
      {/* Sous la ligne de flottaison : lazy + AVIF/WebP responsive.
          Le fond d'encre tient la place pendant le chargement. */}
      <Image
        src={heroArcWide}
        alt=""
        aria-hidden="true"
        fill
        loading="lazy"
        quality={70}
        sizes="100vw"
        placeholder="blur"
        className="absolute inset-0 h-full w-full object-cover object-center opacity-[0.55]"
      />
      <div
        className="absolute inset-0 bg-[linear-gradient(180deg,rgba(8,8,10,0.88)_0%,rgba(8,8,10,0.66)_38%,rgba(8,8,10,0.92)_100%)]"
        aria-hidden="true"
      />
      {/* Pont de fondu vers la section ivoire : peint au-dessus du voile
          de fond, sous le contenu — la photo se dissout sans ligne. */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-[linear-gradient(to_bottom,#08080a,#f5f1e8)]"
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
        <Image
          src={vehicle.imageUrl!}
          alt={`${vehicle.brand} ${vehicle.model} — ${vehicle.category.name} AHMED RED CAR`}
          fill
          loading="lazy"
          quality={74}
          sizes="(max-width: 1024px) 100vw, 50vw"
          unoptimized={vehicle.imageUrl!.startsWith("data:")}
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
    <section className="relative bg-ivory py-14 sm:py-16 lg:py-20">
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
      {/* Pont de fondu vers les services (encre) : l'ivoire se dissout
          sur 56 px — aucune arête franche entre les deux registres. */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-[linear-gradient(to_bottom,#f5f1e8,#08080a)]"
        aria-hidden="true"
      />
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
    <section className="relative bg-ink py-14 text-ivory sm:py-16 lg:py-20">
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
      {/* Pont de fondu vers le process (blanc chaud) : l'encre se
          dissout sur 56 px — la lame sombre s'efface sans ligne. */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-[linear-gradient(to_bottom,#08080a,#faf9f6)]"
        aria-hidden="true"
      />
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
    <section className="relative bg-warm-white py-14 sm:py-16 lg:py-20">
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
      {/* Pont de fondu vers le contact (encre) : le fond clair se
          dissout sur 56 px — la dernière lame d'encre arrive sans
          rupture. */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-[linear-gradient(to_bottom,#faf9f6,#08080a)]"
        aria-hidden="true"
      />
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
