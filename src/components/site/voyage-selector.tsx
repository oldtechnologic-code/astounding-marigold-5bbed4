"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { VehicleImage } from "@/components/site/vehicle-card";
import { cn } from "@/lib/utils";
import "./voyage-selector.css";

/* ============================================================
   SÉLECTEUR DE VOYAGE — « Une voiture. Une destination. »
   ------------------------------------------------------------
   PUREMENT PRÉSENTATIONNEL. Le véhicule recommandé par scénario, son
   prix et son lien (`href`) sont calculés par la section serveur
   (`travel-advisor-section.tsx`) : ce composant ne fait que les
   afficher et gérer l'état visuel « scénario actif ».

   Deux mises en page, un seul état :
     · < 1024 px — 4 cartes photo en carrousel scroll-snap (la suivante
       dépasse de ~30 px) + indicateur de progression fin.
     · ≥ 1024 px — liste éditoriale de 4 scénarios à gauche, grande
       image 4:3 du scénario actif à droite (fondu enchaîné).
   ============================================================ */

export interface AdvisorRecommendedVehicle {
  id: string;
  brand: string;
  model: string;
  color: string | null;
  imageUrl: string | null;
  categoryName: string;
  name: string;
  priceLine: string;
  href: string;
}

export interface VoyageSelectorItem {
  id: "arrival" | "discover" | "escapade" | "roadtrip";
  title: string;
  benefit: string;
  vehicle: AdvisorRecommendedVehicle | null;
}

/* Une seule chaîne `sizes` pour les deux mises en page : le navigateur
   choisit donc la MÊME source dérivée pour la carte mobile et pour la
   grande image desktop — un seul téléchargement par véhicule, y compris
   au redimensionnement. */
const PICTURE_SIZES =
  "(min-width: 1280px) 640px, (min-width: 1024px) 52vw, (min-width: 768px) 70vw, 84vw";

function vehicleForImage(vehicle: AdvisorRecommendedVehicle) {
  return {
    brand: vehicle.brand,
    model: vehicle.model,
    color: vehicle.color,
    imageUrl: vehicle.imageUrl,
    category: { name: vehicle.categoryName },
  };
}

