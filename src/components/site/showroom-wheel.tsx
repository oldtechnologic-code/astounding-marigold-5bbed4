"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Pause, Play } from "lucide-react";
import { useI18n } from "@/components/site/i18n-provider";
import { SectionHeading } from "@/components/ui/section-heading";
import { VehicleImage, specLabels } from "@/components/site/vehicle-card";
import { objectPositionFor } from "@/components/site/fleet-focus-carousel";
import { useLiveVehicles } from "@/components/site/use-live-vehicles";
import { vehicleSlug } from "@/lib/utils";
import { isVehicleBookable } from "@/lib/vehicle-status";
import { formatNumber } from "@/lib/format";
import type { PublicVehicle } from "@/lib/types";

/* ============================================================
   SHOWROOM — roue de panneaux en 3D (CSS 3D + un peu de JS).
   ------------------------------------------------------------
   Chaque véhicule disponible est un panneau dont le bord BAS est
   posé sur un axe horizontal ; la roue tourne autour de cet axe :
     transform = rotateX(φ) rotateZ(lean),  φ = (index − pos) × 360/N
   `pos` est un entier CUMULATIF (jamais ramené à zéro) : la roue
   tourne sans fin et sans saut. Véhicule actif = ((pos % N) + N) % N.

   Zones (angle normalisé φn ∈ ]−180, 180]) :
     φn = 0          actif, à plat              lean 0     voile 0
     0 < φn < 90     arrière, dépasse en V      lean +24°  voile .18
     90 ≤ φn < 150   sous l'axe, en retrait     lean −22°  voile .35
     φn ≥ 150        retourné = reflet          lean +14°  voile .45
     φn < 0          invisible (opacité 0)      lean 0
   Sous 4 véhicules, la zone 90-150 est fusionnée dans le reflet.
   RTL : lean × −1, boutons à gauche de l'axe.

   PRÉSENTATION SEULEMENT : mêmes véhicules (disponibles) que le
   carrousel « Notre flotte », mêmes prix, même destination du
   bouton « Réserver » (`/vehicules/[slug]`).
   Rotation = transform + opacité uniquement, aucune mesure de
   mise en page ; rotation automatique uniquement à l’écran, hors
   interaction et mouvement réduit. Le défilement de la page reste libre.
   ============================================================ */

const MIN_VEHICLES = 3;
const AUTOPLAY_DELAY = 3_000;
const INTERACTION_DELAY = 5_000;
/** Les deux premiers panneaux sont chargés tout de suite, les autres en lazy. */
const EAGER_PANELS = 2;

type Zone = { lean: number; veil: number; opacity: number };

function normalize(angle: number): number {
  let a = ((angle % 360) + 360) % 360;
  if (a > 180) a -= 360;
  return a;
}

function zoneFor(phiN: number, count: number): Zone {
  if (Math.abs(phiN) < 0.001) return { lean: 0, veil: 0, opacity: 1 };
  if (phiN < 0) return { lean: 0, veil: 0, opacity: 0 };
  if (phiN < 90) return { lean: 24, veil: 0.18, opacity: 1 };
  if (phiN < 150 && count >= 4) return { lean: -22, veil: 0.35, opacity: 1 };
  return { lean: 14, veil: 0.45, opacity: 1 };
}

/** URL de l'optimiseur d'images Next (chargeur par défaut) : WebP/AVIF négocié, paliers 480 / 800 px. */
function optimized(src: string, width: number): string {
  return `/_next/image?url=${encodeURIComponent(src)}&w=${width}&q=74`;
}

