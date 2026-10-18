"use client";

import {
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Fuel, Gauge, Users } from "lucide-react";
import { useI18n } from "@/components/site/i18n-provider";
import { VehicleImage, specLabels, vehicleAlt } from "@/components/site/vehicle-card";
import { fill, type Dictionary } from "@/lib/messages";
import { vehicleSlug } from "@/lib/utils";
import { isVehicleBookable } from "@/lib/vehicle-status";
import { formatNumber } from "@/lib/format";
import type { PublicVehicle } from "@/lib/types";

/* ============================================================
   CARROUSEL « NOTRE FLOTTE » À FOCUS CENTRAL
   ------------------------------------------------------------
   Le véhicule actif est au centre, en grand ; ses voisins sont
   réduits, estompés, à moitié visibles. PRÉSENTATION ET
   INTERACTIONS SEULEMENT : les données des véhicules, les prix,
   les traductions et la destination du bouton « Réserver »
   (`/vehicules/[slug]`, la fiche du véhicule) sont inchangés.

   · piste : défilement horizontal NATIF + scroll-snap (le geste
     reste la commande première, aucun carrousel JS) ;
   · état : la slide la plus proche du centre reçoit
     `data-state="active|near|far"` — le défilement fait foi,
     jamais un compteur parallèle ;
   · position de départ : INITIAL_INDEX (2e véhicule), posée AVANT
     le premier rendu visible (useLayoutEffect) ;
   · RTL : sens de défilement, flèches et chevrons inversés.

   Aucun `scrollIntoView` ici : il ferait défiler la page
   verticalement et déplacerait le focus. Tout se joue en
   `scrollTo` / `scrollBy` sur la piste seule.
   ============================================================ */

/** Slide centrée au chargement (index base 0). Bornée à la dernière. */
export const INITIAL_INDEX = 1;
/** Au-delà de ce nombre de véhicules, les pastilles cèdent la place à une ligne de progression. */
export const MAX_DOTS = 8;

/**
 * `useLayoutEffect` côté client : le positionnement initial se fait AVANT
 * le premier rendu visible (aucun saut perceptible). `useEffect` côté
 * serveur : React n'y peint rien, et cela évite l'avertissement
 * « useLayoutEffect does nothing on the server » dans la console SSR.
 */
const useBeforeFirstPaint = typeof window === "undefined" ? useEffect : useLayoutEffect;

/* Cadrage d'une photo de flotte dans la fenêtre portrait 3:4 de la slide.
 *  Champ « focal » : `'x% y%'`, appliqué tel quel en `object-position` — le
 *  cadrage est recalculé par le navigateur à chaque largeur, aucun calcul ici.
 *
 *  Clé « Marque Modèle » normalisée (minuscules, espaces multiples réduits,
 *  accents retirés) : les libellés de la base portent des espaces parasites
 *  (« PEUGEOT  208 », « Tucson  ») qu'une comparaison stricte manquerait.
 *
 *  Valeurs réglées sur les PHOTOS RÉELLES de la flotte (clichés paysage,
 *  1536×1024 / 1448×1086) : une photo paysage dans une fenêtre 3:4 est
 *  rognée en LARGEUR (~45 % visible au mobile), jamais en hauteur — seul x%
 *  déplace donc réellement le cadrage (y% cale l'horizon). Chaque valeur
 *  garde l'AVANT DU VÉHICULE entier, centré, avec de l'air autour :
 *    · 34-40 % : véhicule en trois-quarts avant ouvert sur la gauche ;
 *    · 62 %     : avant droit (Peugeot 208) ramené au centre de la fenêtre.
 *
 *  Deux cas à connaître (détaillés dans
 *  docs/carrousel-focus-retouches/RAPPORT.md) :
 *    · Peugeot 208 : DEUX clichés cohabitent (une face avant, un trois-quarts
 *      plus serré) — 62 % 55 % garde l'avant ET la plaque entiers sur les deux ;
 *    · Peugeot 308 : le cliché de la flotte est un PROFIL COMPLET, de bout en
 *      bout ; en fenêtre 3:4 aucun cadrage ne peut le montrer entier sans
 *      écraser l'image. 34 % 55 % montre la moitié avant (roue et capot) —
 *      un cliché de trois-quarts serait nécessaire pour un cadrage idéal.
 *
 *  Repli : 50 % 62 % (centre, un peu bas) pour un véhicule absent de la table.
 */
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

