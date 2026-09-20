"use client";

import type { CSSProperties } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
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
import { Reveal } from "@/components/site/reveal";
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
// Voile uniforme subtil (un peu plus dense sur mobile où le
// centre du portrait est plus lumineux), coupe franche,
// transition vers le blanc.
// ============================================================
export function Hero() {
  const { t } = useI18n();
  const delay = (ms: number) => ({ "--d": `${ms}ms` } as CSSProperties);

  return (
    <section className="relative isolate flex min-h-[560px] flex-col overflow-hidden bg-ink text-white sm:min-h-[600px] lg:min-h-[680px] xl:min-h-[740px]">
      {/* Fond couleur dominante pendant chargement — évite flash blanc */}
      <div className="absolute inset-0 bg-[#3a2f25]" aria-hidden="true" />
      {/* Mobile-first : la scène existe en deux compositions.
          Portrait (3:4) par défaut — l'arche encadre les deux véhicules
          sans recadrage latéral sur mobile ; paysage (16:9) pleine
          largeur à partir de lg, lazy (non téléchargé sur mobile). */}
      <Image
        src={heroArcheMobile}
        alt="Au coucher du soleil sous une arche mauresque sculptée, une Peugeot 208 noire 2025 et une Opel Corsa grise 2025 garées sur un parvis pavé — tour Hassan et palmiers visibles à travers l'arche, Rabat"
        fill
        priority
        fetchPriority="high"
        quality={74}
        sizes="100vw"
        placeholder="blur"
        className="absolute inset-0 h-full w-full object-cover object-center lg:hidden"
      />
      <Image
        src={heroArcheDesktop}
        alt="Au coucher du soleil sous une arche mauresque sculptée, une Peugeot 208 noire 2025 et une Opel Corsa grise 2025 garées sur un parvis pavé — tour Hassan et palmiers visibles à travers l'arche, Rabat"
        fill
        quality={74}
        loading="lazy"
        sizes="(min-width: 1024px) 100vw, 0px"
        className="absolute inset-0 hidden h-full w-full object-cover object-[50%_45%] lg:block xl:object-[50%_48%]"
      />

      {/* Voile uniforme subtil — lisibilité sans dénaturer la photo.
          Un peu plus dense sur mobile : le centre du portrait
          (ouverture de l'arche, ciel doré) est plus lumineux
          derrière le titre. Pas de gradient, pas de fade. */}
      <div
        className="absolute inset-0 bg-[rgba(8,8,10,0.42)] lg:bg-[rgba(8,8,10,0.34)]"
        aria-hidden="true"
      />

      {/* Contenu — espacement intentionnel sous le header, véhicules préservés */}
      <div className="relative z-20 mx-auto flex w-full max-w-7xl flex-1 flex-col px-4 sm:px-6 lg:px-8 pt-[calc(var(--header-h)+28px)] sm:pt-[calc(var(--header-h)+36px)] lg:pt-[calc(var(--header-h)+48px)] pb-[128px] sm:pb-[144px] lg:pb-[160px]">
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          {/* Eyebrow — motif tiret rouge + label, aligné premium */}
          <p
            className="hero-rise flex items-center gap-2.5 text-[10.5px] font-medium uppercase tracking-[0.14em] text-white/80 sm:text-[11px] sm:tracking-[0.16em]"
            style={delay(40)}
          >
            <span className="h-[2px] w-5 shrink-0 bg-red-true" aria-hidden="true" />
            {t.hero.immersive.kicker}
          </p>

          {/* Headline — focal point editorial, 2 lignes intentionnelles */}
          <h1
            className="hero-rise mx-auto mt-5 max-w-[12ch] text-balance font-display text-[clamp(2.25rem,9.2vw,2.95rem)] font-extrabold leading-[0.94] tracking-[-0.04em] text-white sm:mt-6 sm:max-w-[14ch] sm:text-[clamp(2.6rem,5.4vw,3.5rem)] lg:text-[3.75rem] xl:text-[4.1rem]"
            style={delay(110)}
          >
            {t.hero.immersive.title}
          </h1>

          {/* Slogan — uppercase raffiné, filets rouges proportionnés */}
          <p
            className="hero-rise mt-5 flex items-center justify-center gap-3 text-[10.5px] font-semibold uppercase tracking-[0.22em] text-white/85 sm:mt-6 sm:gap-3.5 sm:text-[11px] sm:tracking-[0.24em] lg:tracking-[0.26em]"
            style={delay(190)}
          >
            <span className="h-px w-6 shrink-0 bg-red-true/85 sm:w-8" aria-hidden="true" />
            <span className="whitespace-nowrap">{t.hero.immersive.sub}</span>
            <span className="h-px w-6 shrink-0 bg-red-true/85 sm:w-8" aria-hidden="true" />
          </p>

          {/* CTA — blanc premium, tappable, radius raffiné */}
          <div className="hero-rise mt-8 flex justify-center sm:mt-10" style={delay(260)}>
            <Link
              href="#reservation"
              className="group inline-flex h-12 items-center justify-center gap-2.5 rounded-full bg-white px-8 text-[14px] font-bold tracking-[-0.01em] text-ink shadow-[0_8px_20px_-10px_rgba(0,0,0,0.42),0_1px_2px_rgba(0,0,0,0.08)] transition-all duration-200 hover:bg-[#fbfaf8] hover:shadow-[0_12px_28px_-12px_rgba(0,0,0,0.48)] active:scale-[0.985] sm:h-[52px] sm:px-9 sm:text-[15px]"
            >
              {t.hero.ctaPrimary.toUpperCase()}
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" strokeWidth={2.2} />
            </Link>
          </div>
        </div>
      </div>

      {/* Bord inférieur : rien. La photo s'arrête net sur le blanc de la
          section réservation — aucun filet, aucun dégradé, aucun voile. */}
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
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mt-[-72px] sm:mt-[-80px] lg:mt-[-88px] relative z-10 pt-3 sm:pt-4 lg:pt-5 pb-10 sm:pb-12 lg:pb-14">
        <Reveal>
          <div className="max-w-xl">
            <p className="flex items-center gap-2.5 text-[10.5px] font-semibold uppercase tracking-[0.22em] text-red-deep">
              <span className="h-[2px] w-6 shrink-0 bg-red-true" aria-hidden="true" />
              {t.booking.eyebrow}
            </p>
            <h2 className="mt-2.5 font-display text-[1.65rem] font-extrabold leading-[1.08] tracking-[-0.03em] text-foreground sm:mt-3 sm:text-[2rem] lg:text-[2.35rem]">
              {t.booking.title}
            </h2>
          </div>
        </Reveal>

        <Reveal delay={70}>
          {/* Carte premium — overlap 32px mobile, ancrage architectural */}
          <div
            id="reservation"
            className="relative mt-5 scroll-mt-[calc(var(--header-h)+1rem)] overflow-hidden rounded-[20px] border border-black/[0.06] bg-white shadow-[0_10px_28px_-14px_rgba(0,0,0,0.16),0_2px_8px_-3px_rgba(0,0,0,0.06),0_0_0_1px_rgba(0,0,0,0.03)] sm:mt-6 sm:rounded-[22px] lg:rounded-[24px]"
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
// Avatar rond + étoiles pour authenticité (Yassir B.).
// Même fond blanc : continuité premium.
// ============================================================
export function HeroTestimonial() {
  const { t } = useI18n();
  return (
    <section className="bg-background pb-10 pt-1 sm:pb-12 lg:pb-14">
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
            <div key={s.label} className="bg-background px-3 py-5 sm:px-6 lg:py-6">
              <dd className="font-display text-[1.45rem] font-extrabold leading-none tracking-[-0.03em] text-foreground tnum sm:text-[1.5rem] lg:text-[1.7rem]">
                {s.value}
              </dd>
              <dt className="mt-1.5 text-[10px] font-medium uppercase tracking-[0.12em] text-foreground-faint">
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
    <section className="bg-background py-14 sm:py-16 lg:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between sm:gap-8">
            <div className="max-w-xl">
              <p className="arc-eyebrow flex items-center gap-2.5 text-[10.5px] font-semibold uppercase tracking-[0.22em] text-red-deep">
                <span className="h-[2px] w-6 shrink-0 bg-red-true" aria-hidden="true" />
                {t.fleet.eyebrow}
              </p>
              <h2 className="mt-3 font-display text-[1.75rem] font-extrabold leading-[1.1] tracking-[-0.035em] text-foreground sm:text-[2.1rem] lg:text-[2.5rem]">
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
      <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
        <Reveal>
          <p className="arc-eyebrow flex items-center gap-2.5 text-[10.5px] font-semibold uppercase tracking-[0.22em] text-red-deep">
            <span className="h-[2px] w-6 shrink-0 bg-red-true" aria-hidden="true" />
            {t.home.signature}
          </p>
          <h2 className="mt-3 max-w-2xl font-display text-[1.75rem] font-extrabold leading-[1.1] tracking-[-0.035em] text-foreground sm:text-[2.1rem] lg:text-[2.5rem]">
            {t.hero.tagline}
          </h2>
          <p className="mt-3 max-w-xl text-[14px] leading-6 text-foreground-soft sm:text-[15px] sm:leading-7">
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

// ============================================================
// POURQUOI AHMED RED CAR — registre à filets, pas un empilement
// de cartes identiques : une colonne sur mobile, trois sur grand
// écran, et l'index numérique comme seule ponctuation.
// ============================================================
export function AdvantagesSection() {
  const { t } = useI18n();
  return (
    <section className="bg-background py-14 sm:py-16 lg:py-20">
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
                <div className="h-full bg-surface p-6 transition-colors duration-300 hover:bg-surface-muted/50 sm:p-7">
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
    <section className="bg-background py-14 text-foreground sm:py-16 lg:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <Reveal>
          <p className="arc-eyebrow flex items-center gap-2.5 text-[10.5px] font-semibold uppercase tracking-[0.22em] text-red-deep">
            <span className="h-[2px] w-6 shrink-0 bg-red-true" aria-hidden="true" />
            {t.services.eyebrow}
          </p>
          <h2 className="mt-3 max-w-2xl font-display text-[1.75rem] font-extrabold leading-[1.1] tracking-[-0.035em] text-foreground sm:text-[2.1rem] lg:text-[2.5rem]">
            {t.services.title}
          </h2>
        </Reveal>

        <div className="mt-8 grid grid-cols-1 gap-x-12 sm:mt-10 lg:grid-cols-2">
          {t.services.items.map((s, idx) => {
            const Icon = services[idx]?.icon;
            return (
              <Reveal key={idx} delay={Math.min(idx, 3) * 45}>
                <div className="flex items-start gap-4 border-b border-border py-5 sm:gap-5">
                  {Icon && (
                    <Icon
                      className="mt-0.5 h-[18px] w-[18px] shrink-0 text-red-deep"
                      strokeWidth={1.8}
                      aria-hidden="true"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <h3 className="font-display text-[16px] font-bold leading-snug tracking-[-0.015em] text-foreground">
                      {s.title}
                    </h3>
                    <p className="mt-1.5 text-[13.5px] leading-6 text-foreground-soft">{s.desc}</p>
                  </div>
                  <span className="hidden self-center text-[10.5px] font-semibold tabular-nums text-foreground-faint sm:block">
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
          <div className="mt-10 border-t border-border pt-8">
            <p className="flex items-center gap-2.5 text-[10.5px] font-semibold uppercase tracking-[0.22em] text-foreground-faint">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-red-deep" strokeWidth={2} aria-hidden="true" />
              {t.home.locations}
            </p>
            <ul className="mt-4 grid grid-cols-1 gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
              {pickupLocations.map((l) => (
                <li
                  key={l}
                  className="flex items-center gap-2.5 border-b border-border py-3 text-[13.5px] text-foreground-soft"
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
    <section className="bg-background py-14 sm:py-16 lg:py-20">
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
    <section className="bg-background py-14 sm:py-16 lg:py-20">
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

        <div className="snap-rail hide-scrollbar -mx-4 mt-8 gap-4 px-4 pb-1 sm:-mx-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-3 lg:gap-6 lg:overflow-visible lg:px-0 lg:pb-0">
          {t.testimonials.items.map((tm, idx) => (
            <Reveal
              key={idx}
              delay={idx * 60}
              className="w-[85%] max-w-[22rem] shrink-0 sm:w-[62%] md:w-[46%] lg:w-auto"
            >
              <figure className="flex h-full flex-col rounded-2xl border border-border bg-surface p-6 shadow-soft sm:p-7">
                {/* Étoiles jaunes — convention universelle des avis (identiques
                    au témoignage du haut de page). Le rouge reste réservé à
                    l'action et à la signature de marque. */}
                <div className="flex items-center gap-0.5" aria-hidden="true">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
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
    <section className="bg-background py-14 sm:py-16 lg:py-20">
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
    /* Lame d'encre : tout le texte appartient au REGISTRE SOMBRE
       (on-night / red-lift / filets blancs). Les jetons clairs
       (foreground, border, red-deep) sont réservés aux fonds blancs :
       les employer ici rendait les libellés invisibles. */
    <section className="bg-ink text-on-night">
      <div>
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          <Reveal>
            <p className="arc-eyebrow flex items-center gap-2.5 text-[10.5px] font-semibold uppercase tracking-[0.22em] text-red-lift">
              <span className="h-[2px] w-6 shrink-0 bg-red-lift" aria-hidden="true" />
              {t.contact.eyebrow}
            </p>
            <h2 className="mt-3 max-w-2xl font-display text-[1.75rem] font-extrabold leading-[1.1] tracking-[-0.035em] text-ivory sm:text-[2.1rem] lg:text-[2.5rem]">
              {t.contact.title}
            </h2>
          </Reveal>

          <div className="mt-8 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16">
            {/* Coordonnées — registre à filets, une seule hiérarchie. */}
            <Reveal delay={60}>
              <dl className="border-t border-hairline-strong">
                {rows.map((r) => (
                  <div
                    key={r.label}
                    className="flex items-start gap-4 border-b border-hairline py-4"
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
              <div className="rounded-2xl border border-hairline-strong bg-charcoal p-6 sm:p-7">
                <div className="h-[2px] w-10 bg-red-lift" aria-hidden="true" />
                <h3 className="mt-5 font-display text-[19px] font-bold tracking-[-0.02em] text-ivory">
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
                      className="inline-flex items-center rounded-full border border-hairline-strong bg-white/[0.05] px-3 py-1.5 text-[11.5px] font-medium text-on-night-soft"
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
            <div className="mt-14 border-t border-hairline-strong pt-12 sm:mt-16 lg:mt-20 lg:pt-14">
              <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between lg:gap-12">
                <div className="max-w-2xl">
                  <p className="arc-eyebrow flex items-center gap-2.5 text-[10.5px] font-semibold uppercase tracking-[0.22em] text-red-lift">
                    <span className="h-[2px] w-6 shrink-0 bg-red-lift" aria-hidden="true" />
                    {t.finalCta.eyebrow}
                  </p>
                  <h3 className="mt-3 font-display text-[1.6rem] font-extrabold leading-[1.1] tracking-[-0.035em] text-ivory sm:text-[2rem] lg:text-[2.35rem]">
                    {t.finalCta.title}
                  </h3>
                  <p className="mt-3 max-w-xl text-[14px] leading-6 text-on-night-soft sm:text-[15px] sm:leading-7">
                    {t.finalCta.desc}
                  </p>
                </div>
                <div className="shrink-0">
                                <Link href="/vehicules" className="inline-flex select-none items-center justify-center gap-2 rounded-full font-semibold tracking-[-0.01em] transition-all duration-200 ease-out active:scale-[0.985] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-offset-2 focus-visible:ring-offset-ink disabled:pointer-events-none disabled:opacity-45 bg-red text-white hover:bg-red-deep active:bg-red-deep shadow-[0_1px_2px_rgba(140,21,36,0.25)] focus-visible:ring-red-lift/45 h-12 px-7 text-[15px] sm:h-13 w-full lg:w-auto">
                <CalendarCheck className="h-4 w-4" strokeWidth={2.2} />
                {t.finalCta.cta}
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
