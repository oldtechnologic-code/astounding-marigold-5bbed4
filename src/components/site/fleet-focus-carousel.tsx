"use client";

import {
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useI18n } from "@/components/site/i18n-provider";
import { Reveal } from "@/components/site/reveal";
import { SectionHeading } from "@/components/ui/section-heading";
import { specLabels, vehicleAlt } from "@/components/site/vehicle-card";
import { VehiclePhoto } from "@/components/site/vehicle-photo";
import { fill, type Dictionary } from "@/lib/messages";
import { vehicleSlug } from "@/lib/utils";
import { formatMAD } from "@/lib/format";
import { PriceTag } from "@/components/site/price-tag";
import type { PublicVehicle } from "@/lib/types";

/* ============================================================
   « NOTRE SÉLECTION » — CARROUSEL DE GRANDES TUILES
   ------------------------------------------------------------
   Une tuile = une photographie plein cadre, coins très arrondis,
   voile sombre en bas et, posés dessus : la catégorie, le nom,
   « Automatique · 5 places · Diesel » et le prix « 300 MAD / jour ».
   TOUTE la tuile est un lien vers la fiche ; une seule pastille
   ronde (flèche) en bas à droite. Aucun bouton « Réserver » en plus.

   PRÉSENTATION SEULEMENT : les données des véhicules, les prix,
   les traductions et la destination des liens (`/vehicules/[slug]`)
   sont inchangés — comme le reste de la page.

   · piste : défilement horizontal NATIF + scroll-snap (`x mandatory`,
     `align: start`), barre de défilement masquée visuellement,
     `touch-action: pan-x pan-y` (le geste vertical de la page n'est
     jamais bloqué). Aucune dépendance, aucun carrousel JS ;
   · largeurs : 82 % du rail sur mobile (la tuile suivante dépasse),
     45 % sur tablette, 30 % sur desktop ;
   · tuile active : IntersectionObserver (racine = la piste). Aucun
     écouteur `scroll` — rien ne tourne pendant le geste ;
   · repère UNIQUE sous le carrousel : trait fin + segment qui suit la
     tuile active + compteur « 02 / 07 ». Les flèches rondes (desktop
     uniquement) l'entourent ;
   · RTL : le sens du défilement, l'ordre des flèches, le sens de la
     flèche des liens et la course du segment s'inversent d'eux-mêmes
     (propriétés logiques + sens de lecture).

   BOUCLE INFINIE : la piste est rendue avec 3 clones de chaque côté —
   [fin de la flotte][flotte][début de la flotte]. Quand le défilement
   s'arrête sur un clone (`scrollend`, ou un délai court après le dernier
   `scroll`), un recentrage INSTANTANÉ ramène la carte réelle à l'amorce,
   le snap étant coupé le temps du saut : le geste peut repartir dans le
   même sens, sans fin et sans retour en arrière visible. Les clones sont
   décoratifs : `aria-hidden`, inertes, hors tabulation, sans id, images
   différées, et jamais comptés (le compteur lit le rang réel, 1 à 10).

   DÉPART : le véhicule mis en avant (`FEATURED_START_VEHICLE`, repéré
   par ses données) est posé à l'amorce AVANT le premier rendu visible
   (`useLayoutEffect`), sans animation ; seul le conteneur du carrousel
   est déplacé (`scrollLeft`) — jamais la page.
   ============================================================ */

/* Cadrage par véhicule dans la zone photo 4:3 (`object-fit: cover`) de
   « Notre sélection » : évite de rogner la carrosserie et garde les roues
   dégagées au-dessus du fondu bas. */
const OBJECT_POSITION: Record<string, string> = {
  "hyundai tucson": "50% 55%",
  "opel corsa": "50% 55%",
  "peugeot 308": "18% 60%",
  "peugeot 208": "50% 60%",
  "seat ateca": "48% 60%",
};