export function VoyageSelector({
  items,
  seeVehicle,
  listLabel,
}: {
  items: VoyageSelectorItem[];
  seeVehicle: string;
  /** Nom accessible de la liste (l'eyebrow de la section). */
  listLabel: string;
}) {
  const uid = useId();
  const rootRef = useRef<HTMLDivElement | null>(null);
  const scrollerRef = useRef<HTMLUListElement | null>(null);
  const frameRef = useRef<number | null>(null);
  const [active, setActive] = useState(0);

  const activeItem = items[Math.min(active, items.length - 1)] ?? items[0];
  const activeCar = activeItem?.vehicle ?? null;

  /* Apparition au défilement — même principe que la section d'origine :
     la section est marquée `data-pending` seulement si elle est encore
     sous la ligne de flottaison, puis les blocs se révèlent (CSS). Rien
     ne bouge si l'observateur n'existe pas ou si l'utilisateur a demandé
     moins de mouvement. */
  useEffect(() => {
    const section = rootRef.current?.closest("section");
    if (!section) return;

    if (
      typeof IntersectionObserver === "undefined" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const rect = section.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.92 && rect.bottom > 0) {
      return;
    }

    section.dataset.pending = "true";

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            delete section.dataset.pending;
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.12 },
    );

    observer.observe(section);
    return () => {
      delete section.dataset.pending;
      observer.disconnect();
    };
  }, []);

  useEffect(
    () => () => {
      if (frameRef.current !== null) window.cancelAnimationFrame(frameRef.current);
    },
    [],
  );

  /* Synchronise l'indicateur de progression avec la carte la plus proche.
     `Math.abs` couvre les deux sens de défilement : en RTL, `scrollLeft`
     part de 0 et devient négatif. */
  const handleScroll = useCallback(() => {
    if (frameRef.current !== null) return;
    frameRef.current = window.requestAnimationFrame(() => {
      frameRef.current = null;
      const el = scrollerRef.current;
      const first = el?.querySelector<HTMLElement>("[data-vy-card]");
      if (!el || !first) return;
      const styles = window.getComputedStyle(el);
      const gap = Number.parseFloat(styles.columnGap || styles.gap || "0") || 0;
      const step = first.offsetWidth + gap;
      if (step <= 0) return;
      const index = Math.round(Math.abs(el.scrollLeft) / step);
      const next = Math.min(items.length - 1, Math.max(0, index));
      setActive((current) => (current === next ? current : next));
    });
  }, [items.length]);

  /* Flèches / Home / Fin : navigation clavier complète de la liste
     éditoriale (modèle onglets, activation automatique). */
  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLDivElement>) => {
      const index = items.findIndex((item) => item.vehicle);
      if (index < 0) return;
      let next: number | null = null;
      if (event.key === "ArrowDown" || event.key === "ArrowRight") next = active + 1;
      else if (event.key === "ArrowUp" || event.key === "ArrowLeft") next = active - 1;
      else if (event.key === "Home") next = 0;
      else if (event.key === "End") next = items.length - 1;
      if (next === null) return;
      event.preventDefault();
      const wrapped = (next + items.length) % items.length;
      setActive(wrapped);
      document.getElementById(`${uid}-tab-${items[wrapped].id}`)?.focus();
    },
    [active, items, uid],
  );

  return (
    <div ref={rootRef} className="vy">
      {/* ---------- TÉLÉPHONE / TABLETTE : CARTES EN CARROUSEL ---------- */}
      <ul
        ref={scrollerRef}
        className="vy-cards"
        aria-label={listLabel}
        onScroll={handleScroll}
      >
        {items.map((item, index) => {
          const car = item.vehicle;
          const number = String(index + 1).padStart(2, "0");

          const content = (
            <>
              <div className="vy-card__media">
                {car ? (
                  <VehicleImage
                    vehicle={vehicleForImage(car)}
                    className="size-full bg-graphite"
                    sizes={PICTURE_SIZES}
                    /* Même qualité que les cartes de la page flotte : la
                       valeur doit appartenir à `images.qualities`
                       (next.config.mjs) — sinon l'optimiseur répond 400 et
                       l'image retombe sur son état vide. */
                    quality={74}
                    /* Les deux premières cartes sont visibles (ou
                       immédiatement accessibles) : chargement immédiat.
                       Les suivantes restent en lazy, ce qui fonctionne dans
                       le carrousel horizontal. */
                    priority={index < 2}
                    alt=""
                    fallback={<span className="vy-photo-fallback">{car.name}</span>}
                  />
                ) : null}
                <span className="vy-card__scrim" aria-hidden="true" />
              </div>

              <div className="vy-card__top">
                <span className="vy-card__num" aria-hidden="true">
                  {number}
                </span>
                {car ? (
                  <span className="vy-card__go" aria-hidden="true">
                    <ArrowRight strokeWidth={1.7} />
                  </span>
                ) : null}
              </div>

              <div className="vy-card__body">
                <span className="vy-card__title">{item.title}</span>
                <span className="vy-card__benefit">{item.benefit}</span>
                {car ? (
                  <div className="vy-card__meta">
                    <span className="vy-card__car">{car.name}</span>
                    <span className="vy-card__price">{car.priceLine}</span>
                  </div>
                ) : null}
              </div>
            </>
          );

          return (
            <li key={item.id} className="vy-card" data-vy-card>
              {car ? (
                <Link href={car.href} className="vy-card__link">
                  {content}
                </Link>
              ) : (
                <div className="vy-card__link vy-card__link--empty">{content}</div>
              )}
            </li>
          );
        })}
      </ul>

      <div className="vy-progress" aria-hidden="true">
        {items.map((item, index) => (
          <span
            key={item.id}
            className={cn("vy-progress__seg", index === active && "is-active")}
          />
        ))}
      </div>

      {/* ---------- DESKTOP : LISTE ÉDITORIALE + GRANDE IMAGE ---------- */}
      <div className="vy-editorial">
        <div
          className="vy-list"
          role="tablist"
          aria-orientation="vertical"
          aria-label={listLabel}
          onKeyDown={handleKeyDown}
        >
          {items.map((item, index) => {
            const selected = index === active;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                id={`${uid}-tab-${item.id}`}
                aria-selected={selected}
                aria-controls={`${uid}-panel`}
                tabIndex={selected ? 0 : -1}
                className={cn("vy-item", selected && "is-active")}
                onClick={() => setActive(index)}
                onMouseEnter={() => setActive(index)}
                onFocus={() => setActive(index)}
              >
                <span className="vy-item__num" aria-hidden="true">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="vy-item__text">
                  <span className="vy-item__title">{item.title}</span>
                  <span className="vy-item__benefit">{item.benefit}</span>
                </span>
                <ArrowRight className="vy-item__arrow" strokeWidth={1.6} aria-hidden="true" />
              </button>
            );
          })}
        </div>

        <div
          className="vy-stage"
          role="tabpanel"
          id={`${uid}-panel`}
          aria-labelledby={activeItem ? `${uid}-tab-${activeItem.id}` : undefined}
        >
          {items.map((item, index) => {
            const car = item.vehicle;
            if (!car) return null;
            const shown = index === active;
            return (
              <div
                key={item.id}
                className={cn("vy-stage__slide", shown && "is-active")}
                aria-hidden={shown ? undefined : "true"}
              >
                <VehicleImage
                  vehicle={vehicleForImage(car)}
                  className="size-full bg-graphite"
                  sizes={PICTURE_SIZES}
                  quality={74}
                  priority={index === 0}
                  fallback={<span className="vy-photo-fallback">{car.name}</span>}
                />
              </div>
            );
          })}

          <span className="vy-stage__scrim" aria-hidden="true" />

          {activeCar && activeItem ? (
            <div className="vy-stage__info">
              <p className="vy-stage__scenario">{activeItem.title}</p>
              <p className="vy-stage__car">{activeCar.name}</p>
              <p className="vy-stage__price">{activeCar.priceLine}</p>
              <Link href={activeCar.href} className="vy-stage__cta">
                <span>{seeVehicle}</span>
                <ArrowRight className="vy-stage__cta-arrow" strokeWidth={1.8} aria-hidden="true" />
              </Link>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
