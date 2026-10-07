"use client";

import Link from "next/link";
import { useMemo } from "react";
import { Fuel, Settings2, Users, DoorOpen, Calendar, Gauge, ShieldCheck, Check, Route } from "lucide-react";
import { useI18n } from "@/components/site/i18n-provider";
import { vehicleSlug } from "@/lib/utils";
import { formatMAD, formatNumber } from "@/lib/format";
import { VehicleImage, VehicleStatusBadge } from "@/components/site/vehicle-card";
import { Button } from "@/components/ui/button";
import type { PublicVehicle } from "@/lib/types";
import { useLiveVehicles } from "@/components/site/use-live-vehicles";
import { isVehicleBookable } from "@/lib/vehicle-status";

const FUEL: Record<string, string> = { essence: "Essence", diesel: "Diesel", hybride: "Hybride", électrique: "Électrique" };
const TRANS: Record<string, string> = { manuelle: "Manuelle", automatique: "Automatique" };

/**
 * Fiche véhicule — composition éditoriale : galerie, spécifications en
 * tableau à filets, tarifs en bandeau, panneau d'action collant.
 */
export function VehicleDetailClient({ vehicle }: { vehicle: PublicVehicle }) {
  const { t } = useI18n();
  const initialVehicles = useMemo(() => [vehicle], [vehicle]);
  const liveVehicle = useLiveVehicles(initialVehicles)[0] ?? vehicle;
  const s = vehicleSlug(liveVehicle);
  const bookable = isVehicleBookable(liveVehicle.status);

  const specs = [
    { label: t.vehicleDetail.fuel, value: FUEL[liveVehicle.fuelType] || liveVehicle.fuelType, icon: Fuel },
    { label: t.vehicleDetail.transmission, value: TRANS[liveVehicle.transmission] || liveVehicle.transmission, icon: Settings2 },
    { label: t.vehicleDetail.seats, value: `${liveVehicle.seats}`, icon: Users },
    { label: t.vehicleDetail.doors, value: `${liveVehicle.doors}`, icon: DoorOpen },
    { label: t.vehicleDetail.year, value: `${liveVehicle.year}`, icon: Calendar },
    { label: t.vehicleDetail.mileage, value: `${formatNumber(liveVehicle.mileage)} km`, icon: Gauge },
  ];

  return (
    <div className="bg-background">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-7 px-4 py-7 sm:px-6 sm:py-8 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:gap-10 lg:px-8 lg:py-9 xl:px-10 2xl:max-w-[90rem] 2xl:px-12">
        {/* ————— Colonne principale ————— */}
        <div className="min-w-0">
          {/* Galerie — ratio 16/9, le même que toutes les cartes du site :
              un seul cadrage pour toute la flotte. */}
          <div className="card-vehicle__media overflow-hidden rounded-2xl border border-border shadow-soft">
            <VehicleImage vehicle={liveVehicle} priority className="aspect-[16/9] w-full" sizes="(max-width: 1024px) 100vw, 900px" />
          </div>

          {/* Caractéristiques — tableau à filets, pas de carte */}
          <dl className="mt-7 grid grid-cols-2 gap-x-5 border-t border-border sm:grid-cols-3 sm:gap-x-6">
            {specs.map((sp) => (
              <div key={sp.label} className="flex items-center gap-3 border-b border-border py-4">
                <sp.icon className="h-[18px] w-[18px] shrink-0 text-foreground-faint" strokeWidth={1.9} />
                <div className="min-w-0">
                  <dt className="text-[11px] font-medium uppercase tracking-[0.1em] text-foreground-faint">{sp.label}</dt>
                  <dd className="mt-0.5 truncate text-[14px] font-semibold text-foreground">{sp.value}</dd>
                </div>
              </div>
            ))}
          </dl>

          {/* Description — bloc éditorial ouvert */}
          {liveVehicle.description && (
            <section className="mt-6">
              <h2 className="font-display text-lg font-bold tracking-[-0.02em] text-foreground">{t.vehicleDetail.about}</h2>
              <div className="mt-3 h-0.5 w-10 rule-duo" aria-hidden="true" />
              <p className="mt-4 max-w-2xl text-[15px] leading-7 text-foreground-soft">{liveVehicle.description}</p>
            </section>
          )}

          {/* Équipements */}
          <section className="mt-6">
            <h2 className="font-display text-lg font-bold tracking-[-0.02em] text-foreground">{t.vehicleDetail.equip}</h2>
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
        <div>
          <div className="lg:sticky lg:top-[calc(var(--header-h)+1.5rem)]">
            <div className="panel overflow-hidden">
              <div className="flex items-start justify-between gap-3 px-5 pb-5 pt-5 sm:px-6 sm:pt-6">
                <div className="min-w-0">
                  <h2 className="font-display text-[21px] font-extrabold leading-tight tracking-[-0.025em] text-foreground">
                    {liveVehicle.brand} {liveVehicle.model}
                  </h2>
                  <p className="mt-1 text-xs tabular-nums text-foreground-faint">
                    {liveVehicle.year} · {liveVehicle.color || "—"} · <span dir="ltr">{liveVehicle.plate}</span>
                  </p>
                </div>
                <VehicleStatusBadge status={liveVehicle.status} />
              </div>

              {/* Tarifs par catégorie */}
              <div className="border-t border-border bg-surface-muted/60 px-5 py-5 sm:px-6">
                <div className="flex flex-col gap-5 min-[400px]:flex-row min-[400px]:items-end min-[400px]:justify-between min-[400px]:gap-4">
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-foreground-faint">
                      {t.vehicleDetail.tarif}
                    </p>
                    <p className="mt-1 font-display text-[30px] font-extrabold leading-none tracking-[-0.03em] text-foreground tnum">
                      {formatMAD(liveVehicle.category.basePriceDay)}
                    </p>
                    <p className="mt-1.5 text-[11.5px] text-foreground-faint">{t.vehicleDetail.perDayHT}</p>
                  </div>
                  <dl className="text-start min-[400px]:text-end">
                    <dt className="flex items-center gap-1 text-[11px] text-foreground-faint min-[400px]:justify-end">
                      <Route className="h-3 w-3" aria-hidden="true" /> {t.vehicleDetail.days3to6}
                    </dt>
                    <dd className="text-[13px] font-semibold tabular-nums text-foreground">
                      {liveVehicle.category.price3to6Days ? `${formatMAD(liveVehicle.category.price3to6Days)} ${t.common.jul}` : "—"}
                    </dd>
                    <dt className="mt-2 flex items-center gap-1 text-[11px] text-foreground-faint min-[400px]:justify-end">
                      <Route className="h-3 w-3" aria-hidden="true" /> {t.vehicleDetail.days7}
                    </dt>
                    <dd className="text-[13px] font-semibold tabular-nums text-foreground">
                      {liveVehicle.category.price7plusDays ? `${formatMAD(liveVehicle.category.price7plusDays)} ${t.common.jul}` : "—"}
                    </dd>
                  </dl>
                </div>
              </div>

              <div className="px-5 pb-5 pt-5 sm:px-6 sm:pb-6">
                {bookable ? (
                                <Link href={`/reservation/${s}`} className="inline-flex select-none items-center justify-center gap-2 rounded-full font-semibold tracking-[-0.01em] transition-all duration-200 ease-out active:scale-[0.985] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-45 btn-satin text-white focus-visible:ring-red/35 h-12 px-7 text-[15px] sm:h-13 w-full">
                {t.vehicleDetail.bookThis}
              </Link>
                ) : (
                  <Button variant="outline" size="lg" disabled className="w-full">
                    {t.booking.unavailable}
                  </Button>
                )}
                <p aria-live="polite" className="mt-3 text-center text-[11px] text-foreground-faint">
                  {bookable ? `${t.common.from} · ${t.stats.tva}` : t.booking.unavailableMsg}
                </p>
              </div>
            </div>

            {/* Conditions */}
            <div className="panel mt-5 p-5 sm:p-6">
              <h3 className="flex items-center gap-2.5 font-display text-[15px] font-bold tracking-[-0.015em] text-foreground">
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
