"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Pause, Play } from "lucide-react";
import { homeExtra } from "@/data/home-extra";
import { useI18n } from "@/components/site/i18n-provider";
import { TrackedLink } from "@/components/site/tracked-link";
import { SafeFleetImage } from "@/components/site/home/safe-fleet-image";
import { formatMAD } from "@/lib/format";
import { primaryPhoto } from "@/lib/vehicle-photos";
import { specLabels } from "@/lib/vehicle-labels";
import { isVehicleBookable } from "@/lib/vehicle-status";
import { localizedPath } from "@/lib/i18n-routing";
import { vehicleSlug } from "@/lib/utils";
import { fill } from "@/lib/messages";
import type { PublicVehicle } from "@/lib/types";

/**
 * SHOWROOM + NOTRE SÉLECTION — UNE SEULE SECTION
 * ------------------------------------------------------------
 * Avant la refonte, deux sections disaient la même chose deux fois :
 * « Notre sélection » (grille) et « Faites tourner la flotte »
 * (carrousel 3D). Elles fusionnent ici en un seul carrousel :
 *
 *   · un véhicule par catégorie, du tarif le plus élevé au plus bas —
 *     la sélection est un choix éditorial, pas un classement inventé ;
 *   · le tarif journalier TTC lu dans la flotte, et rien d'autre ;
 *   · bouton « Réserver » sur chaque panneau → la fiche du véhicule ;
 *   · flèches, compteur, pause du défilement automatique, clavier
 *     (← → Home End), arrêt au survol et au focus ;
 *   · photo du véhicule ou de son modèle, sinon panneau typographique :
 *     aucune image n'est inventée, aucune n'est empruntée à un autre
 *     modèle de la flotte.
 *
 * Le défilement automatique ne démarre qu'à l'écran, s'arrête dès la
 * première interaction et reste coupé si `prefers-reduced-motion`.
 */

const AUTOPLAY_DELAY = 6_000;

type Slide = {
  vehicle: PublicVehicle;
  /** Photo résolue : dossier du véhicule, photo gérée par la base, ou modèle. */
  photo: { url: string; width: number | null; height: number | null } | null;
};

/** Un représentant par catégorie : celui qui a une photo, sinon le premier. */
function pickSlides(vehicles: PublicVehicle[]): Slide[] {
  const available = vehicles.filter((vehicle) => isVehicleBookable(vehicle.status));
  const byCategory = new Map<string, Slide[]>();

  for (const vehicle of available) {
    const key = vehicle.category?.name?.trim() || "—";
    const list = byCategory.get(key) ?? [];
    const photo = primaryPhoto(vehicle);
    list.push({
      vehicle,
      photo: photo ? { url: photo.url, width: photo.width ?? null, height: photo.height ?? null } : null,
    });
    byCategory.set(key, list);
  }

  const representatives: Slide[] = [];
  for (const list of byCategory.values()) {
    representatives.push(list.find((entry) => entry.photo) ?? list[0]);
  }

  /* Ordre : d'abord celles dont on a une photo (la première vue du
     carrousel ne doit pas être un panneau typographique), puis du tarif
     le plus élevé au plus bas. Aucune popularité inventée. */
  return representatives.sort((a, b) => {
    if (Boolean(a.photo) !== Boolean(b.photo)) return a.photo ? -1 : 1;
    return b.vehicle.category.basePriceDay - a.vehicle.category.basePriceDay;
  });
}

