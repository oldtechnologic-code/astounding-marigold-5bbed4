"use client";

import Link from "next/link";
import { CircleCheck, Calendar, MapPin, Car, Clock, Phone, FileCheck2 } from "lucide-react";
import { useI18n } from "@/components/site/i18n-provider";
import { formatMAD, formatDateShort, formatDateTime } from "@/lib/format";
import { vehicleOptions } from "@/lib/content";
import { readFirstBookingDiscount } from "@/lib/first-reservation";
import { Button } from "@/components/ui/button";
const PHONE = process.env.NEXT_PUBLIC_CONTACT_PHONE || "+212 661 412759";

import type { ConfirmationReservationDto } from "@/lib/public-reservation";

/**
 * Confirmation — page « dossier de réservation » : statut posé, référence
 * en monospace, récapitulatif en tableau à filets, détail tarifaire en reçu.
 */
export function ConfirmationClient({ reservation, reference }: { reservation: ConfirmationReservationDto | null; reference: string }) {
  const { t } = useI18n();
  const selected = parseSelectedOptions(reservation?.options ?? null, t);

  return (
    <section className="bg-background pt-[calc(var(--header-h)+2rem)] pb-16 sm:pt-[calc(var(--header-h)+2.5rem)] lg:pb-20">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        {/* Statut */}
        <div className="text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-ok-border bg-ok-bg">
            <CircleCheck className="h-8 w-8 text-ok" strokeWidth={2} />
          </div>
          <h1 className="mt-6 font-display text-[1.9rem] font-extrabold tracking-[-0.03em] text-foreground sm:text-[2.3rem]">
            {t.confirmation.title}
          </h1>
          <p className="mx-auto mt-3 max-w-md text-[14.5px] leading-7 text-foreground-soft">{t.confirmation.lead}</p>
          <p className="mt-6 inline-flex items-center gap-2 rounded-full border border-border bg-surface px-4 py-2 shadow-soft">
            <FileCheck2 className="h-4 w-4 text-red" strokeWidth={2.2} />
            <span className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-foreground-faint">
              {t.confirmation.reference}
            </span>
            <span className="font-mono text-sm font-bold tracking-tight text-foreground" dir="ltr">
              {reference}
            </span>
          </p>
        </div>

        {reservation ? (
          <div className="mt-12">
            {/* Récapitulatif */}
            <h2 className="font-display text-[15px] font-bold uppercase tracking-[0.12em] text-foreground/80">
              {t.confirmation.summary}
            </h2>
            <div className="mt-3 h-0.5 w-10 rule-duo" aria-hidden="true" />

            <div className="panel mt-5 overflow-hidden">
              {/* Véhicule */}
              <div className="flex items-center gap-4 border-b border-border bg-surface-muted/60 px-6 py-5">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border bg-surface">
                  <Car className="h-5 w-5 text-foreground" strokeWidth={1.9} />
                </span>
                <div className="min-w-0">
                  <p className="truncate font-display text-[15.5px] font-bold tracking-[-0.015em] text-foreground">
                    {reservation.vehicle ? `${reservation.vehicle.brand} ${reservation.vehicle.model}` : t.confirmation.vehicle}
                  </p>
                  <p className="mt-0.5 text-xs text-foreground-faint">
                    {reservation.vehicle ? `${reservation.vehicle.category.name} · ${reservation.vehicle.year}` : ""}
                  </p>
                </div>
              </div>

              <dl className="grid grid-cols-1 gap-x-8 sm:grid-cols-2">
                <FactLine icon={Calendar} label={t.confirmation.depart} value={formatDateTime(reservation.startDate)} />
                <FactLine icon={Clock} label={t.confirmation.retour} value={formatDateTime(reservation.endDate)} />
                <FactLine icon={MapPin} label={t.confirmation.pickup} value={reservation.pickupLocation || "—"} />
                <FactLine icon={MapPin} label={t.confirmation.dropoff} value={reservation.dropoffLocation || "—"} />
                <FactLine
                  icon={Car}
                  label={t.confirmation.duration}
                  value={`${reservation.days} ${reservation.days > 1 ? t.booking.days : t.booking.day}`}
                />
                <FactLine icon={FileCheck2} label={t.confirmation.totalTTC} value={formatMAD(reservation.totalTTC)} strong />
              </dl>
            </div>

            {/* Détail tarifaire */}
            <div className="panel mt-6 p-6">
              <p className="font-display text-[13px] font-bold uppercase tracking-[0.12em] text-foreground/70">
                {t.booking.vehicleHT}
              </p>
              <PricingDetail reservation={reservation} selected={selected} t={t} />
            </div>

            {/* Support */}
            <div className="mt-6 flex flex-col items-center justify-between gap-3 rounded-2xl border border-border bg-surface px-5 py-4 text-center sm:flex-row sm:text-left">
              <p className="flex items-center gap-2.5 text-[13.5px] text-foreground-soft">
                <Phone className="h-4 w-4 shrink-0 text-foreground-faint" />
                {t.confirmation.question}
              </p>
              <a href={`tel:${PHONE}`} dir="ltr" className="text-sm font-bold tabular-nums text-foreground transition-colors hover:text-red-deep">
                {PHONE}
              </a>
            </div>

            <div className="mt-10 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
              <Link href="/vehicules" className="inline-flex select-none items-center justify-center gap-2 rounded-full font-semibold tracking-[-0.01em] transition-all duration-200 ease-out active:scale-[0.985] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-45 border border-border-strong bg-transparent text-foreground hover:bg-surface-muted hover:border-foreground/30 focus-visible:ring-foreground/20 h-11 px-5 text-sm w-full sm:w-auto">{t.confirmation.viewFleet}</Link>
              <Link href="/" className="inline-flex select-none items-center justify-center gap-2 rounded-full font-semibold tracking-[-0.01em] transition-all duration-200 ease-out active:scale-[0.985] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-45 btn-satin text-white focus-visible:ring-red/35 h-11 px-5 text-sm w-full sm:w-auto">{t.confirmation.backHome}</Link>
            </div>
          </div>
        ) : (
          <div className="panel mt-10 border-dashed px-6 py-14 text-center">
            <p className="text-sm leading-6 text-foreground-soft">{t.confirmation.detailsUnavailable}</p>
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
      <dd className={strong ? "font-display text-[15px] font-extrabold text-red tnum" : "text-[13.5px] font-semibold text-foreground"}>
        {value}
      </dd>
    </div>
  );
}

function parseSelectedOptions(optionsRaw: string | null, t: any): { id: string; label: string; totalHT: number }[] {
  if (!optionsRaw) return [];
  try {
    const parsed = JSON.parse(optionsRaw);
    if (parsed?.options && Array.isArray(parsed.options)) {
      return parsed.options.map((o: any) => ({
        id: o.id,
        label: o.label,
        totalHT: o.totalHT ?? 0,
      }));
    }
    if (Array.isArray(parsed.ids)) {
      return parsed.ids
        .map((id: string) => {
          const opt = vehicleOptions.find((o) => o.id === id);
          const label = t?.booking?.optionLabels?.[id] ?? opt?.label ?? id;
          return opt ? { id, label, totalHT: 0 } : null;
        })
        .filter(Boolean) as { id: string; label: string; totalHT: number }[];
    }
  } catch {
    /* ignore */
  }
  return [];
}

function PricingDetail({ reservation, selected, t }: { reservation: any; selected: { id: string; label: string; totalHT: number }[]; t: any }) {
  const optionsHT = (() => {
    try {
      const parsed = JSON.parse(reservation.options || "{}");
      return typeof parsed.optionsHT === "number" ? parsed.optionsHT : 0;
    } catch {
      return 0;
    }
  })();
  // Réduction « première réservation » (-10 % automatiques, aucun code
  // promo) : le marqueur posé à l'enregistrement dit si la remise porte
  // sur CE dossier — et fournit son montant et le prix d'origine barré.
  const discount = readFirstBookingDiscount(reservation.options);
  const vehicleHT = reservation.subtotalHT - optionsHT;

  return (
    <dl className="mt-4 space-y-2.5 text-[13.5px]">
      <div className="flex items-baseline justify-between gap-3">
        <dt className="text-foreground-soft">
          {t.confirmation.vehicle} · {formatDateShort(reservation.startDate)} → {formatDateShort(reservation.endDate)}
        </dt>
        <dd className="font-semibold tabular-nums text-foreground">{formatMAD(vehicleHT)}</dd>
      </div>
      {selected.length > 0 && (
        <>
          {selected.map((o) => (
            <div key={o.id} className="flex items-baseline justify-between gap-3">
              <dt className="text-foreground-faint">{o.label}</dt>
              <dd className="tabular-nums text-foreground-soft">{formatMAD(o.totalHT)}</dd>
            </div>
          ))}
          <div className="flex items-baseline justify-between gap-3">
            <dt className="text-foreground-faint">{t.confirmation.optionsHT}</dt>
            <dd className="tabular-nums text-foreground-soft">{formatMAD(optionsHT)}</dd>
          </div>
        </>
      )}
      {discount && (
        <div className="flex items-baseline justify-between gap-3">
          <dt className="font-medium text-ok">{t.booking.discountLine}</dt>
          <dd className="font-semibold tabular-nums text-ok">-{formatMAD(discount.ht)}</dd>
        </div>
      )}
      <div className="flex items-baseline justify-between gap-3">
        <dt className="text-foreground-faint">{t.booking.tva}</dt>
        <dd className="tabular-nums text-foreground-soft">{formatMAD(reservation.tvaAmount)}</dd>
      </div>
      <div className="flex items-baseline justify-between gap-3 border-t border-border pt-3">
        <dt className="font-display text-[13px] font-bold uppercase tracking-[0.08em] text-foreground">{t.confirmation.totalTTC}</dt>
        <dd className="flex items-baseline gap-2">
          {discount?.totalTTCBeforeDiscount != null && (
            <s className="text-[12px] font-medium tabular-nums text-foreground-faint">{formatMAD(discount.totalTTCBeforeDiscount)}</s>
          )}
          <span className="font-display text-[20px] font-extrabold tracking-[-0.02em] text-red tnum">{formatMAD(reservation.totalTTC)}</span>
        </dd>
      </div>
    </dl>
  );
}