/** Libellés de la base : espaces parasites (« PEUGEOT  », « Tucson  ») retirés à l'affichage. */
function clean(label: string): string {
  return label.replace(/\s+/g, " ").trim();
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export function ShowroomWheel({ vehicles }: { vehicles: PublicVehicle[] }) {
  const { t, dir, locale } = useI18n();
  const liveVehicles = useLiveVehicles(vehicles);
  const shown = useMemo(() => liveVehicles.filter((v) => v.status === "available"), [liveVehicles]);
  const count = shown.length;

  const [pos, setPos] = useState(0);
  /** Transitions coupées au premier rendu (et au changement de sens d'écriture). */
  const [ready, setReady] = useState(false);
  const [changed, setChanged] = useState(false);
  const [failed, setFailed] = useState<Record<string, boolean>>({});
  const wheelRef = useRef<HTMLDivElement | null>(null);
  const sectionRef = useRef<HTMLElement | null>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const [paused, setPaused] = useState(false);
  // Désactivé jusqu'à la lecture de la préférence client (SSR inclus).
  const [reducedMotion, setReducedMotion] = useState(true);
  const [visible, setVisible] = useState(false);
  const [pageVisible, setPageVisible] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [touching, setTouching] = useState(false);
  const [keyboardFocus, setKeyboardFocus] = useState(false);
  const [resumeAt, setResumeAt] = useState(0);
  const hasVehicles = count >= MIN_VEHICLES;
  const autoplay = hasVehicles && visible && pageVisible && !paused && !reducedMotion
    && !hovered && !touching && !keyboardFocus;
  const resetTimer = useCallback(() => setResumeAt(Date.now() + INTERACTION_DELAY), []);

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(preference.matches);
    const updateVisibility = () => setPageVisible(!document.hidden);
    update();
    updateVisibility();
    preference.addEventListener("change", update);
    document.addEventListener("visibilitychange", updateVisibility);
    return () => {
      preference.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", updateVisibility);
    };
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    if (!hasVehicles || !section) return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(section);
    return () => observer.disconnect();
  }, [hasVehicles]);

  useEffect(() => {
    setReady(false);
    let inner = 0;
    const outer = window.requestAnimationFrame(() => {
      inner = window.requestAnimationFrame(() => setReady(true));
    });
    return () => {
      window.cancelAnimationFrame(outer);
      if (inner) window.cancelAnimationFrame(inner);
    };
  }, [dir]);

  const go = useCallback((delta: number, automatic = false) => {
    if (!automatic) resetTimer();
    setPos((p) => p + delta);
    setChanged(true);
    // Mouvement réduit : pas de rotation animée, un simple fondu de 150 ms.
    if (prefersReducedMotion()) {
      wheelRef.current?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150, easing: "linear" });
    }
  }, [resetTimer]);

  useEffect(() => {
    if (!autoplay) return;
    const timer = window.setTimeout(
      () => go(1, true),
      Math.max(AUTOPLAY_DELAY, resumeAt - Date.now()),
    );
    return () => window.clearTimeout(timer);
  }, [autoplay, resumeAt, pos, go]);

  if (!hasVehicles) return null;

  const step = 360 / count;
  const leanSign = dir === "rtl" ? -1 : 1;
  const active = ((pos % count) + count) % count;
  const current = shown[active];

  // « Suivant » = bas ou droite, « précédent » = haut ou gauche : les deux
  // paires restent actives (les commandes sont verticales sur desktop,
  // horizontales sous la carte sur mobile).
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowRight") go(1);
    else if (event.key === "ArrowUp" || event.key === "ArrowLeft") go(-1);
    else return;
    event.preventDefault();
  };

  const href = `/vehicules/${vehicleSlug(current)}`;
  const labels = specLabels(locale);
  const specs = [
    labels.trans(current.transmission),
    labels.seats(current.seats),
    labels.fuel(current.fuelType),
  ].join(" · ");

  return (
    <section
      ref={sectionRef}
      id="showroom"
      className="showroom"
      data-surface="dark"
      aria-labelledby="showroom-title"
      onFocusCapture={(event) => {
        // Le focus clavier suspend aussi la rotation, sans bloquer la reprise après un clic.
        if (event.target.matches(":focus-visible")) setKeyboardFocus(true);
        resetTimer();
      }}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) {
          setKeyboardFocus(false);
          resetTimer();
        }
      }}
    >
      <div className="mx-auto max-w-6xl px-4 md:px-6">
        <SectionHeading
          id="showroom-title"
          eyebrow={t.showroom.eyebrow}
          title={t.showroom.title}
          description={t.showroom.subtitle}
        />

        {/* SCÈNE + COMMANDES. Sur desktop, les trois boutons restent la
            colonne accrochée à l'axe (`.showroom__controls` en
            `display: contents`) ; sous 640 px, ils forment une rangée
            horizontale de 40 px juste sous la carte. */}
        <div
          className="showroom__carousel"
          role="group"
          aria-roledescription={t.a11y.carousel}
          aria-label={t.showroom.wheelLabel}
          onKeyDown={onKeyDown}
          /* Le survol met en pause la roue : l'écoute reste sur le bloc
             entier (scène + commandes), sinon viser un bouton relancerait
             la rotation sous le doigt. */
          onPointerEnter={(event) => {
            if (event.pointerType !== "touch") setHovered(true);
          }}
          onPointerLeave={(event) => {
            if (event.pointerType !== "touch") {
              setHovered(false);
              resetTimer();
            }
          }}
        >
          <div
            className="showroom__stage"
            data-ready={ready}
            tabIndex={0}
            onTouchStart={(event) => {
              const touch = event.touches[0];
              touchStart.current = event.touches.length === 1 ? { x: touch.clientX, y: touch.clientY } : null;
              setTouching(true);
              resetTimer();
            }}
            onTouchEnd={(event) => {
              const start = touchStart.current;
              const touch = event.changedTouches[0];
              touchStart.current = null;
              setTouching(event.touches.length > 0);
              resetTimer();
              if (!start || event.touches.length > 0) return;
              const dx = touch.clientX - start.x;
              const dy = touch.clientY - start.y;
              // Swipe horizontal seulement : le scroll vertical natif reste libre.
              if (Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy)) {
                go((dx < 0 ? 1 : -1) * leanSign);
              }
            }}
            onTouchCancel={() => {
              touchStart.current = null;
              setTouching(false);
              resetTimer();
            }}
          >
            <span className="showroom__shadow" aria-hidden="true" />
            <div className="showroom__wheel" ref={wheelRef}>
              {shown.map((vehicle, index) => {
                const phi = (index - pos) * step;
                const zone = zoneFor(normalize(phi), count);
                const isActive = index === active;
                const style = {
                  "--sr-phi": `${phi}deg`,
                  "--sr-lean": `${zone.lean * leanSign}deg`,
                  "--sr-veil": zone.veil,
                  "--sr-op": zone.opacity,
                } as CSSProperties;
                const src = vehicle.imageUrl;
                return (
                  <div
                    key={vehicle.id}
                    className="showroom__panel"
                    style={style}
                    aria-hidden={isActive ? undefined : true}
                  >
                    {src && !failed[vehicle.id] ? (
                      // eslint-disable-next-line @next/next/no-img-element -- srcset 480/800 manuel sur l'optimiseur Next ; panneau transformé en 3D
                      <img
                        src={optimized(src, 480)}
                        srcSet={`${optimized(src, 480)} 480w, ${optimized(src, 800)} 800w`}
                        sizes="(min-width: 1024px) 220px, 160px"
                        alt={isActive ? `${clean(vehicle.brand)} ${clean(vehicle.model)}` : ""}
                        width={480}
                        height={630}
                        loading={index < EAGER_PANELS ? "eager" : "lazy"}
                        decoding="async"
                        draggable={false}
                        className="showroom__img"
                        style={{ objectPosition: objectPositionFor(vehicle) }}
                        onError={() => setFailed((f) => ({ ...f, [vehicle.id]: true }))}
                      />
                    ) : (
                      <VehicleImage vehicle={{ ...vehicle, imageUrl: null }} className="absolute inset-0 h-full w-full" />
                    )}
                    <span className="showroom__scrim" aria-hidden="true" />
                    <span className="showroom__label">
                      <span className="showroom__brand">{clean(vehicle.brand)}</span>
                      <span className="showroom__model">{clean(vehicle.model)}</span>
                    </span>
                    <span className="showroom__veil" aria-hidden="true" />
                  </div>
                );
              })}
            </div>
          </div>

          {/* COMMANDES — même ordre logique que la lecture (précédent ·
              pause · suivant). Desktop : colonne verticale accrochée à
              l'axe, positionnée par `.showroom__btn--up / --down` ;
              mobile : rangée horizontale de 40 px sous la carte. */}
          <div className="showroom__controls">
            <button
              type="button"
              className="showroom__btn showroom__btn--up"
              aria-label={t.home.fleetPrev}
              onClick={() => go(-1)}
            >
              <ArrowLeft className="rtl-flip" strokeWidth={1.8} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="showroom__btn showroom__btn--autoplay"
              aria-label={paused || reducedMotion ? t.showroom.play : t.showroom.pause}
              title={paused || reducedMotion ? t.showroom.play : t.showroom.pause}
              disabled={reducedMotion}
              onClick={() => {
                setPaused((value) => !value);
                resetTimer();
              }}
            >
              {paused || reducedMotion
                ? <Play strokeWidth={1.8} aria-hidden="true" />
                : <Pause strokeWidth={1.8} aria-hidden="true" />}
            </button>
            <button
              type="button"
              className="showroom__btn showroom__btn--down"
              aria-label={t.home.fleetNext}
              onClick={() => go(1)}
            >
              <ArrowRight className="rtl-flip" strokeWidth={1.8} aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="showroom__details" aria-live={autoplay ? "off" : "polite"}>
          <div key={pos} className="showroom__details-inner" data-animate={changed || undefined}>
            {/* Nom + caractéristiques sur une seule ligne (elle se replie
                au-delà de 360 px) : le bloc d'infos reste compact. */}
            <div className="showroom__headline">
              <p className="showroom__name">
                {clean(current.brand)} {clean(current.model)}
              </p>
              <p className="showroom__specs" lang={labels.lang}>
                {specs}
              </p>
            </div>
            {/* Prix à gauche, « Réserver » à droite : une seule ligne. */}
            <div className="showroom__price-row">
              <p className="showroom__price">
                <span className="tnum">{formatNumber(current.category.basePriceDay, locale)}</span>{" "}
                <span className="showroom__unit">
                  {t.common.mad} {t.home.fleetCardPerDay}
                </span>
              </p>
              <Link className="showroom__cta" href={href}>
                {isVehicleBookable(current.status) ? t.common.reserve : t.common.seeDetails}
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
