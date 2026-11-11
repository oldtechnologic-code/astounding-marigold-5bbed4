"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import Image from "next/image";
import { ArrowRight, Fuel, Luggage, Settings2, Users } from "lucide-react";
import { SectionHeading } from "@/components/ui/section-heading";
import { ScrollTilt } from "@/components/motion/scroll-tilt";
import { useI18n } from "@/components/site/i18n-provider";
import { PriceTag } from "@/components/site/price-tag";
import { useLiveVehicles } from "@/components/site/use-live-vehicles";
import {
  carOfMonth,
  carOfMonthAvailable,
  carOfMonthPrice,
  carOfMonthSpecs,
} from "@/lib/car-of-month";
import { specLabels } from "@/lib/vehicle-labels";
import { fill, type Locale } from "@/lib/messages";
import { formatDateShortMonth, formatNumber } from "@/lib/format";
import { readBookingDates } from "@/lib/booking-dates";
import { cn } from "@/lib/utils";
import type { PublicVehicle } from "@/lib/types";

/* ============================================================
   VOITURE DU MOIS — refonte mobile-first sur surface warm.
   ------------------------------------------------------------
   Mobile (< 768 px) : informations superposées en bas de l'image
   sur le modèle de « Notre sélection » (marque, modèle, boîte ·
   places · carburant, prix + pastille ronde blanche à flèche),
   sans carte blanche sous l'image.
   Desktop (≥ 768 px) : image 16/9 arrondie + sélecteur segmenté
   + carte d'informations blanche en dessous (inchangé).
   ============================================================ */

const P_MIN = 8;
const P_MAX = 92;
const P_START = 50;
const KEY_STEP = 6;
const FALLBACK_PHONE = process.env.NEXT_PUBLIC_WHATSAPP || "+212661412759";

const clamp = (v: number) => Math.max(P_MIN, Math.min(P_MAX, v));
const ease = (k: number) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);

const MONTH_LOCALES = {
  fr: "fr-FR",
  en: "en-GB",
  ar: "ar-MA-u-nu-latn",
} as const;

type Side = "ext" | "int";
const sideFromPosition = (p: number): Side => (p >= 50 ? "ext" : "int");

function isSpecEmpty(v: string | null | undefined): boolean {
  return v == null || v.trim() === "" || v.trim() === "—";
}

function formatMonthYear(locale: Locale, now: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat(MONTH_LOCALES[locale], {
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    }).format(now);
  } catch {
    return "";
  }
}

