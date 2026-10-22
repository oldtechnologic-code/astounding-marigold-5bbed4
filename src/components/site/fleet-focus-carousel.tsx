"use client";

import {
  Fragment,
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Fuel, Gauge, Users } from "lucide-react";
import { useI18n } from "@/components/site/i18n-provider";
import { Reveal } from "@/components/site/reveal";
import { VehicleImage, specLabels, vehicleAlt } from "@/components/site/vehicle-card";
import { fill, type Dictionary } from "@/lib/messages";
import { vehicleSlug } from "@/lib/utils";
import { isVehicleBookable } from "@/lib/vehicle-status";
import { formatMAD } from "@/lib/format";
import { PriceTag } from "@/components/site/price-tag";
import type { PublicVehicle } from "@/lib/types";

/* ============================================================
   « NOTRE SÉLECTION » — rail de CARTES PRODUIT
   ------------------------------------------------------------
   Chaque carte est une carte produit complète et de MÊME taille :
   photo 4/3 en haut (badge de catégorie seul dessus), puis un pied
   blanc — titre display, caractéristiques sur une ligne, prix
   (`PriceTag`, même étiquette que la page résultats) à gauche et
   « Réserver » doré compact à droite. Toute la carte mène à la
   fiche du véhicule (lien étiré) ; le bouton garde sa propre
   action. Aucun prix ni bloc d'infos sous la piste.

   PRÉSENTATION ET INTERACTIONS SEULEMENT : les données des
   véhicules, les prix, les traductions et la destination du
   bouton « Réserver » (`/vehicules/[slug]`, la fiche du véhicule)
   sont inchangés.

   · piste : défilement horizontal NATIF + scroll-snap
     (`x mandatory`, `align: start`) — le geste reste la commande
     première, aucun carrousel JS ;
   · état : la slide la plus proche de l'amorce de la piste est
     l'active — le défilement fait foi, jamais un compteur
     parallèle ;
   · commandes : DEUX flèches rondes dans l'en-tête (visibles à
     partir de 768 px, au bout de la rangée du titre, à droite en
     LTR / à gauche en RTL) ; sur mobile, un indicateur discret
     sous la piste (trait gris + segment, compteur « 02 / 07 »).
     Le rail n'est pas infini : les flèches sont désactivées aux
     extrémités ;
   · RTL : sens de défilement, flèches et indicateur inversés.

   AUCUN `scrollIntoView` : positionner une carte passe
   uniquement par le scroll HORIZONTAL de la piste
   (`scrollBy` mesuré sur les rectangles) — la page ne défile
   jamais verticalement au chargement, et le focus ne se
   déplace pas.
   ============================================================ */

/**
 * `useLayoutEffect` côté client : le positionnement initial se fait AVANT
 * le premier rendu visible (aucun saut perceptible). `useEffect` côté
 * serveur : React n'y peint rien, et cela évite l'avertissement
 * « useLayoutEffect does nothing on the server » dans la console SSR.
 */
const useBeforeFirstPaint = typeof window === "undefined" ? useEffect : useLayoutEffect;

/* Cadrage d'une photo de flotte — réglages conservés pour les
   sections voisines (la roue showroom les réutilise). Les cartes
   de CE rail utilisent, elles, le cadrage fixe « center 60 % »
   demandé par la refonte produit. */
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

/** Cadrage des cartes produit : la voiture entièrement visible. */
const CARD_OBJECT_POSITION = "center 45%";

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
   comme le carrousel de témoignages (testimonials-carousel.tsx), ce sont
   des nombres et des rôles, pas du contenu éditorial. `vehicleNOf`
   (a11y) est la seule clé ajoutée pour l'indicateur : elle porte
   l'annonce traduite du numéro courant, FR / AR / EN. */
