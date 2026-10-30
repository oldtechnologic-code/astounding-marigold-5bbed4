"use client";

import Link from "next/link";
import { useMemo } from "react";
import { Fuel, Settings2, Users, DoorOpen, Calendar, Gauge, ShieldCheck, Check } from "lucide-react";
import { useI18n } from "@/components/site/i18n-provider";
import { vehicleSlug } from "@/lib/utils";
import { formatMAD, formatNumber } from "@/lib/format";
import { fill } from "@/lib/messages";
import { VehicleImage, VehicleStatusBadge, specLabels } from "@/components/site/vehicle-card";
import { localizedVehicleDescription } from "@/lib/vehicle-description";
import { Button } from "@/components/ui/button";
import type { PublicVehicle } from "@/lib/types";
import { useLiveVehicles } from "@/components/site/use-live-vehicles";
import { isVehicleBookable } from "@/lib/vehicle-status";

/**
 * Fiche véhicule — composition éditoriale : galerie, spécifications en
 * tableau à filets, tarifs en bandeau, panneau d'action collant.
 */
export function VehicleDetailClient({ vehicle }: { vehicle: PublicVehicle }) {
  const { t, locale } = useI18n();
  const labels = specLabels(locale);
  const initialVehicles = useMemo(() => [vehicle], [vehicle]);
  const liveVehicle = useLiveVehicles(initialVehicles)[0] ?? vehicle;
  const s = vehicleSlug(liveVehicle);
  const bookable = isVehicleBookable(liveVehicle.status);
  const description = localizedVehicleDescription(liveVehicle, locale);

  const specs = [
    { label: t.vehicleDetail.fuel, value: labels.fuel(liveVehicle.fuelType) || liveVehicle.fuelType, icon: Fuel },
    { label: t.vehicleDetail.transmission, value: labels.trans(liveVehicle.transmission) || liveVehicle.transmission, icon: Settings2 },
    { label: t.vehicleDetail.seats, value: `${liveVehicle.seats}`, icon: Users },
    { label: t.vehicleDetail.doors, value: `${liveVehicle.doors}`, icon: DoorOpen },
    { label: t.vehicleDetail.year, value: `${liveVehicle.year}`, icon: Calendar },
    { label: t.vehicleDetail.mileage, value: `${formatNumber(liveVehicle.mileage, locale)} km`, icon: Gauge },
  ];

  return (
    <div className="bg-background">
      <div className="vd-layout mx-auto grid max-w-7xl grid-cols-1 gap-7 px-4 py-7 sm:px-6 sm:py-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:gap-10 lg:px-8 lg:py-9 xl:px-10 2xl:max-w-[90rem] 2xl:px-12">
        {/* ————— Colonne principale ————— */}
        <div className="vd-main min-w-0">
          {/* Galerie — ratio 16/10 corrigé : bande grise vide supprimée */}
          <div className="overflow-hidden rounded-2xl border border-border shadow-soft bg-surface-muted">
            <div className="relative aspect-[16/10] w-full overflow-hidden">
              <VehicleImage vehicle={liveVehicle} priority className="absolute inset-0 h-full w-full" sizes="(max-width: 1024px) 100vw, 900px" />
            </div>
          </div>

          {/* Caractéristiques — tableau à filets, pas de carte */}
          <dl className="mt-7 grid grid-cols-2 gap-x-5 border-t border-border sm:grid-cols-3 sm:gap-x-6">
            {specs.map((sp) => (
              <div key={sp.label} className="flex items-center gap-3 border-b border-border py-4">
                <sp.icon className="h-[18px] w-[18px] shrink-0 text-foreground-faint" strokeWidth={1.9} />
                <div className="min-w-0">
                  <dt className="text-xs font-medium uppercase tracking-[0.1em] text-foreground-faint">{sp.label}</dt>
                  <dd className="mt-0.5 truncate text-[14px] font-medium text-foreground">{sp.value}</dd>
                </div>
              </div>
            ))}
          </dl>

          {/* Description — bloc éditorial ouvert */}
          {description && (
            <section className="mt-6">
              <h2 className="font-heading text-[22px] font-medium tracking-heading text-foreground">{t.vehicleDetail.about}</h2>
              <div className="mt-3 h-0.5 w-10 rule-duo" aria-hidden="true" />
              <p className="mt-4 max-w-2xl text-[15px] leading-7 text-foreground-soft">{description}</p>
            </section>
          )}

          {/* Équipements */}
          <section className="mt-6">
            <h2 className="font-heading text-[22px] font-medium tracking-heading text-foreground">{t.vehicleDetail.equip}</h2>
            <div className="mt-3 h-0.5 w-10 rule-duo" aria-hidden="true" />
            <ul className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 text-sm text-foreground-soft sm:grid-cols-3">
              {t.vehicleDetail.equipList.map((f) => (
                <li key={f} className="flex items-center gap-2">
                  <Check className="h-4 w-4 shrink-0 text-ok" strokeWidth={2.4} /> {f}
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* ————— Panneau d'action collant ————— */}
        <div className="vd-aside">
          <div className="lg:sticky lg:top-[calc(var(--header-h)+1.5rem)]">
            <div className="panel overflow-hidden">
              <div className="flex items-start justify-between gap-3 px-5 pb-5 pt-5 sm:px-6 sm:pt-6">
                <div className="min-w-0">
                  <h2 className="font-heading text-vehicle font-medium leading-tight tracking-heading text-foreground">
                    {liveVehicle.brand} {liveVehicle.model}
                  </h2>
                  <p className="mt-1 text-xs tabular-nums text-foreground-faint">
                    {liveVehicle.year} · {labels.color(liveVehicle.color) || "—"} · <span dir="ltr">{liveVehicle.plate}</span>
                  </p>
                </div>
                <VehicleStatusBadge status={liveVehicle.status} />
              </div>

              {/* Tarifs TTC fournis par le serveur */}
              <div className="border-t border-border bg-surface-muted/60 px-5 py-5 sm:px-6">
                <div className="flex flex-col gap-4 min-[400px]:flex-row min-[400px]:items-end min-[400px]:justify-between">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-[0.14em] text-foreground-faint">{t.bookingForm.dailyRateTTC}</p>
                    <p className="mt-1 font-sans text-[30px] font-medium leading-none tracking-[-0.03em] text-foreground tnum">
                      {formatMAD(liveVehicle.category.basePriceDay, locale)} <span className="text-sm font-normal">{t.common.jul}</span>
                    </p>
                    <p className="mt-1.5 text-xs text-foreground-faint">{t.vehicleDetail.vatIncluded}</p>
                  </div>
                  {liveVehicle.category.discountedDailyRate != null && (
                    <p className="text-start text-[13px] font-medium tabular-nums text-foreground min-[400px]:text-end">
                      {fill(t.vehicleDetail.discountFrom7, { price: formatMAD(liveVehicle.category.discountedDailyRate, locale) })}
                    </p>
                  )}
                </div>
              </div>

              <div className="px-5 pb-5 pt-5 sm:px-6 sm:pb-6">
                {bookable ? (
                                <Link href={`/reservation/${s}`} className="btn-primary w-full">
                {t.vehicleDetail.bookThis}
              </Link>
                ) : (
                  <Button variant="secondary" disabled className="w-full">
                    {t.booking.unavailable}
                  </Button>
                )}
                {bookable ? (
                  <div aria-live="polite" className="mt-3 space-y-1 text-center text-xs text-foreground-faint">
                    <p>{t.vehicleDetail.vatIncluded}</p>
                    {liveVehicle.category.discountedDailyRate != null && (
                      <p>{fill(t.vehicleDetail.discountFrom7, { price: formatMAD(liveVehicle.category.discountedDailyRate, locale) })}</p>
                    )}
                  </div>
                ) : (
                  <p aria-live="polite" className="mt-3 text-center text-xs text-foreground-faint">{t.booking.unavailableMsg}</p>
                )}
              </div>
            </div>

            {/* Conditions */}
            <div className="panel mt-5 p-5 sm:p-6">
              <h3 className="flex items-center gap-2.5 font-heading text-[17px] font-medium tracking-heading text-foreground">
                <ShieldCheck className="h-[18px] w-[18px] text-ok" strokeWidth={2} /> {t.vehicleDetail.terms}
              </h3>
              <ul className="mt-4 space-y-2.5 text-[13px] text-foreground-soft">
                {t.vehicleDetail.termsList.map((item, idx) => (
                  <li key={idx} className="flex gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-ok" strokeWidth={2.4} /> {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
