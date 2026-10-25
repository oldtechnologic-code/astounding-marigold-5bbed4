"use client";

import {
  memo,
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  type SyntheticEvent,
} from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useI18n } from "@/components/site/i18n-provider";
import { Reveal } from "@/components/site/reveal";
import { SectionHeading } from "@/components/ui/section-heading";
import { VehicleImage, specLabels, vehicleAlt } from "@/components/site/vehicle-card";
import { fill, type Dictionary } from "@/lib/messages";
import { vehicleSlug } from "@/lib/utils";
import { formatMAD } from "@/lib/format";
import { buildFleetTileSizes, resolveVehiclePhotoMeta } from "@/lib/fleet-photo-meta";
import type { ImageDimensions } from "@/lib/image-dimensions";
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
   ============================================================ */

/* Cadrage d'une photo de flotte — réglages conservés pour les
   sections voisines (la roue showroom les réutilise). */
const OBJECT_POSITION: Record<string, string> = {
  "hyundai tucson": "38% 58%",
  "peugeot 308": "34% 55%",
  "peugeot 208": "62% 55%",
  "seat ateca": "40% 58%",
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

const DEFAULT_OBJECT_POSITION = "50% 62%";
export function objectPositionFor(vehicle: PublicVehicle): string {
  return OBJECT_POSITION[focalKey(vehicle.brand, vehicle.model)] ?? DEFAULT_OBJECT_POSITION;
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
}: {
  vehicle: PublicVehicle;
  index: number;
  total: number;
  /** `priority` : première tuile seulement (LCP de la section). */
  priority: boolean;
  /** Apparition au défilement — posée par la piste, une seule fois. */
  revealed: boolean;
}) {
  const { t, locale } = useI18n();
  const labels = specLabels(locale);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [measured, setMeasured] = useState<{ src: string; dims: ImageDimensions } | null>(null);
  const href = `/vehicules/${vehicleSlug(vehicle)}`;
  const name = `${vehicle.brand} ${vehicle.model}`;
  const imageUrl = vehicle.imageUrl;
  const hasPhoto = !!imageUrl && failedSrc !== imageUrl;
  const measuredDims = measured && measured.src === imageUrl ? measured.dims : null;
  const photoMeta = resolveVehiclePhotoMeta(vehicle, measuredDims);
  const photoSrc = photoMeta.staticImage ?? imageUrl ?? "";
  const mainSizes = buildFleetTileSizes(photoMeta.isLandscape, photoMeta.width);
  const alt = vehicleAlt(vehicle, locale);
  const specs = buildVehicleSpecs(vehicle, labels);
  const price = vehicle.category.basePriceDay;

  const handleImageLoad = useCallback(
    (event: SyntheticEvent<HTMLImageElement>) => {
      if (!imageUrl || (photoMeta.width && photoMeta.height)) return;
      const { naturalWidth, naturalHeight } = event.currentTarget;
      if (naturalWidth > 0 && naturalHeight > 0) {
        setMeasured({
          src: imageUrl,
          dims: { width: naturalWidth, height: naturalHeight },
        });
      }
    },
    [imageUrl, photoMeta.height, photoMeta.width],
  );

  return (
    <article
      className="fleet-tile reveal reveal--card"
      data-fleet-tile=""
      data-visible={revealed ? "true" : "false"}
      /* Cascade de 60 ms : posée en `--d`, le délai du système `reveal`
         du site (une seule animation, jouée une seule fois). */
      style={{ "--d": `${index * TILE_REVEAL_STEP}ms` } as CSSProperties}
      role="group"
      aria-roledescription={t.a11y.slide}
      aria-label={slideLabel(t, index, total)}
    >
      <Link
        href={href}
        className="fleet-tile__link"
        aria-label={`${name} — ${
          typeof price === "number" && Number.isFinite(price) && price > 0
            ? `${formatMAD(price, locale)} ${t.home.fleetCardPerDay}`
            : labels.category(vehicle.category.name)
        }`}
      >
        {hasPhoto && photoMeta.isLandscape ? (
          <>
            <div className="fleet-tile__backdrop" aria-hidden="true">
              <Image
                src={photoSrc}
                alt=""
                fill
                sizes="64px"
                quality={20}
                loading={priority ? "eager" : "lazy"}
                decoding="async"
                className="fleet-tile__backdrop-img object-cover blur-2xl brightness-[0.6] scale-125"
              />
            </div>
            <div className="fleet-tile__media fleet-tile__media--landscape">
              <div
                className="fleet-tile__photo-box"
                style={
                  photoMeta.width && photoMeta.height
                    ? {
                        maxWidth: `${photoMeta.width}px`,
                        maxHeight: `${photoMeta.height}px`,
                      }
                    : undefined
                }
              >
                <Image
                  src={photoSrc}
                  alt={alt}
                  fill
                  sizes={mainSizes}
                  quality={85}
                  priority={priority}
                  loading={priority ? undefined : "lazy"}
                  fetchPriority={priority ? "high" : undefined}
                  className="fleet-tile__img fleet-tile__img--contain object-contain object-top"
                  onLoad={handleImageLoad}
                  onError={() => {
                    if (imageUrl) setFailedSrc(imageUrl);
                  }}
                />
              </div>
            </div>
          </>
        ) : (
          <div className="fleet-tile__media">
            {hasPhoto ? (
              <Image
                src={photoSrc}
                alt={alt}
                fill
                sizes={mainSizes}
                quality={85}
                priority={priority}
                loading={priority ? undefined : "lazy"}
                fetchPriority={priority ? "high" : undefined}
                className="fleet-tile__img"
                onLoad={handleImageLoad}
                onError={() => {
                  if (imageUrl) setFailedSrc(imageUrl);
                }}
              />
            ) : (
              /* Photo absente ou cassée : la tuile de repli partagée du site. */
              <VehicleImage
                vehicle={{ ...vehicle, imageUrl: null }}
                className="absolute inset-0 h-full w-full"
              />
            )}
          </div>
        )}

        {/* Voile sombre du bas : lisibilité du texte sur n'importe quelle photo. */}
        <div className="fleet-tile__shade" aria-hidden="true" />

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
  const [active, setActive] = useState(0);
  /** Bords du rail, lus sur la POSITION de défilement (jamais sur
   *  l'index actif : sur grand écran, la dernière tuile n'est jamais
   *  celle de l'amorce). */
  const [edges, setEdges] = useState({ start: true, end: false });
  /** Apparition des tuiles : UNE fois, quand la piste entre à l'écran. */
  const [revealed, setRevealed] = useState(false);
  const count = vehicles.length;
  /** Sens de la course du segment d'indicateur (RTL : inversé). */
  const rtl = dir === "rtl";
  /** Index courant hors rendu React : deux appuis rapides sur « suivant »
   *  avancent de deux tuiles (l'observer confirme ensuite la position). */
  const activeRef = useRef(0);

  /**
   * Amène la tuile `index` à l'amorce de la piste — défilement STRICTEMENT
   * HORIZONTAL, confiné au conteneur (`scrollBy` sur la piste seule : la
   * page ne bouge jamais). Le décalage est mesuré sur les rectangles, donc
   * juste en LTR comme en RTL (le bord suivi s'inverse avec la direction).
   */
  const bringToEdge = useCallback((index: number, behavior: ScrollBehavior = "smooth") => {
    const track = trackRef.current;
    if (!track) return;
    const tile = track.querySelectorAll<HTMLElement>("[data-fleet-tile]")[index];
    if (!tile) return;
    const motion: ScrollBehavior = prefersReducedMotion() ? "auto" : behavior;
    const style = getComputedStyle(track);
    const isRtl = style.direction === "rtl";
    const padStart = parseFloat(style.scrollPaddingInlineStart) || 0;
    const trackRect = track.getBoundingClientRect();
    const tileRect = tile.getBoundingClientRect();
    const delta = isRtl
      ? tileRect.right - (trackRect.right - padStart)
      : tileRect.left - (trackRect.left + padStart);
    if (Math.abs(delta) < 0.5) return; /* déjà à l'amorce : rien à faire */
    track.scrollBy({ left: delta, behavior: motion });
  }, []);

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
   * TUILE ACTIVE + BORDS — IntersectionObserver (racine = la piste).
   * Aucun écouteur `scroll` : la piste fait foi, l'observer ne se
   * réveille que quand la surface d'une tuile change. La tuile la plus
   * découverte l'emporte ; à égalité, la plus à l'amorce (index le plus
   * petit) — stable en LTR comme en RTL.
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
      const maxScroll = track.scrollWidth - track.clientWidth;
      const start = Math.abs(track.scrollLeft) <= 1;
      const end = maxScroll <= 1 || Math.abs(track.scrollLeft) >= maxScroll - 1;
      /* Au bout du rail, la dernière tuile fait foi : sur grand écran, les
         trois dernières sont pleinement visibles et le compteur doit lire
         « 07 / 07 », pas « 05 / 07 ». */
      const next = end && maxScroll > 1 ? tiles.length - 1 : best;
      activeRef.current = next;
      setActive(next);
      setEdges((prev) => (prev.start === start && prev.end === end ? prev : { start, end }));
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
       l'observer, mais les bords (`scrollLeft`) doivent l'être aussi.
       Écouteurs de fenêtre, jamais de `scroll`. */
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
  }, [count]);

  /** Va à la tuile `index` (bornée) et la pose à l'amorce de la piste. */
  const goTo = useCallback(
    (index: number) => {
      const target = Math.min(Math.max(index, 0), Math.max(count - 1, 0));
      activeRef.current = target;
      bringToEdge(target);
    },
    [bringToEdge, count],
  );

  /** Une tuile à la fois, dans le sens demandé. */
  const step = useCallback(
    (delta: number) => goTo(activeRef.current + delta),
    [goTo],
  );

  /* Clavier : ← / → suivent le sens de lecture (inversé en RTL),
     Home / End aux deux bouts. */
  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowLeft") step(rtl ? 1 : -1);
    else if (event.key === "ArrowRight") step(rtl ? -1 : 1);
    else if (event.key === "Home") goTo(0);
    else if (event.key === "End") goTo(count - 1);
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
            {vehicles.map((vehicle, index) => (
              <FleetTile
                key={vehicle.id}
                vehicle={vehicle}
                index={index}
                total={count}
                priority={index === 0}
                revealed={revealed}
              />
            ))}
          </div>
        </div>
      </div>

      {/* UN SEUL repère : trait fin + segment (tuile active) + « 02 / 07 ».
          Les flèches rondes l'entourent et n'apparaissent qu'au desktop. */}
      <div className="fleet-nav">
        <button
          type="button"
          className="fleet-nav__arrow fleet-nav__arrow--prev"
          aria-label={t.home.fleetPrev}
          disabled={edges.start}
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
          disabled={edges.end}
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