export function CarOfMonthSection({
  vehicles,
  phone,
}: {
  vehicles: PublicVehicle[];
  phone?: string;
}) {
  const { t, locale, dir } = useI18n();
  const c = t.carOfMonth;
  const labels = specLabels(locale);
  const liveVehicles = useLiveVehicles(vehicles);
  const price = useMemo(() => carOfMonthPrice(liveVehicles), [liveVehicles]);
  const specs = useMemo(() => carOfMonthSpecs(liveVehicles), [liveVehicles]);
  const available = useMemo(() => carOfMonthAvailable(liveVehicles), [liveVehicles]);

  const stageRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<HTMLDivElement>(null);
  const pos = useRef(P_START);
  const raf = useRef(0);
  const drag = useRef<{ x0: number; p0: number; moved: boolean } | null>(null);
  const touchedRef = useRef(false);
  const [touched, setTouched] = useState(false);
  const [hinting, setHinting] = useState(false);
  const [month, setMonth] = useState(() => formatMonthYear(locale));
  const [side, setSide] = useState<Side>(() => sideFromPosition(P_START));

  useEffect(() => {
    setMonth(formatMonthYear(locale));
  }, [locale]);

  const set = useCallback((v: number) => {
    const next = clamp(v);
    pos.current = next;
    stageRef.current?.style.setProperty("--vdm-p", String(next));
    handleRef.current?.setAttribute("aria-valuenow", String(Math.round(next)));
    const nextSide = sideFromPosition(next);
    setSide((prev) => (prev === nextSide ? prev : nextSide));
  }, []);

  const animateTo = useCallback(
    (to: number, ms: number, done?: () => void) => {
      cancelAnimationFrame(raf.current);
      if (
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        set(to);
        done?.();
        return;
      }
      const from = pos.current;
      const t0 = performance.now();
      const step = (now: number) => {
        const k = Math.min(1, (now - t0) / ms);
        set(from + (to - from) * ease(k));
        if (k < 1) raf.current = requestAnimationFrame(step);
        else done?.();
      };
      raf.current = requestAnimationFrame(step);
    },
    [set],
  );

  const markUsed = useCallback(() => {
    setHinting(false);
    if (touchedRef.current) return;
    touchedRef.current = true;
    setTouched(true);
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || typeof IntersectionObserver === "undefined") return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timer = 0;
    let hintTimer = 0;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting) return;
        io.disconnect();
        if (reduced.matches) return;
        timer = window.setTimeout(() => {
          if (touchedRef.current || reduced.matches) return;
          setHinting(true);
          hintTimer = window.setTimeout(() => setHinting(false), 1600);
          animateTo(60, 460, () => {
            if (touchedRef.current) return;
            animateTo(40, 640, () => {
              if (!touchedRef.current) animateTo(P_START, 460);
            });
          });
        }, 700);
      },
      { threshold: 0.5 },
    );
    io.observe(stage);
    return () => {
      io.disconnect();
      window.clearTimeout(timer);
      window.clearTimeout(hintTimer);
      cancelAnimationFrame(raf.current);
    };
  }, [animateTo]);

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    cancelAnimationFrame(raf.current);
    drag.current = { x0: e.clientX, p0: pos.current, moved: false };
    e.currentTarget.setPointerCapture?.(e.pointerId);
    markUsed();
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x0;
    if (Math.abs(dx) > 5) d.moved = true;
    if (d.moved && e.currentTarget.offsetWidth > 0) {
      set(d.p0 + (dx / e.currentTarget.offsetWidth) * 100);
    }
  };
  const onPointerUp = () => {
    const d = drag.current;
    if (d && !d.moved) animateTo(pos.current > 50 ? 18 : 82, 700);
    drag.current = null;
  };
  const onPointerCancel = () => {
    drag.current = null;
  };

  const onKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    let next: number | null = null;
    if (e.key === "ArrowLeft" || e.key === "ArrowDown") next = pos.current - KEY_STEP;
    else if (e.key === "ArrowRight" || e.key === "ArrowUp") next = pos.current + KEY_STEP;
    else if (e.key === "Home") next = P_MIN;
    else if (e.key === "End") next = P_MAX;
    if (next === null) return;
    e.preventDefault();
    cancelAnimationFrame(raf.current);
    markUsed();
    set(next);
  };

  const digits = (phone || FALLBACK_PHONE).replace(/[^0-9]/g, "");

  const whatsappHref = useCallback(
    (dates: { from: string; to: string } | null) => {
      const message = [
        fill(c.whatsappMsg, { car: carOfMonth.name }),
        dates
          ? fill(c.whatsappDates, {
              from: formatDateShortMonth(dates.from, locale),
              to: formatDateShortMonth(dates.to, locale),
            })
          : "",
      ]
        .filter(Boolean)
        .join(" ");
      return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
    },
    [c.whatsappMsg, c.whatsappDates, digits, locale],
  );

  const onReserve = (event: ReactMouseEvent<HTMLAnchorElement>) => {
    const chosen = readBookingDates();
    if (!chosen) return;
    event.currentTarget.href = whatsappHref({ from: chosen.start, to: chosen.end });
  };

  const [brand = "", model = ""] = carOfMonth.name.split(" ");

  const switchSide = (p: number) => {
    markUsed();
    animateTo(p, 700);
  };

  /* Mobile : ordre identique à « Notre sélection » (boîte · places · carburant). */
  const mobileSpecs = useMemo(() => {
    const items: string[] = [];
    if (specs.gearbox) {
      const transLabel = labels.trans(specs.gearbox).trim();
      if (transLabel) items.push(transLabel);
    }
    if (typeof specs.seats === "number" && Number.isFinite(specs.seats) && specs.seats > 0) {
      const seatsLabel = labels.seats(specs.seats).trim();
      if (seatsLabel) items.push(seatsLabel);
    }
    if (specs.fuel) {
      const fuelLabel = labels.fuel(specs.fuel).trim();
      if (fuelLabel) items.push(fuelLabel);
    }
    return items;
  }, [specs.gearbox, specs.seats, specs.fuel, labels]);

  const specItems = [
    {
      key: "seats",
      Icon: Users,
      label: c.specs.seats,
      value: specs.seats != null ? formatNumber(specs.seats, locale) : null,
    },
    {
      key: "gearbox",
      Icon: Settings2,
      label: c.specs.gearbox,
      value: specs.gearbox ? labels.trans(specs.gearbox) : null,
    },
    {
      key: "fuel",
      Icon: Fuel,
      label: c.specs.fuel,
      value: specs.fuel ? labels.fuel(specs.fuel) : null,
    },
    {
      key: "luggage",
      Icon: Luggage,
      label: c.specs.luggage,
      value: specs.luggage != null ? formatNumber(specs.luggage, locale) : null,
    },
  ] as const;

  const visibleSpecs = specItems.filter((item) => !isSpecEmpty(item.value));

  return (
    <section
      id="voiture-du-mois"
      aria-labelledby="vdm-title"
      data-surface="warm"
      className="vdm-section overflow-x-clip pt-14 pb-12"
    >
      <div className="mx-auto w-full max-w-[1148px] px-4 sm:px-6">
        {/* 2. En-tête centré */}
        <SectionHeading
          id="vdm-title"
          eyebrow={month ? <span suppressHydrationWarning>{month}</span> : undefined}
          title={c.eyebrow}
          description={
            <>
              {c.subtitle} {c.tagline}
            </>
          }
        />

        {/* 3. Image pleine largeur mobile (4/5, max 62svh, sans arrondi) / 16:9 arrondie desktop (max 1100 px) */}
        {/* « Dépliage » 3D lié au défilement (Framer Motion) : la scène arrive
            couchée en arrière et se redresse en montant dans l'écran, charnière
            au bord bas — le sélecteur Extérieur / Intérieur posé dessus ne bouge
            pas. À plat (donc nette et manipulable) avant le centre de l'écran.
            Même boîte, mêmes classes : sans moteur, c'est le <div> d'origine. */}
        <ScrollTilt className="mt-6 -mx-4 sm:-mx-6 md:mx-0">
          <div
            ref={stageRef}
            dir="ltr"
            className={cn(
              "vdm-stage relative mx-auto aspect-[4/5] max-h-[62svh] w-full max-w-[1100px] overflow-hidden rounded-none select-none md:aspect-video md:max-h-none md:rounded-3xl",
              touched && "is-touched",
              hinting && "is-hinting",
            )}
            style={{ "--vdm-p": P_START } as CSSProperties}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerCancel}
          >
            <div className="vdm-layer vdm-layer--ext absolute inset-0">
              <Image
                src={carOfMonth.exterior.src}
                alt={c.exteriorAlt}
                fill
                sizes="100vw"
                priority={false}
                quality={75}
                draggable={false}
                className="pointer-events-none object-cover object-[50%_58%]"
              />
            </div>

            <div className="vdm-layer vdm-layer--int absolute inset-0">
              <Image
                src={carOfMonth.interior.src}
                alt={c.interiorAlt}
                fill
                sizes="100vw"
                priority={false}
                quality={75}
                draggable={false}
                className="pointer-events-none object-cover object-[62%_50%] md:object-[60%_30%]"
              />
            </div>

            {/* Dégradé sombre en bas de la bande : renforcé sur mobile pour la lisibilité du texte sur extérieur & intérieur */}
            <div
              aria-hidden="true"
              className="vdm-scrim pointer-events-none absolute inset-0 md:top-auto md:h-2/5"
            />

            {/* Trait oblique de séparation + poignée utilisable au clavier */}
            <div className="vdm-line pointer-events-none absolute inset-0" aria-hidden="true">
              <i />
            </div>

            <div
              ref={handleRef}
              className="vdm-handle"
              tabIndex={0}
              role="slider"
              aria-label={c.sliderLabel}
              aria-valuemin={P_MIN}
              aria-valuemax={P_MAX}
              aria-valuenow={P_START}
              aria-orientation="horizontal"
              onKeyDown={onKeyDown}
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M8 7l-5 5 5 5M16 7l5 5-5 5" />
              </svg>
            </div>

            {/* Badge « La plus demandée » discret en haut à gauche */}
            <p
              dir={dir}
              className="vdm-badge pointer-events-none absolute top-3.5 left-3.5 m-0 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] leading-tight font-medium tracking-[0.06em] uppercase backdrop-blur-md md:top-4 md:left-4"
            >
              <span className="vdm-badge__star" aria-hidden="true">
                ★
              </span>
              <span>{c.mostRequested}</span>
            </p>

            {/* Infos sur l'image (mobile uniquement < 768 px, modèle « Notre sélection ») */}
            <div dir={dir} className="vdm-overlay md:hidden">
              <p dir="ltr" className="vdm-overlay__cat">
                {brand}
              </p>
              <p dir="ltr" className="vdm-overlay__name">
                {model}
              </p>
              {mobileSpecs.length > 0 ? (
                <p className="vdm-overlay__specs" lang={labels.lang}>
                  {mobileSpecs.join(" · ")}
                </p>
              ) : null}
              <div className="vdm-overlay__foot">
                <PriceTag amount={price} className="fleet-tile__price vdm-overlay__price" />
                <a
                  href={whatsappHref(null)}
                  onClick={onReserve}
                  onPointerDown={(e) => e.stopPropagation()}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${t.common.reserve} — ${carOfMonth.name}`}
                  className="vdm-overlay__cta"
                >
                  <ArrowRight className="rtl-flip" size={18} strokeWidth={1.6} aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </ScrollTilt>

        {/* 4. Sélecteur Extérieur / Intérieur (hors image, centré, -mt-6, 2 segments égaux, h 44 px) */}
        <div className="relative z-10 -mt-6 flex justify-center">
          <div
            dir="ltr"
            role="group"
            aria-label={c.sliderLabel}
            className="vdm-seg grid h-11 w-full max-w-[260px] grid-cols-2 rounded-full p-[3px]"
          >
            <button
              type="button"
              dir={dir}
              aria-pressed={side === "ext"}
              onClick={() => switchSide(82)}
              className={cn(
                "vdm-seg__btn relative inline-flex h-full w-full cursor-pointer items-center justify-center rounded-full px-3 text-[13px] leading-none transition-colors",
                side === "ext" ? "font-semibold" : "font-medium",
              )}
            >
              {c.exterior}
            </button>
            <button
              type="button"
              dir={dir}
              aria-pressed={side === "int"}
              onClick={() => switchSide(18)}
              className={cn(
                "vdm-seg__btn relative inline-flex h-full w-full cursor-pointer items-center justify-center rounded-full px-3 text-[13px] leading-none transition-colors",
                side === "int" ? "font-semibold" : "font-medium",
              )}
            >
              {c.interior}
            </button>
          </div>
        </div>

        {/* 5. Carte d'infos blanche sous le sélecteur (desktop uniquement ≥ 768 px) */}
        <div
          dir={dir}
          className="vdm-info-card on-warm-card mt-3.5 hidden w-full rounded-3xl p-4 sm:mt-4 sm:p-6 md:block"
        >
          {/* Ligne 1 : marque en petit + « 208 » en grand */}
          <div className="flex flex-col items-start gap-0.5">
            <span
              dir="ltr"
              className="vdm-brand text-[11px] leading-tight font-semibold tracking-[var(--label-tracking,0.08em)] uppercase sm:text-xs"
            >
              {brand}
            </span>
            <p
              dir="ltr"
              className="vdm-model m-0 font-heading text-[2rem] leading-[1.02] font-medium tracking-[var(--title-tracking,0)] sm:text-[2.375rem]"
            >
              {model}
            </p>
          </div>

          {/* Ligne 2 : les 4 caractéristiques sur une rangée de 4 colonnes (colonne masquée si vide) */}
          {visibleSpecs.length > 0 && (
            <dl className="vdm-specs m-0 mt-3.5 grid grid-flow-col auto-cols-fr gap-1.5 border-t border-[hsl(var(--neutral-93))] pt-3.5 sm:mt-4 sm:gap-4 sm:pt-4">
              {visibleSpecs.map(({ key, Icon, label, value }) => (
                <div
                  key={key}
                  className="vdm-spec flex min-w-0 flex-col items-center gap-0.5 text-center sm:flex-row sm:items-center sm:justify-start sm:gap-2.5 sm:text-start"
                >
                  <Icon
                    className="vdm-spec__icon shrink-0"
                    size={16}
                    strokeWidth={1.85}
                    aria-hidden="true"
                  />
                  <div className="min-w-0 max-w-full">
                    <dd className="vdm-spec__value m-0 truncate text-xs leading-snug font-semibold sm:text-sm">
                      {value}
                    </dd>
                    <dt className="vdm-spec__label m-0 truncate text-[10px] leading-tight font-medium tracking-[0.04em] uppercase sm:text-[11px]">
                      {label}
                    </dt>
                  </div>
                </div>
              ))}
            </dl>
          )}

          {/* Ligne 3 : prix à gauche + bouton Réserver doré à droite, sur la même ligne */}
          <div className="mt-3.5 flex items-center justify-between gap-3 border-t border-[hsl(var(--neutral-93))] pt-3.5 sm:mt-4 sm:gap-6 sm:pt-4">
            <div className="vdm-price flex min-w-0 flex-col gap-0.5">
              <p className="vdm-price__from m-0 text-[11px] leading-tight font-medium tracking-[var(--label-tracking,0.08em)] uppercase sm:text-xs">
                {t.common.from}
              </p>
              <p className="m-0 flex items-baseline gap-1.5 whitespace-nowrap">
                <span className="vdm-price__amount tnum font-heading text-[1.75rem] leading-none font-medium tracking-[var(--title-tracking,0)] sm:text-[2.125rem]">
                  {formatNumber(price, locale)}
                </span>
                <span className="vdm-price__unit font-sans text-xs leading-tight font-normal sm:text-sm">
                  {t.common.mad} {t.home.fleetCardPerDay}
                </span>
              </p>
            </div>

            <a
              href={whatsappHref(null)}
              onClick={onReserve}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary vdm-cta shrink-0"
            >
              {t.common.reserve}
            </a>
          </div>

          {/* Ligne 4 : pastille « Disponible dès aujourd'hui » + réassurance en petit muted */}
          <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 pt-0.5 sm:mt-3.5 sm:gap-x-3">
            {available && (
              <p className="vdm-available m-0 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11.5px] leading-tight font-semibold whitespace-nowrap">
                <span
                  className="vdm-available__dot h-1.5 w-1.5 shrink-0 rounded-full bg-current"
                  aria-hidden="true"
                />
                <span>{c.availableNow}</span>
              </p>
            )}
            <p className="vdm-reassure m-0 text-xs leading-snug">
              {t.home.fleetReassurance}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
