"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import type { KeyboardEvent as ReactKeyboardEvent, PointerEvent as ReactPointerEvent } from "react";
import { ArrowRight } from "lucide-react";
import { homeExtra } from "@/data/home-extra";
import { useI18n } from "@/components/site/i18n-provider";
import { TrackedLink } from "@/components/site/tracked-link";
import { WhatsAppGlyph } from "@/components/site/whatsapp-glyph";
import {
  carOfMonth,
  carOfMonthPrice,
  carOfMonthSpecs,
  carOfMonthVehicle,
} from "@/lib/car-of-month";
import { configuredWhatsAppDigits } from "@/lib/contact-links";
import { localizedPath } from "@/lib/i18n-routing";
import { formatMAD } from "@/lib/format";
import { specLabels } from "@/lib/vehicle-labels";
import { vehicleSlug } from "@/lib/utils";
import type { Locale } from "@/lib/messages";
import type { PublicVehicle } from "@/lib/types";

/**
 * VOITURE DU MOIS — SECTIONS RESTAURÉE
 * ------------------------------------------------------------
 * La même logique qu'avant la refonte, rejouée dans le système `hm-` :
 *   · un curseur extérieur / intérieur — souris, doigt, clavier ;
 *   · les caractéristiques lues dans la flotte (jamais inventées) ;
 *   · le prix journalier du véhicule correspondant, et sa disponibilité ;
 *   · la mention « photos de modèle non contractuelles », les deux
 *     visuels étant des photos de modèle ;
 *   · deux sorties : la fiche du véhicule et WhatsApp.
 *
 * Aucun mouvement continu : on ne déplace qu'un `clip-path` pendant le
 * geste, aucune animation de mise en page, rien qui tourne tout seul.
 */

const P_MIN = 4;
const P_MAX = 96;
const P_START = 52;
const KEY_STEP = 6;

const clamp = (value: number) => Math.max(P_MIN, Math.min(P_MAX, value));

const MONTH_LOCALES = { fr: "fr-FR", en: "en-GB", ar: "ar-MA-u-nu-latn" } as const;

function monthLabel(locale: Locale, date: Date): string {
  try {
    return new Intl.DateTimeFormat(MONTH_LOCALES[locale], {
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    }).format(date);
  } catch {
    return "";
  }
}

