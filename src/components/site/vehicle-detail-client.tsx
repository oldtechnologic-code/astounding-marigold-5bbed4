"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { Check, ChevronRight, Fuel, Settings2, Users, DoorOpen, Calendar, Gauge } from "lucide-react";
import { useI18n } from "@/components/site/i18n-provider";
import { vehicleSlug } from "@/lib/utils";
import { formatMAD, formatNumber } from "@/lib/format";
import { fill } from "@/lib/messages";
import { specLabels } from "@/lib/vehicle-labels";
import { localizedVehicleDescription } from "@/lib/vehicle-description";
import { FleetTile } from "@/components/site/fleet-tile";
import { WhatsAppGlyph } from "@/components/site/whatsapp-glyph";
import { TrackedAnchor, TrackedLink } from "@/components/site/tracked-link";
import { useLiveVehicles } from "@/components/site/use-live-vehicles";
import { isVehicleBookable } from "@/lib/vehicle-status";
import { modelPhoto } from "@/lib/model-photo";
import { computeBookingPrice } from "@/lib/booking-pricing";
import { readBookingDates, rememberBookingDates } from "@/lib/booking-dates";
import { configuredWhatsAppDigits } from "@/lib/contact-links";
import { localizedPath } from "@/lib/i18n-routing";
import { moroccoDate } from "@/lib/morocco-time";
import type { PublicVehicle } from "@/lib/types";
import "@/app/fleet-2026.css";

/** Nombre de jours entre deux `YYYY-MM-DD` (0 si la paire n'a pas de sens). */
function dayCount(start: string, end: string): number {
  if (!start || !end) return 0;
  const a = Date.parse(`${start}T00:00:00Z`);
  const b = Date.parse(`${end}T00:00:00Z`);
  if (!Number.isFinite(a) || !Number.isFinite(b) || b <= a) return 0;
  return Math.round((b - a) / 86_400_000);
}

function addDays(iso: string, days: number): string {
  const base = Date.parse(`${iso}T00:00:00Z`);
  if (!Number.isFinite(base)) return iso;
  return new Date(base + days * 86_400_000).toISOString().slice(0, 10);
}

/**
 * FICHE VÉHICULE
 * ------------------------------------------------------------
 * La photo prend la page, le bandeau de caractéristiques ne répète que
 * des données de la fiche (places, boîte, carburant, portes), et le prix
 * se lit avec les dates : le total affiché est celui du moteur de tarif
 * (`computeBookingPrice`), pas une estimation écrite à la main.
 *
 * Sur téléphone, l'action reste à portée de pouce : une barre fixe
 * « Réserver · WhatsApp » qui n'existe pas sur grand écran, où le
 * panneau latéral est déjà visible.
 */