function slideLabel(t: Dictionary, index: number, total: number): string {
  return fill(t.a11y.slideN, { n: index + 1, total });
}
function progressLabel(t: Dictionary, index: number, total: number): string {
  return fill(t.a11y.vehicleNOf, { n: index + 1, total });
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
  priority,
}: {
  vehicle: PublicVehicle;
  index: number;
  total: number;
  /** `fetchpriority="high"` + préchargement : les premières cartes visibles. */
  priority: boolean;
}) {
  const { t, locale } = useI18n();
  const labels = specLabels(locale);
  const [failed, setFailed] = useState(false);
  const href = `/vehicules/${vehicleSlug(vehicle)}`;
  const name = `${vehicle.brand} ${vehicle.model}`;
  const hasPhoto = !!vehicle.imageUrl && !failed;
  const specs = buildVehicleSpecs(vehicle, labels);

  return (
    <article
      className="fleet-slide"
      role="group"
      aria-roledescription={t.a11y.slide}
      aria-label={slideLabel(t, index, total)}
    >
      <div className="fleet-slide__media">
        {hasPhoto ? (
          <Image
            src={vehicle.imageUrl!}
            alt={vehicleAlt(vehicle, locale)}
            width={480}
            height={360}
            sizes="(max-width: 767px) 76vw, 300px"
            quality={74}
            /* Les deux premières cartes sont à l'écran au chargement :
               eager ; la première porte l'affichage principal
               (fetchpriority high). Le reste en lazy. */
            loading={index < 2 ? "eager" : "lazy"}
            priority={priority}
            fetchPriority={priority ? "high" : undefined}
            /* Cadrage fixe de la refonte produit : la voiture entièrement
               visible, horizon un peu bas. */
            style={{ objectPosition: CARD_OBJECT_POSITION }}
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
        {/* Badge de catégorie — SEUL élément sur la photo (haut à
            gauche), même matière que les badges de la page flotte. */}
        <span className="fleet-card__status fleet-slide__cat">
          {labels.category(vehicle.category.name)}
        </span>
        {/* Lien étiré : toute la carte mène à la fiche, un seul arrêt de
            tabulation ; le bouton « Réserver » passe au-dessus (z-index)
            et garde sa propre action. */}
        <Link
          className="fleet-slide__hit"
          href={href}
          aria-label={`${name} — ${formatMAD(vehicle.category.basePriceDay, locale)} ${t.home.fleetCardPerDay}`}
        />
      </div>

      <div className="fleet-slide__body">
        {/* Marque en gris, taille réduite, même ligne ; modèle en display. */}
        <h3 className="fleet-slide__name">
          <span className="fleet-slide__brand">{vehicle.brand}</span>
          <span className="fleet-slide__model">{vehicle.model}</span>
        </h3>

        {/* Caractéristiques : UNE seule ligne, petites icônes, points de
            séparation ; tronqué proprement si la ligne déborde. */}
        {specs.length > 0 ? (
          <p className="fleet-slide__specs" lang={labels.lang} aria-label={t.a11y.specs}>
            {specs.map(({ key, Icon, label }, i) => (
              <Fragment key={key}>
                {i > 0 ? (
                  <span className="fleet-slide__spec-sep" aria-hidden="true">
                    ·
                  </span>
                ) : null}
                <span className="fleet-slide__spec">
                  <Icon
                    className="fleet-slide__spec-icon"
                    size={14}
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                  <span className="fleet-slide__spec-label">{label}</span>
                </span>
              </Fragment>
            ))}
          </p>
        ) : null}

        {/* Prix (étiquette partagée avec la page résultats) à gauche,
            « Réserver » doré compact à droite. */}
        <div className="fleet-slide__buy">
          <PriceTag amount={vehicle.category.basePriceDay} />
          <Link
            className="fleet-slide__cta btn-primary"
            href={href}
            aria-label={`${t.common.reserve} — ${name}`}
          >
            {isVehicleBookable(vehicle.status) ? t.common.reserve : t.common.seeDetails}
          </Link>
        </div>
      </div>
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
 * En-tête de la section « Notre sélection » : étiquette, puis une rangée
 * « H2 · commandes » (les flèches, s'il y en a, sont à droite — à gauche en
 * RTL — centrées sur le titre), puis le sous-titre (masqué sur mobile :
 * redondant avec les cartes). Les marges sont posées dans fleet-focus.css
 * (`.fleet-head`).
 */
export function FleetHead({ eyebrow, title, description, nav }: FleetHeadProps & { nav?: ReactNode }) {
  return (
    <div className="fleet-head">
      {eyebrow}
      <div className="fleet-head__row">
        <h2 className="arc-section-title fleet-head__title">{title}</h2>
        {nav}
      </div>
      <p className="fleet-section__description fleet-head__desc">{description}</p>
    </div>
  );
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
  /** Segment de l'indicateur : peint DIRECTEMENT (style), hors rendu
   *  React, pour suivre le défilement frame par frame. */
  const progressRef = useRef<HTMLSpanElement | null>(null);
  const [active, setActive] = useState(0);
  /** Bords du rail, lus sur la POSITION de défilement (jamais sur
   *  l'index actif : sur grand écran, la dernière carte n'est jamais
   *  celle de l'amorce). `end` retire aussi le fondu de la carte qui
   *  dépasse (plus rien ne dépasse). */
  const [edges, setEdges] = useState({ start: true, end: false });
  /** Positionnement initial fait (avant : piste masquée, aucun saut visible). */
  const [ready, setReady] = useState(false);
  const activeRef = useRef(0);
  const bootstrapped = useRef(false);
  const count = vehicles.length;

  /** Index de la slide la plus proche de l'AMORCE de la piste — mesuré
   *  sur les rectangles, donc juste en LTR comme en RTL (le bord suivi
   *  s'inverse avec la direction). */
  const nearestIndex = useCallback((): number => {
    const track = trackRef.current;
    if (!track || track.children.length === 0) return 0;
    const rtl = getComputedStyle(track).direction === "rtl";
    const rect = track.getBoundingClientRect();
    let best = 0;
    let bestDelta = Number.POSITIVE_INFINITY;
    Array.prototype.forEach.call(track.children, (child: HTMLElement, index: number) => {
      const childRect = child.getBoundingClientRect();
      const delta = rtl
        ? Math.abs(childRect.right - rect.right)
        : Math.abs(childRect.left - rect.left);
      if (delta < bestDelta) {
        bestDelta = delta;
        best = index;
      }
    });
    return best;
  }, []);

  /**
   * Amène la slide `index` à l'amorce de la piste — défilement STRICTEMENT
   * HORIZONTAL, confiné au conteneur : `scrollBy` sur la piste seule, la
   * page ne bouge JAMAIS (aucun `scrollIntoView`, qui faisait défiler la
   * page verticalement au montage pour amener la section dans le
   * viewport).
   *
   * Le décalage est mesuré sur les rectangles (pixels écran) entre le bord
   * d'attaque de la carte et l'amorce de la piste (gouttière déduite) :
   * `scrollBy` le rejoue tel quel dans les deux sens de lecture (le signe
   * visuel est le bon en LTR comme en RTL — vérifié au navigateur).
   */
  const bringToEdge = useCallback((index: number, behavior: ScrollBehavior = "smooth") => {
    const track = trackRef.current;
    if (!track) return;
    const slide = track.children[index] as HTMLElement | undefined;
    if (!slide) return;
    const motion: ScrollBehavior = prefersReducedMotion() ? "auto" : behavior;
    const style = getComputedStyle(track);
    const rtl = style.direction === "rtl";
    const padStart = parseFloat(style.scrollPaddingInlineStart) || 0;
    const trackRect = track.getBoundingClientRect();
    const slideRect = slide.getBoundingClientRect();
    const delta = rtl
      ? slideRect.right - (trackRect.right - padStart)
      : slideRect.left - (trackRect.left + padStart);
    if (Math.abs(delta) < 0.5) return; /* déjà à l'amorce : rien à faire */
    track.scrollBy({ left: delta, behavior: motion });
  }, []);

  /**
   * Indicateur — TEMPS RÉEL : la position du segment est lue sur
   * `scrollLeft` (jamais sur un compteur parallèle) et posée directement
   * dans le style, sans rendu React ni transition à rattraper. Le segment
   * vaut `100 / n` % de la piste (largeur posée en JSX depuis les DONNÉES)
   * et se translate de `(n - 1) × 100 %` de SA propre largeur au maximum.
   *
   * LTR : `scrollLeft` va de 0 à `scrollWidth - clientWidth`. RTL : il est
   * négatif (0 à droite) — la valeur absolue donne la même distance depuis
   * l'amorce, et le segment, ancré en `inset-inline-start`, se remplit de
   * droite à gauche. Le rail ne boucle pas : aucun ressaut possible.
   */
  const paintProgress = useCallback(() => {
    const track = trackRef.current;
    const segment = progressRef.current;
    if (!track || !segment) return;
    const total = track.children.length;
    const maxScroll = track.scrollWidth - track.clientWidth;
    if (total < 2 || maxScroll <= 0) {
      segment.style.transform = "translateX(0%)";
      return;
    }
    const ratio = Math.min(1, Math.max(0, Math.abs(track.scrollLeft) / maxScroll));
    const sign = getComputedStyle(track).direction === "rtl" ? -1 : 1;
    segment.style.transform = `translateX(${sign * ratio * (total - 1) * 100}%)`;
  }, []);

  /** Bords atteints ? (position de défilement) — piloté hors rendu React
   *  quand rien ne change, sinon un état (flèches + fondu). */
  const syncEdges = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const maxScroll = track.scrollWidth - track.clientWidth;
    const start = Math.abs(track.scrollLeft) <= 1;
    const end = maxScroll <= 0 || Math.abs(track.scrollLeft) >= maxScroll - 1;
    setEdges((prev) => (prev.start === start && prev.end === end ? prev : { start, end }));
  }, []);

  /** Position initiale : la PREMIÈRE carte à l'amorce (comportement rail
   *  produit), posée AVANT le premier rendu visible ; ensuite (changement
   *  de langue, de flotte) on garde la carte active à l'amorce, sans
   *  jamais revenir au départ. */
  useBeforeFirstPaint(() => {
    const track = trackRef.current;
    if (!track || count === 0) return;
    const wanted = bootstrapped.current
      ? activeRef.current
      : Math.min(0, Math.max(count - 1, 0));
    const target = Math.min(Math.max(wanted, 0), count - 1);
    bringToEdge(target, "instant");
    paintProgress();
    syncEdges();
    activeRef.current = target;
    setActive(target);
    bootstrapped.current = true;
    setReady(true);
  }, [count, dir, bringToEdge, paintProgress, syncEdges]);

  /** La piste fait foi : suivi passif du défilement, un calcul par frame. */
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        /* L'indicateur suit le doigt : repeinté à CHAQUE frame de
           défilement, y compris quand l'index actif ne change pas. */
        paintProgress();
        const index = nearestIndex();
        if (index !== activeRef.current) {
          activeRef.current = index;
          setActive(index);
        }
        syncEdges();
      });
    };
    track.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      track.removeEventListener("scroll", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [nearestIndex, count, paintProgress, syncEdges]);

  /** Redimensionnement, rotation : la carte active reste à l'amorce.
   *  (Événements de FENÊTRE, délibérément : un ResizeObserver se
   *  déclencherait aussi sur un simple changement de hauteur — chargement
   *  d'une police, apparition d'un texte — et viendrait tirailler un
   *  défilement en cours.) */
  useEffect(() => {
    let frame = 0;
    const recenter = () => {
      /* Index d'AVANT le redimensionnement : le navigateur conserve un
         scrollLeft qui, dans la nouvelle géométrie, ne tient plus la même
         carte à l'amorce — et il émet un événement de défilement sur cette
         position héritée. On laisse donc passer la frame (position +
         événement réglés), puis on réaffirme l'index voulu et on le
         ramène à l'amorce. */
      const target = activeRef.current;
      if (frame) window.cancelAnimationFrame(frame);
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        activeRef.current = target;
        setActive(target);
        bringToEdge(target, "instant");
        /* Nouvelle géométrie : la piste et son `scrollLeft` viennent de
           changer — le segment est repeint sur-le-champ. */
        paintProgress();
        syncEdges();
      });
    };
    window.addEventListener("resize", recenter);
    window.addEventListener("orientationchange", recenter);
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", recenter);
      window.removeEventListener("orientationchange", recenter);
    };
  }, [bringToEdge, paintProgress, syncEdges]);

  const step = useCallback(
    (delta: number) => {
      const target = Math.min(Math.max(nearestIndex() + delta, 0), count - 1);
      bringToEdge(target);
    },
    [bringToEdge, count, nearestIndex],
  );

  /* Clavier : ← / → suivent le sens de lecture (inversé en RTL),
     Home / End aux deux bouts. */
  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowLeft") step(dir === "rtl" ? 1 : -1);
    else if (event.key === "ArrowRight") step(dir === "rtl" ? -1 : 1);
    else if (event.key === "Home") bringToEdge(0);
    else if (event.key === "End") bringToEdge(count - 1);
    else return;
    event.preventDefault();
  };

  return (
    <div className="fleet-focus">
      {/* En-tête : titre et DEUX flèches rondes sur la même ligne (flèches
          à droite en LTR, à gauche en RTL), sous-titre dessous. Les
          flèches sont masquées sur mobile (le swipe suffit) — voir
          fleet-focus.css. Le compteur « 02 / 07 » vit SOUS la piste. */}
      <Reveal variant="lead">
        <FleetHead
          {...head}
          nav={
            <div className="fleet-rail-head__nav">
              <button
                type="button"
                className="fleet-rail-arrow fleet-rail-arrow--prev"
                aria-label={t.home.fleetPrev}
                disabled={edges.start}
                onClick={() => step(-1)}
              >
                <ArrowLeft className="rtl-flip" size={18} strokeWidth={1.5} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="fleet-rail-arrow fleet-rail-arrow--next"
                aria-label={t.home.fleetNext}
                disabled={edges.end}
                onClick={() => step(1)}
              >
                <ArrowRight className="rtl-flip" size={18} strokeWidth={1.5} aria-hidden="true" />
              </button>
            </div>
          }
        />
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
          <div
            className="fleet-rail"
            ref={trackRef}
            data-ready={ready}
            data-at-end={edges.end}
          >
            {vehicles.map((vehicle, index) => (
              <FleetSlide
                key={vehicle.id}
                vehicle={vehicle}
                index={index}
                total={count}
                priority={index === 0}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Indicateur discret (mobile) : trait fin gris + segment qui suit
          le défilement, compteur « 02 / 07 » gris 13 px à droite. Le
          compteur est décoratif (aria-hidden sur les nombres) ; la région
          `aria-live="polite"` annonce, elle, le libellé traduit
          (« Véhicule 2 sur 7 »). Les nombres viennent des DONNÉES
          (`count`), jamais écrits en dur. Masqué dès que les flèches
          d'en-tête apparaissent (≥ 768 px). */}
      <div className="fleet-progress">
        <span className="fleet-progress__track" aria-hidden="true">
          <span
            className="fleet-progress__segment"
            ref={progressRef}
            style={{ width: `${count > 0 ? 100 / count : 100}%` }}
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

      {/* Annonce discrète du véhicule actif. */}
      <p className="fleet-rail-live" aria-live="polite">
        {vehicles[active] ? `${vehicles[active].brand} ${vehicles[active].model}` : ""}
      </p>
    </div>
  );
}
