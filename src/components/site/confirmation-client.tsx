"use client";

import Link from "next/link";
import { CircleCheck, Calendar, MapPin, Car, Clock, Phone, FileCheck2, MessageCircle } from "lucide-react";
import { useI18n } from "@/components/site/i18n-provider";
import { specLabels } from "@/components/site/vehicle-card";
import type { Locale } from "@/lib/messages";
import { formatMAD, formatDateShort, formatDateTime } from "@/lib/format";
import { readFirstBookingDiscount } from "@/lib/first-reservation";
import { Button } from "@/components/ui/button";
const PHONE = process.env.NEXT_PUBLIC_CONTACT_PHONE || "+212 661 412759";

import type { ConfirmationReservationDto } from "@/lib/public-reservation";

export function ConfirmationClient({ reservation, reference }: { reservation: ConfirmationReservationDto | null; reference: string }) {
  const { t, locale } = useI18n();

  const whatsappHref = `https://wa.me/${PHONE.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(
    `Bonjour Ahmed Red Cars, je vous contacte au sujet de ma réservation ${reference}.`
  )}`;

  return (
    <section className="bg-background pt-[calc(var(--header-h)+2rem)] pb-16 sm:pt-[calc(var(--header-h)+2.5rem)] lg:pb-20">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-ok-border bg-ok-bg">
            <CircleCheck className="h-8 w-8 text-ok" strokeWidth={2} />
          </div>
          <h1 className="mt-6 font-display text-page-title font-normal tracking-display text-foreground">
            {t.confirmation.title}
          </h1>
          <p className="mx-auto mt-3 max-w-md text-[14.5px] leading-7 text-foreground-soft">{t.confirmation.lead}</p>
          <p className="mt-6 inline-flex items-center gap-2 rounded-full border border-border bg-surface px-4 py-2 shadow-soft">
            <FileCheck2 className="h-4 w-4 text-ink" strokeWidth={2.2} />
            <span className="text-xs font-medium uppercase tracking-[0.16em] text-foreground-faint">
              {t.confirmation.reference}
            </span>
            <span className="font-mono text-sm font-medium tracking-tight text-foreground" dir="ltr">
              {reference}
            </span>
          </p>
        </div>

        {reservation ? (
          <div className="mt-12">
            <h2 className="font-heading text-[17px] font-medium uppercase tracking-[0.06em] text-foreground/80">
              {t.confirmation.summary}
            </h2>
            <div className="mt-3 h-0.5 w-10 rule-duo" aria-hidden="true" />

            <div className="panel mt-5 overflow-hidden">
              <div className="flex items-center gap-4 border-b border-border bg-surface-muted/60 px-6 py-5">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border bg-surface">
                  <Car className="h-5 w-5 text-foreground" strokeWidth={1.9} />
                </span>
                <div className="min-w-0">
                  <p className="truncate font-heading text-[18px] font-medium tracking-heading text-foreground">
                    {reservation.vehicle ? `${reservation.vehicle.brand} ${reservation.vehicle.model}` : t.confirmation.vehicle}
                  </p>
                  <p className="mt-0.5 text-xs text-foreground-faint">
                    {reservation.vehicle ? `${specLabels(locale).category(reservation.vehicle.category.name)} · ${reservation.vehicle.year}` : ""}
                  </p>
                </div>
              </div>

              <dl className="grid grid-cols-1 gap-x-8 sm:grid-cols-2">
                <FactLine icon={Calendar} label={t.confirmation.depart} value={formatDateTime(reservation.startDate, locale)} />
                <FactLine icon={Clock} label={t.confirmation.retour} value={formatDateTime(reservation.endDate, locale)} />
                <FactLine icon={MapPin} label={t.confirmation.pickup} value={reservation.pickupLocation || "—"} />
                <FactLine icon={MapPin} label={t.confirmation.dropoff} value={reservation.dropoffLocation || "—"} />
                <FactLine
                  icon={Car}
                  label={t.confirmation.duration}
                  value={`${reservation.days} ${reservation.days > 1 ? t.booking.days : t.booking.day}`}
                />
                <FactLine icon={FileCheck2} label={t.confirmation.totalTTC} value={`${formatMAD(reservation.totalTTC, locale)} à régler sur place`} strong />
              </dl>
            </div>

            <div className="panel mt-6 p-6">
              <p className="font-sans text-[13px] font-medium uppercase tracking-[0.12em] text-muted-on-light">
                {t.booking.vehicleHT}
              </p>
              <PricingDetail reservation={reservation} t={t} locale={locale} />
              <p className="mt-4 rounded-lg bg-surface-muted px-3 py-2 text-xs leading-5 text-foreground-soft">
                Caution {formatMAD(reservation.depositAmount, locale)}, à régler à la prise en charge et remboursée au retour du véhicule
              </p>
            </div>

            {/* WhatsApp + accueil — spec G */}
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary inline-flex w-full items-center justify-center gap-2 sm:w-auto"
              >
                <MessageCircle className="h-4 w-4" />
                {t.confirmation.whatsappContact || "Contacter sur WhatsApp"}
              </a>
              <Link href="/" className="btn-secondary inline-flex w-full items-center justify-center gap-2 sm:w-auto">
                {t.confirmation.backHome}
              </Link>
            </div>

            <div className="mt-4 flex flex-col items-center justify-between gap-3 rounded-2xl border border-border bg-surface px-5 py-4 text-center sm:flex-row sm:text-left">
              <p className="flex items-center gap-2.5 text-[13.5px] text-foreground-soft">
                <Phone className="h-4 w-4 shrink-0 text-foreground-faint" />
                {t.confirmation.question}
              </p>
              <a href={`tel:${PHONE}`} dir="ltr" className="text-sm font-medium tabular-nums text-foreground transition-colors hover:text-ink">
                {PHONE}
              </a>
            </div>

            <p className="mt-6 text-center text-xs leading-5 text-foreground-faint">
              Aucun paiement en ligne · Total TTC à régler à la prise en charge · TVA 20% détaillée
            </p>
          </div>
        ) : (
          <div className="panel mt-10 border-dashed px-6 py-14 text-center">
            <p className="text-sm leading-6 text-foreground-soft">{t.confirmation.detailsUnavailable}</p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="btn-primary w-full sm:w-auto">
                {t.confirmation.whatsappContact || "Contacter sur WhatsApp"}
              </a>
              <Link href="/" className="btn-secondary w-full sm:w-auto">{t.confirmation.backHome}</Link>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

function FactLine({
  icon: Icon,
  label,
  value,
  strong,
}: {
  icon: typeof Car;
  label: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-border px-6 py-4 last:border-b-0 sm:[&:nth-last-child(-n+2)]:border-b-0">
      <dt className="flex items-center gap-2.5 text-[12.5px] font-medium text-foreground-faint">
        <Icon className="h-4 w-4 shrink-0" strokeWidth={1.9} />
        {label}
      </dt>
      <dd className={strong ? "font-sans text-[15px] font-medium text-ink tnum" : "text-[13.5px] font-medium text-foreground"}>
        {value}
      </dd>
    </div>
  );
}

function PricingDetail({ reservation, t, locale }: { reservation: any; t: any; locale: Locale }) {
  const discount = readFirstBookingDiscount(reservation.options);
  const vehicleHT = reservation.subtotalHT;

  return (
    <dl className="mt-4 space-y-2.5 text-[13.5px]">
      <div className="flex items-baseline justify-between gap-3">
        <dt className="text-foreground-soft">
          {t.confirmation.vehicle} · {formatDateShort(reservation.startDate, locale)} → {formatDateShort(reservation.endDate, locale)} · {reservation.days} {reservation.days > 1 ? t.booking.days : t.booking.day}
        </dt>
        <dd className="font-medium tabular-nums text-foreground">{formatMAD(vehicleHT, locale)}</dd>
      </div>
      {discount && (
        <div className="flex items-baseline justify-between gap-3">
          <dt className="font-medium text-ok">{t.booking.discountLine}</dt>
          <dd className="font-medium tabular-nums text-ok">-{formatMAD(discount.ht, locale)}</dd>
        </div>
      )}
      <div className="flex items-baseline justify-between gap-3">
        <dt className="text-foreground-faint">{t.booking.tva}</dt>
        <dd className="tabular-nums text-foreground-soft">{formatMAD(reservation.tvaAmount, locale)}</dd>
      </div>
      <div className="flex items-baseline justify-between gap-3 border-t border-border pt-3">
        <dt className="font-sans text-[13px] font-medium uppercase tracking-[0.08em] text-foreground">Total TTC à régler à la prise en charge</dt>
        <dd className="flex items-baseline gap-2">
          {discount?.totalTTCBeforeDiscount != null && (
            <s className="text-[12px] font-medium tabular-nums text-foreground-faint">{formatMAD(discount.totalTTCBeforeDiscount, locale)}</s>
          )}
          <span className="font-sans text-[20px] font-medium tracking-[-0.02em] text-ink tnum">{formatMAD(reservation.totalTTC, locale)}</span>
        </dd>
      </div>
    </dl>
  );
}