type SlideState = "active" | "near" | "far";

function stateOf(index: number, active: number): SlideState {
  if (index === active) return "active";
  return Math.abs(index - active) === 1 ? "near" : "far";
}

/* Libellés ARIA programmatiques (« 2 sur 7 », « Véhicule 3 ») : comme le
   carrousel de témoignages (testimonials-carousel.tsx), ce sont des
   nombres et des rôles, pas du contenu éditorial — aucune clé du
   dictionnaire de traduction n'est créée ni modifiée. */
function slideLabel(t: Dictionary, index: number, total: number): string {
  return fill(t.a11y.slideN, { n: index + 1, total });
}
function dotLabel(t: Dictionary, index: number): string {
  return fill(t.a11y.vehicleN, { n: index + 1 });
}

type VehicleSpecItem = {
  key: "trans" | "seats" | "fuel";
  Icon: typeof Gauge;
  label: string;
};

/**
 * Caractéristiques d'un véhicule dans l'ordre transmission · places · carburant,
 * traduites via `specLabels(locale)`. Si une donnée est absente ou vide, elle est
 * omise afin de ne jamais afficher de pastille vide.
 */
function buildVehicleSpecs(
  vehicle: Pick<PublicVehicle, "transmission" | "seats" | "fuelType">,
  labels: ReturnType<typeof specLabels>,
): VehicleSpecItem[] {
  const items: VehicleSpecItem[] = [];
  const transRaw = typeof vehicle.transmission === "string" ? vehicle.transmission.trim() : "";
  if (transRaw) {
    const transLabel = labels.trans(transRaw).trim();
    if (transLabel) items.push({ key: "trans", Icon: Gauge, label: transLabel });
  }
  const seatsCount =
    typeof vehicle.seats === "number" && Number.isFinite(vehicle.seats) && vehicle.seats > 0
      ? vehicle.seats
      : 0;
  if (seatsCount > 0) {
    const seatsLabel = labels.seats(seatsCount).trim();
    if (seatsLabel) items.push({ key: "seats", Icon: Users, label: seatsLabel });
  }
  const fuelRaw = typeof vehicle.fuelType === "string" ? vehicle.fuelType.trim() : "";
  if (fuelRaw) {
    const fuelLabel = labels.fuel(fuelRaw).trim();
    if (fuelLabel) items.push({ key: "fuel", Icon: Fuel, label: fuelLabel });
  }
  return items;
}