export function HomeShowcase({ vehicles }: { vehicles: PublicVehicle[] }) {
  const { locale, dir, t } = useI18n();
  const copy = homeExtra[locale].showcase;
  const labels = specLabels(locale);

  const slides = useMemo(() => pickSlides(vehicles), [vehicles]);
  const total = slides.length;

  /* Journalise les véhicules sans aucune photo résoluble : le panneau
     typographique s'affiche, mais l'absence ne doit plus passer inaperçue. */
  useEffect(() => {
    for (const slide of slides) {
      if (!slide.photo) {
        console.error(
          `[showroom ${slide.vehicle.brand} ${slide.vehicle.model}] aucune photo résolue (ni dossier, ni base, ni modèle).`,
        );
      }
    }
  }, [slides]);

  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [autoPaused, setAutoPaused] = useState(false);
  const [inView, setInView] = useState(false);
  const rootRef = useRef<HTMLElement | null>(null);
  const liveRef = useRef<HTMLParagraphElement | null>(null);

  const go = useCallback(
    (next: number) => {
      if (total === 0) return;
      setIndex(((next % total) + total) % total);
    },
    [total],
  );

  const prev = () => {
    setAutoPaused(true);
    go(index - 1);
  };
  const next = () => {
    setAutoPaused(true);
    go(index + 1);
  };

  /* Rotation automatique : seulement à l'écran, jamais en mouvement réduit,
     jamais après une interaction, jamais au survol ou au focus. */
  useEffect(() => {
    if (total < 2) return;
    const root = rootRef.current;
    if (!root || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver(
      (entries) => setInView(entries.some((entry) => entry.isIntersecting)),
      { threshold: 0.35 },
    );
    io.observe(root);
    return () => io.disconnect();
  }, [total]);

  useEffect(() => {
    if (total < 2 || paused || autoPaused || !inView) return;
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setTimeout(() => go(index + 1), AUTOPLAY_DELAY);
    return () => window.clearTimeout(timer);
  }, [autoPaused, go, inView, index, paused, total]);

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const back = dir === "rtl" ? "ArrowRight" : "ArrowLeft";
    const forward = dir === "rtl" ? "ArrowLeft" : "ArrowRight";
    if (event.key === back) {
      event.preventDefault();
      prev();
    } else if (event.key === forward) {
      event.preventDefault();
      next();
    } else if (event.key === "Home") {
      event.preventDefault();
      setAutoPaused(true);
      go(0);
    } else if (event.key === "End") {
      event.preventDefault();
      setAutoPaused(true);
      go(total - 1);
    }
  };

  if (total === 0) return null;

  return (
    <section
      ref={rootRef}
      id="flotte"
      className="hm-show"
      aria-labelledby="home-showcase-title"
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
    >
      <div className="hm-show__inner">
        <div className="hm-show__top">
          <div className="hm-head">
            <p className="hm-head__label">{copy.label}</p>
            <h2 id="home-showcase-title" className="hm-head__title">
              {copy.title}
            </h2>
            <p className="hm-head__desc">{copy.desc}</p>
          </div>

          <div className="hm-show__nav">
            <span className="hm-show__counter" aria-hidden="true">
              {fill(copy.counter, { n: String(index + 1), total: String(total) })}
            </span>
            <button
              type="button"
              className="hm-show__arrow"
              onClick={prev}
              aria-label={copy.prev}
              aria-controls="home-showcase-track"
            >
              <ArrowLeft className="rtl-flip" size={17} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="hm-show__arrow"
              onClick={next}
              aria-label={copy.next}
              aria-controls="home-showcase-track"
            >
              <ArrowRight className="rtl-flip" size={17} aria-hidden="true" />
            </button>
            {total > 1 ? (
              <button
                type="button"
                className="hm-show__arrow hm-show__arrow--play"
                onClick={() => {
                  setAutoPaused((value) => !value);
                }}
                aria-label={autoPaused ? t.showroom.play : t.showroom.pause}
                aria-pressed={!autoPaused}
              >
                {autoPaused ? (
                  <Play size={15} aria-hidden="true" />
                ) : (
                  <Pause size={15} aria-hidden="true" />
                )}
              </button>
            ) : null}
          </div>
        </div>

        <div
          id="home-showcase-track"
          className="hm-show__track"
          role="group"
          aria-roledescription="carousel"
          aria-label={copy.groupLabel}
          tabIndex={0}
          onKeyDown={onKeyDown}
          onFocus={() => setPaused(true)}
          onBlur={() => setPaused(false)}
        >
          {slides.map(({ vehicle, photo }, itemIndex) => {
            const name = `${vehicle.brand} ${vehicle.model}`;
            const meta = [
              labels.category(vehicle.category.name),
              vehicle.transmission ? labels.trans(vehicle.transmission) : "",
              labels.seats(vehicle.seats),
            ]
              .filter(Boolean)
              .join(" · ");
            const isActive = itemIndex === index;

            return (
              <article
                key={vehicle.id}
                className={`hm-show__slide${photo ? "" : " hm-show__slide--text"}${
                  isActive ? " is-active" : ""
                }`}
                aria-hidden={isActive ? undefined : true}
                aria-roledescription="slide"
                aria-label={fill(copy.counter, {
                  n: String(itemIndex + 1),
                  total: String(total),
                })}
              >
                {photo ? (
                  <span className="hm-show__media">
                    <SafeFleetImage
                      src={photo.url}
                      width={photo.width}
                      height={photo.height}
                      alt=""
                      sizes="(min-width: 1024px) 66vw, 92vw"
                      eager={itemIndex === 0}
                      className="hm-show__img"
                      watermark={name}
                      context={`showroom ${name}`}
                    />
                    <span className="hm-show__veil" aria-hidden="true" />
                  </span>
                ) : (
                  <span className="hm-safe-fallback" aria-hidden="true">
                    <span className="hm-safe-fallback__watermark">{name}</span>
                  </span>
                )}

                <div className="hm-show__body">
                  <p className="hm-show__meta">{meta}</p>
                  <p className="hm-show__name" dir="auto">
                    {name}
                  </p>
                  <p className="hm-show__price">
                    {t.common.fromShort} <strong>{formatMAD(vehicle.category.basePriceDay, locale)}</strong>{" "}
                    {t.common.perDay}
                  </p>
                  <TrackedLink
                    href={localizedPath(`/vehicules/${vehicleSlug(vehicle)}`, locale)}
                    action="book"
                    placement="selection"
                    extra={vehicle.category.basePriceDay}
                    className="hm-show__cta"
                    tabIndex={isActive ? 0 : -1}
                  >
                    {copy.reserve}
                    <ArrowRight className="rtl-flip" size={16} aria-hidden="true" />
                  </TrackedLink>
                </div>
              </article>
            );
          })}
        </div>

        <p className="sr-only" aria-live="polite" ref={liveRef}>
          {fill(copy.counter, { n: String(index + 1), total: String(total) })}{" "}
          {`${slides[index].vehicle.brand} ${slides[index].vehicle.model}`}
        </p>

        <div className="hm-show__foot">
          <p className="hm-footnote">{copy.note}</p>
          <TrackedLink
            href={localizedPath("/vehicules", locale)}
            action="fleet_all"
            placement="selection"
            className="hm-link"
          >
            {copy.seeFleet}
            <ArrowRight className="rtl-flip" size={16} aria-hidden="true" />
          </TrackedLink>
        </div>
      </div>
    </section>
  );
}