export function VehicleDetailClient({
  vehicle,
  similar = [],
  whatsappNumber,
}: {
  vehicle: PublicVehicle;
  similar?: PublicVehicle[];
  /** Numéro publié par l'agence : WhatsApp n'est proposé que s'il est joignable. */
  whatsappNumber?: string | null;
}) {
  const { t, locale } = useI18n();
  const labels = specLabels(locale);
  const initialVehicles = useMemo(() => [vehicle], [vehicle]);
  const liveVehicle = useLiveVehicles(initialVehicles)[0] ?? vehicle;
  const slug = vehicleSlug(liveVehicle);
  const bookable = isVehicleBookable(liveVehicle.status);
  const description = localizedVehicleDescription(liveVehicle, locale);
  const photo = modelPhoto(liveVehicle);
  const remote = liveVehicle.imageUrl?.trim() ? liveVehicle.imageUrl.trim() : null;
  const name = `${liveVehicle.brand} ${liveVehicle.model}`;

  /* Dates : celles déjà choisies dans le widget de réservation si la
     personne vient de là, sinon une période de trois jours à partir de
     demain. Calculées au montage uniquement — le serveur et le client
     rendent donc le même HTML. */
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [today, setToday] = useState("");
  /* La barre fixe s'efface quand le pied de page arrive : elle ne doit
     jamais recouvrir les liens de bas de page. */
  const [barHidden, setBarHidden] = useState(false);

  useEffect(() => {
    const isoToday = moroccoDate();
    setToday(isoToday);
    const chosen = readBookingDates();
    if (chosen) {
      setStart(chosen.start);
      setEnd(chosen.end);
    } else {
      setStart(addDays(isoToday, 1));
      setEnd(addDays(isoToday, 4));
    }
  }, []);

  useEffect(() => {
    if (start && end && dayCount(start, end) > 0) rememberBookingDates(start, end);
  }, [start, end]);

  useEffect(() => {
    const footer = document.querySelector<HTMLElement>(".aft");
    if (!footer || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) setBarHidden(entry.isIntersecting);
      },
      { rootMargin: "0px 0px -10% 0px" },
    );
    observer.observe(footer);
    return () => observer.disconnect();
  }, []);

  const days = dayCount(start, end);
  const price = days > 0 ? computeBookingPrice(liveVehicle.category.basePriceDay, days) : null;

  const waDigits = configuredWhatsAppDigits(
    process.env.NEXT_PUBLIC_WHATSAPP?.trim() ||
      whatsappNumber?.trim() ||
      process.env.NEXT_PUBLIC_CONTACT_PHONE?.trim() ||
      "",
  );
  const waText = [
    fill(t.carOfMonth.whatsappMsg, { car: name }),
    start && end && days > 0
      ? fill(t.carOfMonth.whatsappDates, {
          from: new Intl.DateTimeFormat(locale === "ar" ? "ar-MA" : locale === "en" ? "en-GB" : "fr-FR", {
            day: "numeric",
            month: "short",
            timeZone: "UTC",
          }).format(new Date(`${start}T00:00:00Z`)),
          to: new Intl.DateTimeFormat(locale === "ar" ? "ar-MA" : locale === "en" ? "en-GB" : "fr-FR", {
            day: "numeric",
            month: "short",
            timeZone: "UTC",
          }).format(new Date(`${end}T00:00:00Z`)),
        })
      : "",
  ]
    .filter(Boolean)
    .join(" ");
  const waHref = waDigits ? `https://wa.me/${waDigits}?text=${encodeURIComponent(waText)}` : null;

  const reserveHref = localizedPath(
    `/reservation/${slug}${start && end && days > 0 ? `?start=${start}&end=${end}` : ""}`,
    locale,
  );

  const specs = [
    { label: t.vehicleDetail.seats, value: labels.seats(liveVehicle.seats), icon: Users },
    {
      label: t.vehicleDetail.transmission,
      value: labels.trans(liveVehicle.transmission) || liveVehicle.transmission,
      icon: Settings2,
    },
    {
      label: t.vehicleDetail.fuel,
      value: labels.fuel(liveVehicle.fuelType) || liveVehicle.fuelType,
      icon: Fuel,
    },
    { label: t.vehicleDetail.doors, value: String(liveVehicle.doors), icon: DoorOpen },
  ];

  const facts = [
    { label: t.vehicleDetail.year, value: String(liveVehicle.year), icon: Calendar },
    {
      label: t.vehicleDetail.mileage,
      value: `${formatNumber(liveVehicle.mileage, locale)} km`,
      icon: Gauge,
    },
  ];

  return (
    <div className="vdp">
      <div className="vdp__inner">
        <nav className="vdp__crumbs" aria-label={t.vehicleDetail.vehicleOf}>
          <Link href={localizedPath("/", locale)}>{t.common.home}</Link>
          <ChevronRight className="rtl-flip" size={12} aria-hidden="true" />
          <Link href={localizedPath("/vehicules", locale)}>{t.fleet.title}</Link>
          <ChevronRight className="rtl-flip" size={12} aria-hidden="true" />
          <span aria-current="page">{name}</span>
        </nav>

        {/* ---------- Galerie ---------- */}
        <div className="vdp__gallery">
          <div className={`vdp__shot vdp__shot--main${remote || photo ? "" : " vdp__plate"}`}>
            {remote ? (
              <Image
                src={remote}
                alt={`${name} — ${labels.category(liveVehicle.category.name)}`}
                fill
                priority
                sizes="(min-width: 1024px) 90rem, 100vw"
                quality={82}
              />
            ) : photo ? (
              <Image
                src={photo}
                alt={`${name} — ${labels.category(liveVehicle.category.name)}`}
                fill
                priority
                sizes="(min-width: 1024px) 90rem, 100vw"
                placeholder="blur"
              />
            ) : (
              <p className="vdp__plate-text">{t.vehicleDetail.photoPending}</p>
            )}
          </div>
        </div>
        <p className="mt-2 text-xs text-[hsl(var(--muted-ink))]">{t.fleet.photoNote}</p>

        {/* ---------- Titre ---------- */}
        <header>
          <h1 className="vdp__title">{name}</h1>
          <p className="vdp__subtitle">
            {[labels.category(liveVehicle.category.name), liveVehicle.year, labels.color(liveVehicle.color)]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </header>

        {/* ---------- Bandeau de caractéristiques ---------- */}
        <dl className="vdp__band">
          {specs.map((spec) => (
            <div key={spec.label} className="vdp__spec">
              <dt className="vdp__spec-key">
                <spec.icon size={13} strokeWidth={1.9} aria-hidden="true" className="inline-block align-[-2px] me-1" />
                {spec.label}
              </dt>
              <dd className="vdp__spec-val">{spec.value}</dd>
            </div>
          ))}
        </dl>

        <div className="vdp__body">
          {/* ---------- Colonne éditoriale ---------- */}
          <div>
            {description ? (
              <section>
                <h2 className="vdp__section-title">{t.vehicleDetail.about}</h2>
                <p className="vdp__text">{description}</p>
              </section>
            ) : null}

            <section className={description ? "mt-8" : ""}>
              <h2 className="vdp__section-title">{t.vehicleDetail.terms}</h2>
              <ul className="vdp__list">
                {t.vehicleDetail.termsList.map((item) => (
                  <li key={item}>
                    <Check size={15} strokeWidth={2.4} aria-hidden="true" className="mt-0.5 shrink-0" />
                    {item}
                  </li>
                ))}
              </ul>
            </section>

            <dl className="mt-8 flex flex-wrap gap-x-10 gap-y-3 border-t border-[hsl(var(--hairline))] pt-5 text-sm">
              {facts.map((fact) => (
                <div key={fact.label}>
                  <dt className="text-xs font-semibold uppercase tracking-[0.13em] text-[hsl(var(--muted-ink))]">
                    {fact.label}
                  </dt>
                  <dd className="mt-0.5 font-medium">{fact.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          {/* ---------- Panneau prix + dates ---------- */}
          <aside className="vdp__panel" aria-label={t.booking.title}>
            <p className="vdp__price">
              <strong>{formatMAD(liveVehicle.category.basePriceDay, locale)}</strong>
              <span>{t.common.perDay}</span>
            </p>
            <p className="vdp__tax">{t.vehicleDetail.vatIncluded}</p>
            {liveVehicle.category.discountedDailyRate != null ? (
              <p className="vdp__tax">
                {fill(t.vehicleDetail.discountFrom7, {
                  price: formatMAD(liveVehicle.category.discountedDailyRate, locale),
                })}
              </p>
            ) : null}

            <div className="vdp__dates">
              <label className="vdp__date">
                <span className="fg__field-label">{t.booking.startDate}</span>
                <input
                  type="date"
                  value={start}
                  min={today || undefined}
                  onChange={(e) => {
                    const value = e.target.value;
                    setStart(value);
                    if (dayCount(value, end) === 0) setEnd(addDays(value, 3));
                  }}
                />
              </label>
              <label className="vdp__date">
                <span className="fg__field-label">{t.booking.endDate}</span>
                <input
                  type="date"
                  value={end}
                  min={start || today || undefined}
                  onChange={(e) => setEnd(e.target.value)}
                />
              </label>
            </div>

            <p className="vdp__total" aria-live="polite">
              <span>
                {t.vehicleDetail.total}
                {days > 0 ? ` · ${fill(t.vehicleDetail.forDays, { n: days })}` : ""}
              </span>
              <strong>{price ? formatMAD(price.total, locale) : "—"}</strong>
            </p>
            <p className="vdp__tax">{t.vehicleDetail.totalHint}</p>
            {price && price.discountPercent > 0 ? (
              <p className="vdp__tax">{t.booking.discountLine}</p>
            ) : null}

            {bookable ? (
              <TrackedLink
                href={reserveHref}
                action="book"
                placement="vehicle"
                extra={liveVehicle.category.basePriceDay}
                className="vdp__cta"
              >
                {t.vehicleDetail.bookThis}
              </TrackedLink>
            ) : (
              <p className="vdp__cta" aria-disabled="true">
                {t.booking.unavailable}
              </p>
            )}

            {waHref ? (
              <TrackedAnchor
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                action="whatsapp"
                placement="vehicle"
                extra={name}
                className="vdp__cta-2"
              >
                <WhatsAppGlyph className="size-4" />
                {t.vehicleDetail.whatsapp}
              </TrackedAnchor>
            ) : null}
          </aside>
        </div>

        {/* ---------- Barre d'action fixe (téléphone) ---------- */}
        <div
          className="vdp__bar"
          role="group"
          aria-label={t.booking.title}
          data-hidden={barHidden ? "true" : "false"}
        >
          <span className="vdp__bar-price">
            <strong>{price ? formatMAD(price.total, locale) : formatMAD(liveVehicle.category.basePriceDay, locale)}</strong>
            <span>{price ? fill(t.vehicleDetail.forDays, { n: days }) : t.common.perDay}</span>
          </span>
          {bookable ? (
            <TrackedLink
              href={reserveHref}
              action="book"
              placement="vehicle"
              extra={liveVehicle.category.basePriceDay}
              className="vdp__cta"
            >
              {t.common.reserve}
            </TrackedLink>
          ) : (
            <span className="vdp__cta" aria-disabled="true">
              {t.booking.unavailable}
            </span>
          )}
          {waHref ? (
            <TrackedAnchor
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              action="whatsapp"
              placement="vehicle"
              extra={name}
              className="vdp__bar-wa"
              aria-label={t.vehicleDetail.whatsapp}
            >
              <WhatsAppGlyph className="size-5" />
            </TrackedAnchor>
          ) : null}
        </div>

        {/* ---------- Véhicules similaires ---------- */}
        {similar.length > 0 ? (
          <section className="vdp__similar" aria-labelledby="vdp-similar-title">
            <h2 id="vdp-similar-title" className="vdp__section-title">
              {t.vehicleDetail.similar}
            </h2>
            <div className="vdp__similar-grid">
              {similar.map((other) => (
                <FleetTile key={other.id} vehicle={other} placement="vehicle" />
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </div>
  );
}