const FleetSlide = memo(function FleetSlide({
  vehicle,
  index,
  total,
  state,
  priority,
  onCenter,
}: {
  vehicle: PublicVehicle;
  index: number;
  total: number;
  state: SlideState;
  /** `fetchpriority="high"` + préchargement : la slide de l'affichage principal. */
  priority: boolean;
  onCenter: (index: number) => void;
}) {
  const { t, locale } = useI18n();
  const labels = specLabels(locale);
  const [failed, setFailed] = useState(false);
  const isActive = state === "active";
  const href = `/vehicules/${vehicleSlug(vehicle)}`;
  const hasPhoto = !!vehicle.imageUrl && !failed;
  const specs = buildVehicleSpecs(vehicle, labels);

  return (
    <article
      className="fleet-slide"
      data-state={state}
      role="group"
      aria-roledescription={t.a11y.slide}
      aria-label={slideLabel(t, index, total)}
      onClick={() => {
        /* Toucher une slide voisine la ramène au centre — sans ouvrir
           de lien (le seul lien cliquable d'une voisine est masqué). */
        if (!isActive) onCenter(index);
      }}
    >
      <div className="fleet-slide__media">
        {hasPhoto ? (
          <Image
            src={vehicle.imageUrl!}
            alt={vehicleAlt(vehicle, locale)}
            width={480}
            height={640}
            sizes="(max-width: 899px) 58vw, 380px"
            quality={74}
            /* Les trois premières slides sont à l'écran au chargement
               (la 1re en voisine) : eager ; la 2e porte l'affichage
               principal (fetchpriority high). Le reste en lazy. */
            loading={index < 3 ? "eager" : "lazy"}
            priority={priority}
            fetchPriority={priority ? "high" : undefined}
            style={{ objectPosition: objectPositionFor(vehicle) }}
            className="fleet-slide__img"
            onError={() => setFailed(true)}
          />
        ) : (
          /* Photo absente ou cassée : la tuile de repli partagée du site. */
          <VehicleImage
            vehicle={{ ...vehicle, imageUrl: null }}
            className="absolute inset-0 h-full w-full"
          />
        )}
        {/* Dégradé de lisibilité : noir 55 % → transparent, sur 55 % de la hauteur. */}
        <span className="fleet-slide__scrim" aria-hidden="true" />
        {/* Toute la photo reste cliquable vers la fiche (comportement des
            cartes actuel) — mais JAMAIS un arrêt de tabulation de plus :
            le libellé accessible vit sur le bouton « Réserver ». Hors
            slide active : inerte (pointer-events: none). */}
        <Link className="fleet-slide__hit" href={href} tabIndex={-1} aria-hidden="true" />
        <div className="fleet-slide__caption">
          <span className="fleet-slide__brand">{vehicle.brand}</span>
          <span className="fleet-slide__model">{vehicle.model}</span>
        </div>
        {specs.length > 0 ? (
          <ul className="fleet-slide__card-specs" lang={labels.lang} aria-label={t.a11y.specs}>
            {specs.map(({ key, Icon, label }) => (
              <li key={key} className="fleet-slide__card-spec-pill">
                <Icon
                  className="fleet-slide__card-spec-icon"
                  size={13}
                  strokeWidth={2.2}
                  aria-hidden="true"
                />
                <span className="fleet-slide__card-spec-label">{label}</span>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </article>
  );
});

export function FleetFocusCarousel({ vehicles }: { vehicles: PublicVehicle[] }) {
  const { t, dir, locale } = useI18n();
  const labels = specLabels(locale);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [active, setActive] = useState(0);
  /** Positionnement initial fait (avant : piste masquée, aucun saut visible). */
  const [ready, setReady] = useState(false);
  const activeRef = useRef(0);
  const bootstrapped = useRef(false);
  const count = vehicles.length;

  /** Index de la slide la plus proche du centre de la piste — mesuré sur
   *  les rectangles, donc juste en LTR comme en RTL. */
  const nearestIndex = useCallback((): number => {
    const track = trackRef.current;
    if (!track || track.children.length === 0) return 0;
    const rect = track.getBoundingClientRect();
    const center = rect.left + rect.width / 2;
    let best = 0;
    let bestDelta = Number.POSITIVE_INFINITY;
    Array.prototype.forEach.call(track.children, (child: HTMLElement, index: number) => {
      const childRect = child.getBoundingClientRect();
      const delta = Math.abs(childRect.left + childRect.width / 2 - center);
      if (delta < bestDelta) {
        bestDelta = delta;
        best = index;
      }
    });
    return best;
  }, []);

  /**
   * Amène la slide `index` au centre de la piste — défilement STRICTEMENT
   * horizontal, confiné à la piste.
   *
   * LTR : la formule attendue, `offsetLeft` recentré. RTL : `scrollLeft`
   * y est orienté à l'inverse (0 à droite, négatif vers la gauche) et
   * `offsetLeft` seul donnerait le mauvais signe — le décalage est alors
   * mesuré sur les rectangles et joué en `scrollBy`.
   */
  const centerOn = useCallback(
    (index: number, behavior: ScrollBehavior = "smooth") => {
      const track = trackRef.current;
      if (!track) return;
      const slide = track.children[index] as HTMLElement | undefined;
      if (!slide) return;
      const motion: ScrollBehavior = prefersReducedMotion() ? "auto" : behavior;
      const rtl = getComputedStyle(track).direction === "rtl";
      if (rtl) {
        const trackRect = track.getBoundingClientRect();
        const slideRect = slide.getBoundingClientRect();
        const delta =
          slideRect.left + slideRect.width / 2 - (trackRect.left + trackRect.width / 2);
        if (Math.abs(delta) < 0.5) return;
        track.scrollBy({ left: delta, behavior: motion });
        return;
      }
      track.scrollTo({
        left: slide.offsetLeft - (track.clientWidth - slide.offsetWidth) / 2,
        behavior: motion,
      });
    },
    [],
  );

  /** Position initiale : INITIAL_INDEX (borné), posé AVANT le premier
   *  rendu visible ; ensuite (changement de langue, de flotte) on garde
   *  la slide active centrée, sans jamais revenir au départ. */
  useBeforeFirstPaint(() => {
    const track = trackRef.current;
    if (!track || count === 0) return;
    const wanted = bootstrapped.current
      ? activeRef.current
      : Math.min(INITIAL_INDEX, Math.max(count - 1, 0));
    const target = Math.min(Math.max(wanted, 0), count - 1);
    centerOn(target, "instant");
    activeRef.current = target;
    setActive(target);
    bootstrapped.current = true;
    setReady(true);
  }, [count, dir, centerOn]);

  /** La piste fait foi : suivi passif du défilement, un calcul par frame. */
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const index = nearestIndex();
        if (index !== activeRef.current) {
          activeRef.current = index;
          setActive(index);
        }
      });
    };
    track.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      track.removeEventListener("scroll", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [nearestIndex, count]);

  /** Redimensionnement, rotation : la slide active reste centrée.
   *  (Événements de FENÊTRE, délibérément : un ResizeObserver se
   *  déclencherait aussi sur un simple changement de hauteur — chargement
   *  d'une police, apparition d'un texte — et viendrait tirailler un
   *  défilement en cours.) */
  useEffect(() => {
    let frame = 0;
    const recenter = () => {
      /* Index d'AVANT le redimensionnement : le navigateur conserve un
         scrollLeft qui, dans la nouvelle géométrie, ne centre plus la même
         slide — et il émet un événement de défilement sur cette position
         héritée. On laisse donc passer la frame (position + événement
         réglés), puis on réaffirme l'index voulu et on le recentre. */
      const target = activeRef.current;
      if (frame) window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        activeRef.current = target;
        setActive(target);
        centerOn(target, "instant");
      });
    };
    window.addEventListener("resize", recenter);
    window.addEventListener("orientationchange", recenter);
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", recenter);
      window.removeEventListener("orientationchange", recenter);
    };
  }, [centerOn]);

  const step = useCallback(
    (delta: number) => {
      const target = Math.min(Math.max(nearestIndex() + delta, 0), count - 1);
      centerOn(target);
    },
    [centerOn, count, nearestIndex],
  );

  /* Clavier : ← / → suivent le sens de lecture (inversé en RTL),
     Home / End aux deux bouts. */
  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowLeft") step(dir === "rtl" ? 1 : -1);
    else if (event.key === "ArrowRight") step(dir === "rtl" ? -1 : 1);
    else if (event.key === "Home") centerOn(0);
    else if (event.key === "End") centerOn(count - 1);
    else return;
    event.preventDefault();
  };

  const atStart = active === 0;
  const atEnd = active === count - 1;
  const activeVehicle = vehicles[active];

  return (
    <div className="fleet-focus">
      {/* En-tête de piste : libellé à l'amorce, compteur au bout, filet
          d'1 px — il remplace la fine barre de progression d'origine. */}
      <div className="fleet-rail-head">
        <p className="fleet-rail-head__label">{t.home.vehiclesEyebrow}</p>
        <p className="fleet-rail-head__count tnum" dir="ltr">
          <span className="fleet-rail-head__now">{pad(Math.min(active + 1, count))}</span>
          <span className="fleet-rail-head__sep" aria-hidden="true">
            /
          </span>
          <span className="fleet-rail-head__total">{pad(count)}</span>
        </p>
      </div>

      <div className="fleet-rail-wrap">
        <div
          className="fleet-region"
          role="region"
          aria-roledescription={t.a11y.carousel}
          aria-label={t.home.vehiclesPhotoTitle}
          tabIndex={0}
          onKeyDown={onKeyDown}
        >
          <div className="fleet-rail" ref={trackRef} data-ready={ready}>
            {vehicles.map((vehicle, index) => (
              <FleetSlide
                key={vehicle.id}
                vehicle={vehicle}
                index={index}
                total={count}
                state={stateOf(index, active)}
                priority={index === Math.min(INITIAL_INDEX, Math.max(count - 1, 0))}
                onCenter={centerOn}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Bloc d'infos du véhicule actif — pleine largeur du conteneur de
          la section (plus limitée à la carte), centré : 3 pastilles de
          caractéristiques sur une seule ligne, prix à gauche + bouton
          « Réserver » à droite sur la même ligne, puis la réassurance
          discrète. */}
      {activeVehicle ? (
        <div className="fleet-slide__info">
          {(() => {
            const activeSpecs = buildVehicleSpecs(activeVehicle, labels);
            return activeSpecs.length > 0 ? (
              <p className="fleet-slide__specs" lang={labels.lang}>
                {activeSpecs.map(({ key, Icon, label }) => (
                  <span key={key} className="fleet-slide__spec-pill">
                    <Icon className="fleet-slide__spec-icon" size={14} strokeWidth={2.2} aria-hidden="true" />
                    {label}
                  </span>
                ))}
              </p>
            ) : null;
          })()}
          <div className="fleet-slide__buy">
            <p className="fleet-slide__price">
              <span className="fleet-slide__price-value tnum">
                {formatNumber(activeVehicle.category.basePriceDay, locale)}
              </span>
              <span className="fleet-slide__price-unit">
                {t.common.mad} {t.home.fleetCardPerDay}
              </span>
            </p>
            <Link className="fleet-slide__cta" href={`/vehicules/${vehicleSlug(activeVehicle)}`}>
              {isVehicleBookable(activeVehicle.status) ? t.common.reserve : t.common.seeDetails}
            </Link>
          </div>
          <p className="fleet-slide__reassure">{t.home.fleetReassurance}</p>
        </div>
      ) : null}

      {/* Flèches + pastilles, sur la même ligne (« ‹ ●●●●●●● › ») :
          les flèches ne chevauchent plus les cartes voisines. */}
      <div className="fleet-rail-nav">
        <button
          type="button"
          className="fleet-rail-arrow fleet-rail-arrow--prev"
          aria-label={t.home.fleetPrev}
          disabled={atStart}
          onClick={() => step(-1)}
        >
          <ChevronLeft className="rtl-flip" strokeWidth={2.4} aria-hidden="true" />
        </button>
        {count <= MAX_DOTS ? (
          <div className="fleet-rail-dots">
            {vehicles.map((vehicle, index) => (
              <button
                key={vehicle.id}
                type="button"
                className="fleet-rail-dot"
                data-active={index === active}
                aria-current={index === active ? "true" : undefined}
                aria-label={dotLabel(t, index)}
                onClick={() => centerOn(index)}
              >
                <span className="fleet-rail-dot__pill" aria-hidden="true" />
              </button>
            ))}
          </div>
        ) : (
          <div className="fleet-rail-progress" aria-hidden="true">
            <span
              className="fleet-rail-progress__fill"
              style={{ width: `${count > 1 ? (active / (count - 1)) * 100 : 100}%` }}
            />
          </div>
        )}
        <button
          type="button"
          className="fleet-rail-arrow fleet-rail-arrow--next"
          aria-label={t.home.fleetNext}
          disabled={atEnd}
          onClick={() => step(1)}
        >
          <ChevronRight className="rtl-flip" strokeWidth={2.4} aria-hidden="true" />
        </button>
      </div>

      {/* Annonce discrète du véhicule actif. */}
      <p className="fleet-rail-live" aria-live="polite">
        {activeVehicle ? `${activeVehicle.brand} ${activeVehicle.model}` : ""}
      </p>
    </div>
  );
}