export function HomeCarOfMonth({
  vehicles,
  phone,
  updatedAt,
}: {
  vehicles: PublicVehicle[];
  phone?: string;
  /** Date de génération de la page (ISO) : le mois affiché ne dépend pas du client. */
  updatedAt: string;
}) {
  const { locale, dir, t } = useI18n();
  const copy = homeExtra[locale].month;
  const labels = specLabels(locale);

  const updated = useMemo(() => new Date(updatedAt), [updatedAt]);
  const vehicle = carOfMonthVehicle(vehicles);
  const price = carOfMonthPrice(vehicles);
  const specs = useMemo(() => carOfMonthSpecs(vehicles), [vehicles]);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const drag = useRef<{ x0: number; p0: number; moved: boolean } | null>(null);
  const [position, setPosition] = useState(P_START);

  const setPositionSafely = useCallback((value: number) => setPosition(clamp(value)), []);

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    drag.current = { x0: event.clientX, p0: position, moved: false };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const current = drag.current;
    if (!current) return;
    const width = event.currentTarget.offsetWidth;
    if (width <= 0) return;
    const delta = event.clientX - current.x0;
    if (Math.abs(delta) > 4) current.moved = true;
    if (!current.moved) return;
    const sign = dir === "rtl" ? -1 : 1;
    setPositionSafely(current.p0 + (delta / width) * 100 * sign);
  };

  const endDrag = () => {
    drag.current = null;
  };

  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const backward = dir === "rtl" ? "ArrowRight" : "ArrowLeft";
    const forward = dir === "rtl" ? "ArrowLeft" : "ArrowRight";
    let next: number | null = null;
    if (event.key === backward || event.key === "ArrowDown") next = position - KEY_STEP;
    else if (event.key === forward || event.key === "ArrowUp") next = position + KEY_STEP;
    else if (event.key === "Home") next = P_MIN;
    else if (event.key === "End") next = P_MAX;
    if (next === null) return;
    event.preventDefault();
    setPositionSafely(next);
  };

  /* Le geste ne doit pas faire défiler la page sur téléphone. */
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const prevent = (event: TouchEvent) => {
      if (drag.current) event.preventDefault();
    };
    stage.addEventListener("touchmove", prevent, { passive: false });
    return () => stage.removeEventListener("touchmove", prevent);
  }, []);

  if (!vehicle || price === null) return null;

  const name = `${vehicle.brand} ${vehicle.model}`;
  const clip = dir === "rtl" ? `inset(0 0 0 ${100 - position}%)` : `inset(0 ${100 - position}% 0 0)`;

  const specItems = [
    { key: "seats", value: specs.seats ? String(specs.seats) : null },
    { key: "gearbox", value: specs.gearbox ? labels.trans(specs.gearbox) : null },
    { key: "fuel", value: specs.fuel ? labels.fuel(specs.fuel) : null },
  ].filter((item) => item.value);

  const digits = configuredWhatsAppDigits(phone || "");
  const waHref = digits
    ? `https://wa.me/${digits}?text=${encodeURIComponent(
        `${locale === "ar" ? "مرحبًا، أودّ التحقق من توفّر" : locale === "en" ? "Hello, I would like to check availability for" : "Bonjour, je souhaite vérifier la disponibilité du véhicule"} ${name}.`,
      )}`
    : null;

  return (
    <section className="hm-com" aria-labelledby="home-com-title">
      <div className="hm-com__inner">
        <div className="hm-com__top">
          <div className="hm-head">
            <p className="hm-head__label">
              {copy.label} · {monthLabel(locale, updated)}
            </p>
            <h2 id="home-com-title" className="hm-head__title">
              {copy.title}
            </h2>
            <p className="hm-head__desc">{copy.desc}</p>
          </div>
          <p className="hm-com__price">
            <span className="hm-com__price-name">{name}</span>
            <span className="hm-com__price-value">
              <strong>{formatMAD(price, locale)}</strong> {t.common.perDay}
            </span>
          </p>
        </div>

        <div className="hm-com__layout">
          <div
            ref={stageRef}
            className="hm-com__stage"
            role="slider"
            tabIndex={0}
            aria-label={copy.sliderLabel}
            aria-valuemin={P_MIN}
            aria-valuemax={P_MAX}
            aria-valuenow={Math.round(position)}
            aria-valuetext={`${copy.exterior} / ${copy.interior}`}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onKeyDown={onKeyDown}
            style={{ "--hm-com-p": position } as CSSProperties}
          >
            <Image
              src={carOfMonth.exterior.src}
              alt={placeholderAlt(name, locale, 1)}
              width={carOfMonth.exterior.width}
              height={carOfMonth.exterior.height}
              sizes="(min-width: 1024px) 62vw, 92vw"
              className="hm-com__img"
              priority={false}
            />
            <span className="hm-com__layer" style={{ clipPath: clip }} aria-hidden="true">
              <Image
                src={carOfMonth.interior.src}
                alt=""
                width={carOfMonth.interior.width}
                height={carOfMonth.interior.height}
                sizes="(min-width: 1024px) 62vw, 92vw"
                className="hm-com__img"
              />
            </span>

            <span className="hm-com__tag hm-com__tag--out">{copy.exterior}</span>
            <span className="hm-com__tag hm-com__tag--in">{copy.interior}</span>

            <span className="hm-com__handle" aria-hidden="true">
              <span className="hm-com__handle-grip" />
            </span>
          </div>

          <div className="hm-com__side">
            <p className="hm-com__hint">{copy.hint}</p>

            {specItems.length > 0 ? (
              <dl className="hm-com__specs">
                {specItems.map((item) => (
                  <div key={item.key} className="hm-com__spec">
                    <dt>{specLabel(locale, item.key)}</dt>
                    <dd>{item.value}</dd>
                  </div>
                ))}
              </dl>
            ) : null}

            <p className="hm-com__note">{copy.note}</p>

            <div className="hm-com__actions">
              <TrackedLink
                href={localizedPath(`/vehicules/${vehicleSlug(vehicle)}`, locale)}
                action="vehicle"
                placement="selection"
                extra={price}
                className="hm-com__cta"
              >
                {copy.reserve}
                <ArrowRight className="rtl-flip" size={17} aria-hidden="true" />
              </TrackedLink>
              {waHref ? (
                <a className="hm-com__wa" href={waHref} target="_blank" rel="noopener noreferrer">
                  <WhatsAppGlyph className="size-4" />
                  WhatsApp
                </a>
              ) : null}
            </div>

            <Link className="hm-link" href={localizedPath(`/vehicules/${vehicleSlug(vehicle)}`, locale)}>
              {vehicle.brand} {vehicle.model}
              {vehicle.year ? ` · ${vehicle.year}` : ""}
              <ArrowRight className="rtl-flip" size={15} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

function placeholderAlt(name: string, locale: Locale, index: number): string {
  if (locale === "ar") return `${name}، صورة الطراز ${index}`;
  if (locale === "en") return `${name}, model photo ${index}`;
  return `${name}, photo de modèle ${index}`;
}

function specLabel(locale: Locale, key: string): string {
  const table: Record<Locale, Record<string, string>> = {
    fr: { seats: "Places", gearbox: "Boîte", fuel: "Carburant" },
    en: { seats: "Seats", gearbox: "Gearbox", fuel: "Fuel" },
    ar: { seats: "المقاعد", gearbox: "ناقل الحركة", fuel: "الوقود" },
  };
  return table[locale][key] ?? key;
}