/** Clé de la table : « Marque Modèle » en minuscules, sans accent ni espace double. */
function focalKey(brand: string, model: string): string {
  return `${brand} ${model}`
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

const DEFAULT_OBJECT_POSITION = "50% 58%";
export function objectPositionFor(vehicle: PublicVehicle): string {
  return OBJECT_POSITION[focalKey(vehicle.brand, vehicle.model)] ?? DEFAULT_OBJECT_POSITION;
}

/* ============================================================
   VÉHICULE MIS EN AVANT AU CHARGEMENT
   ------------------------------------------------------------
   Repéré par ses DONNÉES (jamais par un index : l'ordre vient de
   la base et peut changer). Un seul endroit à modifier.
   Introuvable → première carte, sans erreur.
   ============================================================ */
export const FEATURED_START_VEHICLE = {
  brand: "Hyundai",
  model: "Tucson",
  /** Slug public (`/vehicules/...`), sans le suffixe d'identifiant. */
  slug: "hyundai-tucson",
} as const;

/** Nombre de clones rendus de chaque côté (≥ 3 : de quoi dépasser sans à-coup). */
const CLONE_COUNT = 3;

/** « marque modèle » normalisé (minuscules, sans accent ni espace double). */
function normalizeName(value: string): string {
  return (value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/** Vrai si le véhicule est celui mis en avant (marque + modèle, ou slug). */
export function isFeaturedVehicle(vehicle: PublicVehicle): boolean {
  const brand = normalizeName(vehicle.brand);
  const model = normalizeName(vehicle.model);
  if (
    brand === normalizeName(FEATURED_START_VEHICLE.brand) &&
    model === normalizeName(FEATURED_START_VEHICLE.model)
  ) {
    return true;
  }
  const slug = vehicleSlug(vehicle);
  return slug === FEATURED_START_VEHICLE.slug || slug.startsWith(`${FEATURED_START_VEHICLE.slug}-`);
}

/**
 * Rang du véhicule mis en avant dans la flotte affichée. `0` si la flotte
 * est vide ou si le véhicule n'y figure plus (jamais d'erreur).
 */
export function featuredVehicleIndex(vehicles: PublicVehicle[]): number {
  const index = vehicles.findIndex(isFeaturedVehicle);
  return index >= 0 ? index : 0;
}

/* ============================================================
   BOUCLE INFINIE — piste ÉTENDUE
   ------------------------------------------------------------
   [clones de fin][flotte réelle, ordre de la base][clones de début]
   Le défilement ne s'arrête jamais : quand il atteint un clone, un
   recentrage SILENCIEUX ramène la piste sur la carte réelle
   correspondante (même photo, même position : rien ne bouge à l'œil).
   ============================================================ */
interface Slide {
  vehicle: PublicVehicle;
  /** Rang RÉEL du véhicule (0 → count-1) : celui du compteur. */
  real: number;
  /** Clone : décoratif, hors tabulation, hors compteur, hors analytique. */
  clone: boolean;
}

/**
 * Écart, en pixels, entre la position d'amorce de la piste et celle de la
 * tuile `index` (mesuré sur les rectangles : juste en LTR comme en RTL, où
 * le bord suivi s'inverse avec la direction).
 *
 * La marge de défilement de la tuile (`scroll-margin-inline-start`) est
 * retirée : on vise ainsi la position d'aimantation exacte du navigateur
 * (`scroll-snap-align: start`), et non une position voisine qu'il corrigerait
 * d'un saut au rétablissement du snap.
 */
function deltaToEdge(track: HTMLElement, index: number): number | null {
  const tiles = track.querySelectorAll<HTMLElement>("[data-fleet-tile]");
  const tile = tiles[index];
  if (!tile) return null;
  const style = getComputedStyle(track);
  const isRtl = style.direction === "rtl";
  const padStart = parseFloat(style.scrollPaddingInlineStart) || 0;
  const marginStart = parseFloat(getComputedStyle(tile).scrollMarginInlineStart) || 0;
  const trackRect = track.getBoundingClientRect();
  const tileRect = tile.getBoundingClientRect();
  return isRtl
    ? tileRect.right - (trackRect.right - padStart) + marginStart
    : tileRect.left - (trackRect.left + padStart) - marginStart;
}

/** Écart entre deux tuiles à l'apparition (60 ms, une seule fois). */
const TILE_REVEAL_STEP = 60;

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/** `useLayoutEffect` côté navigateur, `useEffect` au rendu serveur (aucun avertissement). */
const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/* Libellés ARIA programmatiques (« 2 sur 7 », « Véhicule 2 sur 7 ») :
   des nombres et des rôles, pas du contenu éditorial. */
function slideLabel(t: Dictionary, index: number, total: number): string {
  return fill(t.a11y.slideN, { n: index + 1, total });
}
function progressLabel(t: Dictionary, index: number, total: number): string {
  return fill(t.a11y.vehicleNOf, { n: index + 1, total });
}

/**
 * Caractéristiques dans l'ordre transmission · places · carburant, traduites
 * via `specLabels(locale)`. Une donnée absente est omise (jamais de « · · »).
 */
function buildVehicleSpecs(
  vehicle: Pick<PublicVehicle, "transmission" | "seats" | "fuelType">,
  labels: ReturnType<typeof specLabels>,
): string[] {
  const items: string[] = [];
  const transRaw = typeof vehicle.transmission === "string" ? vehicle.transmission.trim() : "";
  if (transRaw) {
    const transLabel = labels.trans(transRaw).trim();
    if (transLabel) items.push(transLabel);
  }
  const seatsCount =
    typeof vehicle.seats === "number" && Number.isFinite(vehicle.seats) && vehicle.seats > 0
      ? vehicle.seats
      : 0;
  if (seatsCount > 0) {
    const seatsLabel = labels.seats(seatsCount).trim();
    if (seatsLabel) items.push(seatsLabel);
  }
  const fuelRaw = typeof vehicle.fuelType === "string" ? vehicle.fuelType.trim() : "";
  if (fuelRaw) {
    const fuelLabel = labels.fuel(fuelRaw).trim();
    if (fuelLabel) items.push(fuelLabel);
  }
  return items;
}

/* ============================================================
   LA TUILE
   ------------------------------------------------------------
   `<article>` = la diapositive (rôle et libellé lus par les
   lecteurs d'écran) ; un SEUL lien l'habite (un seul arrêt de
   tabulation par tuile, aucune cible imbriquée). La pastille
   ronde est décorative : elle fait partie du lien.
   ============================================================ */
const FleetTile = memo(function FleetTile({
  vehicle,
  index,
  total,
  priority,
  revealed,
  clone = false,
}: {
  vehicle: PublicVehicle;
  index: number;
  total: number;
  /** `priority` : tuile mise en avant seulement (LCP de la section). */
  priority: boolean;
  /** Apparition au défilement — posée par la piste, une seule fois. */
  revealed: boolean;
  /** Clone de boucle : décoratif, hors tabulation, hors compteur. */
  clone?: boolean;
}) {
  const { t, locale } = useI18n();
  const labels = specLabels(locale);
  const href = `/vehicules/${vehicleSlug(vehicle)}`;
  const name = `${vehicle.brand} ${vehicle.model}`;
  const alt = vehicleAlt(vehicle, locale);
  const specs = buildVehicleSpecs(vehicle, labels);
  const price = vehicle.category.basePriceDay;

  return (
    <article
      className="fleet-tile reveal reveal--card"
      data-fleet-tile=""
      data-fleet-clone={clone ? "true" : undefined}
      /* Rang RÉEL du véhicule : le compteur et l'analytique lisent celui-ci,
         jamais la position du clone dans la piste. */
      data-fleet-real={index}
      data-visible={revealed ? "true" : "false"}
      /* Cascade de 60 ms : posée en `--d`, le délai du système `reveal`
         du site (une seule animation, jouée une seule fois). */
      style={{ "--d": `${index * TILE_REVEAL_STEP}ms` } as CSSProperties}
      role="group"
      aria-roledescription={t.a11y.slide}
      aria-label={slideLabel(t, index, total)}
      /* Un clone est purement décoratif : invisible pour les lecteurs
         d'écran, inerte, hors tabulation. Aucun id n'est dupliqué (la
         tuile n'en porte aucun). */
      {...(clone ? { "aria-hidden": true, inert: true } : {})}
    >
      <Link
        href={href}
        className="fleet-tile__link"
        tabIndex={clone ? -1 : undefined}
        aria-label={`${name} — ${
          typeof price === "number" && Number.isFinite(price) && price > 0
            ? `${formatMAD(price, locale)} ${t.home.fleetCardPerDay}`
            : labels.category(vehicle.category.name)
        }`}
      >
        <VehiclePhoto
          vehicle={vehicle}
          alt={alt}
          priority={priority}
          variant="tile"
          objectPosition={objectPositionFor(vehicle)}
        />

        <div className="fleet-tile__body">
          <p className="fleet-tile__cat" lang={labels.lang}>
            {labels.category(vehicle.category.name)}
          </p>
          <h3 className="fleet-tile__name">{name}</h3>
          {specs.length > 0 ? (
            <p className="fleet-tile__specs" lang={labels.lang}>
              {specs.join(" · ")}
            </p>
          ) : null}
          <div className="fleet-tile__foot">
            <PriceTag amount={price} className="fleet-tile__price" />
            <span className="fleet-tile__round" aria-hidden="true">
              <ArrowRight className="rtl-flip" size={18} strokeWidth={1.6} />
            </span>
          </div>
        </div>
      </Link>
    </article>
  );
});

export interface FleetHeadProps {
  /** Étiquette au-dessus du titre (ex. « 7 VÉHICULES · DÈS 300 MAD / JOUR »). */
  eyebrow: ReactNode;
  title: string;
  description: string;
}

/**
 * En-tête de la section « Notre sélection » — le composant partagé
 * `SectionHeading` : eyebrow encadré de deux filets, titre et sous-titre
 * empilés et centrés. Les commandes du carrousel vivent sous les tuiles.
 */
export function FleetHead({ eyebrow, title, description }: FleetHeadProps & { nav?: ReactNode }) {
  return <SectionHeading eyebrow={eyebrow} title={title} description={description} />;
}

export function FleetFocusCarousel({
  vehicles,
  head,
}: {
  vehicles: PublicVehicle[];
  head: FleetHeadProps;
}) {
  const { t, dir } = useI18n();
  const trackRef = useRef<HTMLDivElement | null>(null);
  const count = vehicles.length;
  /** Rang du véhicule mis en avant (repéré par ses données). */
  const featured = featuredVehicleIndex(vehicles);
  /** Clones de chaque côté : 3, ou moins si la flotte est plus petite. */
  const clones = count > 0 ? Math.min(CLONE_COUNT, count) : 0;
  const [active, setActive] = useState(featured);
  /** Apparition des tuiles : UNE fois, quand la piste entre à l'écran. */
  const [revealed, setRevealed] = useState(false);
  /** Boucle : la barre se replace sans balayage (fin → début). */
  const [jumpBar, setJumpBar] = useState(false);
  /** Sens de la course du segment d'indicateur (RTL : inversé). */
  const rtl = dir === "rtl";
  /** Index réel courant, hors rendu React : deux appuis rapides sur
   *  « suivant » avancent de deux tuiles (l'observer confirme ensuite). */
  const activeRef = useRef(featured);
  /** Rang courant dans la piste ÉTENDUE (clones compris). */
  const extendedRef = useRef(clones + featured);
  /** Vrai dès que la position de départ a été posée. */
  const positioned = useRef(false);

  /* Piste ÉTENDUE : [clones de fin][flotte réelle][clones de début].
     L'ordre des cartes est strictement celui de la base ; les clones ne
     font que doubler les cartes des deux bords. */
  const slides = useMemo<Slide[]>(() => {
    if (count === 0) return [];
    const before = vehicles
      .slice(count - clones)
      .map((vehicle, i) => ({ vehicle, real: count - clones + i, clone: true }));
    const body = vehicles.map((vehicle, i) => ({ vehicle, real: i, clone: false }));
    const after = vehicles.slice(0, clones).map((vehicle, i) => ({ vehicle, real: i, clone: true }));
    return [...before, ...body, ...after];
  }, [vehicles, count, clones]);

  /** Rang RÉEL d'une position de la piste étendue (bouclage). */
  const realOf = useCallback(
    (index: number) => (count > 0 ? (((index - clones) % count) + count) % count : 0),
    [count, clones],
  );

  /** Position de piste la plus proche pour un rang réel donné. */
  const nearestExtended = useCallback(
    (real: number) => {
      const track = trackRef.current;
      let best = clones + real;
      if (!track) return best;
      let bestDist = Infinity;
      slides.forEach((slide, index) => {
        if (slide.real !== real) return;
        const delta = deltaToEdge(track, index);
        if (delta === null) return;
        if (Math.abs(delta) < bestDist) {
          bestDist = Math.abs(delta);
          best = index;
        }
      });
      return best;
    },
    [clones, slides],
  );

  /**
   * Recentrage SILENCIEUX sur la tuile `target` de la piste étendue :
   * défilement instantané, snap neutralisé le temps du saut (aucun
   * à-coup), puis rétabli. Quand il s'agit d'un clone, on attend que la
   * photo d'arrivée soit décodée : clone et original partagent la même
   * URL, le saut passe donc inaperçu.
   */
  const recentre = useCallback((target: number, awaitImage = true) => {
    const track = trackRef.current;
    if (!track) return;
    const tile = track.querySelectorAll<HTMLElement>("[data-fleet-tile]")[target];
    if (!tile) return;

    const run = () => {
      const delta = deltaToEdge(track, target);
      if (delta === null || Math.abs(delta) < 0.5) return;
      const prevBehavior = track.style.scrollBehavior;
      const prevSnap = track.style.scrollSnapType;
      /* `scroll-behavior: smooth` (CSS) et le snap sont coupés le temps du
         saut : rien n'est animé, rien n'est ré-aimanté. */
      track.style.scrollBehavior = "auto";
      track.style.scrollSnapType = "none";
      track.scrollLeft = track.scrollLeft + delta;
      window.requestAnimationFrame(() => {
        track.style.scrollBehavior = prevBehavior;
        track.style.scrollSnapType = prevSnap;
      });
    };

    const image = tile.querySelector("img");
    if (awaitImage && image && !image.complete) {
      let done = false;
      const go = () => {
        if (done) return;
        done = true;
        window.clearTimeout(timer);
        image.removeEventListener("load", go);
        image.removeEventListener("error", go);
        run();
      };
      /* Filet de sécurité : on recentre même si la photo tarde. */
      const timer = window.setTimeout(go, 250);
      image.addEventListener("load", go);
      image.addEventListener("error", go);
      return;
    }
    run();
  }, []);

  /** Amène la tuile `index` (piste étendue) à l'amorce de la piste. */
  const bringToEdge = useCallback(
    (index: number, behavior: ScrollBehavior = "smooth") => {
      const track = trackRef.current;
      if (!track) return;
      const delta = deltaToEdge(track, index);
      if (delta === null || Math.abs(delta) < 0.5) return;
      const motion: ScrollBehavior = prefersReducedMotion() ? "auto" : behavior;
      track.scrollBy({ left: delta, behavior: motion });
    },
    [],
  );

  /** Index réel courant (+ barre de progression sans balayage en cas de boucle). */
  const commitActive = useCallback((next: number) => {
    const prev = activeRef.current;
    activeRef.current = next;
    if (prev === next) return;
    /* Dernier → premier, premier → dernier, Home / End : la barre se
       replace d'un coup au lieu de traverser la piste. */
    if (Math.abs(next - prev) > 1) setJumpBar(true);
    setActive(next);
  }, []);

  useEffect(() => {
    if (!jumpBar) return;
    const frame = window.requestAnimationFrame(() => setJumpBar(false));
    return () => window.cancelAnimationFrame(frame);
  }, [jumpBar]);

  /**
   * POSITION DE DÉPART — posée AVANT le premier rendu visible
   * (`useLayoutEffect`) : la tuile mise en avant est à l'amorce, sans
   * animation et sans flash. Seul le conteneur du carrousel bouge
   * (`scrollLeft`) : jamais `scrollIntoView`, qui déplacerait la page.
   */
  useIsoLayoutEffect(() => {
    const track = trackRef.current;
    if (!track || count === 0) return;
    const target = clones + (positioned.current ? Math.min(activeRef.current, count - 1) : featured);
    positioned.current = true;
    extendedRef.current = target;
    /* `awaitImage = false` : la photo de la tuile mise en avant est déjà
       demandée en priorité, on ne diffère pas le positionnement. */
    recentre(target, false);
  }, [clones, count, featured, recentre]);

  /**
   * APPARITION — un seul observer sur la piste (pas sur chaque tuile) :
   * quand la section entre à l'écran, toutes les tuiles reçoivent
   * `data-visible="true"` et jouent leur fondu + 16 px, en cascade de
   * 60 ms. L'observer se déconnecte aussitôt : jamais rejoué.
   */
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    if (typeof IntersectionObserver === "undefined") {
      setRevealed(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setRevealed(true);
            observer.disconnect();
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.06 },
    );
    observer.observe(track);
    return () => observer.disconnect();
  }, []);

  /**
   * TUILE ACTIVE — IntersectionObserver (racine = la piste). Aucun
   * écouteur `scroll` pour le compteur : la piste fait foi, l'observer ne
   * se réveille que quand la surface d'une tuile change. La tuile la plus
   * découverte l'emporte ; à égalité, la plus à l'amorce. Un clone
   * annonce le rang RÉEL de la carte qu'il double.
   */
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const tiles = Array.from(track.querySelectorAll<HTMLElement>("[data-fleet-tile]"));
    if (tiles.length === 0) return;
    if (typeof IntersectionObserver === "undefined") {
      setRevealed(true);
      return;
    }

    const ratios = new Map<Element, number>();
    let frame = 0;

    const commit = () => {
      frame = 0;
      let best = 0;
      let bestRatio = -1;
      tiles.forEach((tile, index) => {
        const ratio = ratios.get(tile) ?? 0;
        if (ratio > bestRatio + 0.0001) {
          bestRatio = ratio;
          best = index;
        }
      });
      const real = Number(tiles[best]?.dataset.fleetReal);
      commitActive(Number.isFinite(real) ? real : realOf(best));
    };

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) ratios.set(entry.target, entry.intersectionRatio);
        if (frame) return; /* un seul calcul par frame, groupé */
        frame = window.requestAnimationFrame(commit);
      },
      { root: track, threshold: [0, 0.2, 0.4, 0.6, 0.8, 1] },
    );
    tiles.forEach((tile) => observer.observe(tile));

    /* Rotation / redimensionnement : les ratios sont recalculés par
       l'observer ; on redonne simplement un coup de mesure. */
    const resync = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(commit);
    };
    window.addEventListener("resize", resync);
    window.addEventListener("orientationchange", resync);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", resync);
      window.removeEventListener("orientationchange", resync);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [commitActive, count, realOf]);

  /**
   * BOUCLE — quand le défilement s'arrête (`scrollend`, ou un délai court
   * après le dernier évènement `scroll` sur les navigateurs sans
   * `scrollend`), si la piste s'est posée sur un clone, on la ramène
   * silencieusement sur la carte réelle : le geste peut repartir dans le
   * même sens, sans fin.
   */
  const settle = useCallback(() => {
    const track = trackRef.current;
    if (!track || count === 0) return;
    const tiles = track.querySelectorAll<HTMLElement>("[data-fleet-tile]");
    let best = -1;
    let bestDist = Infinity;
    for (let i = 0; i < tiles.length; i += 1) {
      const delta = deltaToEdge(track, i);
      if (delta === null) continue;
      if (Math.abs(delta) < bestDist) {
        bestDist = Math.abs(delta);
        best = i;
      }
    }
    if (best < 0) return;
    extendedRef.current = best;
    if (best < clones || best >= clones + count) {
      const target = clones + realOf(best);
      extendedRef.current = target;
      recentre(target);
    }
  }, [clones, count, realOf, recentre]);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    let timer = 0;
    const clear = () => {
      if (timer) {
        window.clearTimeout(timer);
        timer = 0;
      }
    };
    /* Écouteur passif : aucune mesure pendant le geste, une seule au repos. */
    const onScroll = () => {
      clear();
      timer = window.setTimeout(settle, 140);
    };
    const onScrollEnd = () => {
      clear();
      settle();
    };
    track.addEventListener("scroll", onScroll, { passive: true });
    track.addEventListener("scrollend", onScrollEnd);
    return () => {
      clear();
      track.removeEventListener("scroll", onScroll);
      track.removeEventListener("scrollend", onScrollEnd);
    };
  }, [settle]);

  /** Va à la carte réelle `real` (la copie la plus proche est retenue). */
  const goToReal = useCallback(
    (real: number) => {
      if (count === 0) return;
      const target = Math.min(Math.max(real, 0), count - 1);
      const index = nearestExtended(target);
      extendedRef.current = index;
      commitActive(target);
      bringToEdge(index);
    },
    [bringToEdge, commitActive, count, nearestExtended],
  );

  /**
   * Une tuile à la fois, dans le sens demandé : on avance (ou recule)
   * d'un rang dans la piste étendue — le bouclage est porté par les
   * clones, le recentrage remet ensuite la carte réelle à l'amorce.
   */
  const step = useCallback(
    (delta: number) => {
      if (count === 0 || slides.length === 0) return;
      const target = Math.min(Math.max(extendedRef.current + delta, 0), slides.length - 1);
      extendedRef.current = target;
      commitActive(realOf(target));
      bringToEdge(target);
    },
    [bringToEdge, commitActive, count, realOf, slides.length],
  );

  /* Clavier : ← / → suivent le sens de lecture (inversé en RTL),
     Home / End aux deux bouts de la flotte. */
  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowLeft") step(rtl ? 1 : -1);
    else if (event.key === "ArrowRight") step(rtl ? -1 : 1);
    else if (event.key === "Home") goToReal(0);
    else if (event.key === "End") goToReal(count - 1);
    else return;
    event.preventDefault();
  };

  return (
    <div className="fleet-focus">
      <Reveal variant="lead">
        <FleetHead {...head} />
      </Reveal>

      <div className="fleet-rail-wrap">
        <div
          className="fleet-region"
          role="region"
          aria-roledescription={t.a11y.carousel}
          aria-label={head?.title || t.home.fleet.title}
          tabIndex={0}
          onKeyDown={onKeyDown}
        >
          <div className="fleet-rail" ref={trackRef}>
            {slides.map((slide, index) => (
              <FleetTile
                key={slide.clone ? `clone-${index}` : slide.vehicle.id}
                vehicle={slide.vehicle}
                /* Rang RÉEL : le compteur, la barre et la cascade
                   d'apparition restent ceux de la flotte. */
                index={slide.real}
                total={count}
                priority={!slide.clone && slide.real === featured}
                revealed={revealed}
                clone={slide.clone}
              />
            ))}
          </div>
        </div>
      </div>

      {/* UN SEUL repère : trait fin + segment (tuile active) + « 02 / 07 ».
          Les flèches rondes l'entourent et n'apparaissent qu'au desktop.
          Boucle infinie : aucune flèche n'est jamais désactivée. */}
      <div className="fleet-nav">
        <button
          type="button"
          className="fleet-nav__arrow fleet-nav__arrow--prev"
          aria-label={t.home.fleetPrev}
          onClick={() => step(-1)}
        >
          <ArrowLeft className="rtl-flip" size={18} strokeWidth={1.6} aria-hidden="true" />
        </button>

        <div className="fleet-progress">
          <span className="fleet-progress__track" aria-hidden="true">
            <span
              className="fleet-progress__segment"
              style={{
                width: `${count > 0 ? 100 / count : 100}%`,
                transform: `translateX(${(rtl ? -1 : 1) * active * 100}%)`,
                /* Boucle : pas de transition, le segment se replace. */
                ...(jumpBar ? { transition: "none" } : null),
              }}
            />
          </span>
          <span className="fleet-progress__count" aria-live="polite">
            <span className="fleet-progress__num tnum" dir="ltr" aria-hidden="true">
              {pad(Math.min(active + 1, count))}
            </span>
            <span className="fleet-progress__slash" aria-hidden="true">
              /
            </span>
            <span className="fleet-progress__num fleet-progress__total tnum" dir="ltr" aria-hidden="true">
              {pad(count)}
            </span>
            <span className="sr-only">{progressLabel(t, active, count)}</span>
          </span>
        </div>

        <button
          type="button"
          className="fleet-nav__arrow fleet-nav__arrow--next"
          aria-label={t.home.fleetNext}
          onClick={() => step(1)}
        >
          <ArrowRight className="rtl-flip" size={18} strokeWidth={1.6} aria-hidden="true" />
        </button>
      </div>

      {/* Annonce discrète du véhicule actif. */}
      <p className="fleet-rail-live" aria-live="polite">
        {vehicles[active] ? `${vehicles[active].brand} ${vehicles[active].model}` : ""}
      </p>
    </div>
  );
}
