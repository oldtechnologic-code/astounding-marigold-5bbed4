"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { Fuel, Settings2, Users, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatMAD } from "@/lib/format";
import { useI18n } from "@/components/site/i18n-provider";
import type { PublicVehicle } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { vehicleSlug } from "@/lib/utils";
import { isVehicleBookable } from "@/lib/vehicle-status";

const FUEL_LABEL: Record<string, string> = {
  essence: "Essence",
  diesel: "Diesel",
  hybride: "Hybride",
  électrique: "Électrique",
  electric: "Électrique",
};
const TRANS_LABEL: Record<string, string> = {
  manuelle: "Manuelle",
  automatique: "Automatique",
};

/**
 * Statut de flotte — un seul signal coloré par état, à basse saturation.
 * Le sens est porté par le libellé ; la teinte ne fait que le confirmer.
 * Aucune couleur hors de la gamme sourde de la marque.
 */
function statusDot(status: string): string {
  if (status === "available") return "bg-[#8FD6AE]";
  if (status === "rented") return "bg-[#9CBED8]";
  if (status === "maintenance") return "bg-[#E3BE7C]";
  if (status === "reserved") return "bg-[#BFAFDE]";
  return "bg-white/50";
}

export function statusTone(status: string): "success" | "info" | "amber" | "violet" | "danger" {
  if (status === "available") return "success";
  if (status === "rented") return "info";
  if (status === "maintenance") return "amber";
  if (status === "reserved") return "violet";
  return "danger";
}

export function statusLabelFrom(status: string, t: any): string {
  const map: Record<string, string> = {
    available: t?.vehicleStatus?.available ?? "Disponible",
    rented: t?.vehicleStatus?.rented ?? "En location",
    maintenance: t?.vehicleStatus?.maintenance ?? "En maintenance",
    reserved: t?.vehicleStatus?.reserved ?? "Réservé",
  };
  return map[status] ?? t?.vehicleStatus?.out ?? "Hors service";
}

/**
 * Média véhicule — photo réelle si disponible, plaque monogramme sinon.
 * Le ratio est imposé par l'appelant : toutes les cartes de la flotte
 * partagent exactement le même cadre, quel que soit le fichier source.
 *
 * Le type est volontairement structurel (et non `PublicVehicle`) : les
 * résultats de recherche, qui n'exposent pas la plaque, doivent pouvoir
 * réutiliser exactement le même rendu.
 */
export function VehicleImage({
  vehicle,
  className,
  sizes,
  imgClassName,
  priority = false,
}: {
  vehicle: {
    brand: string;
    model: string;
    color: string | null;
    imageUrl: string | null;
    category: { name: string };
  };
  className?: string;
  sizes?: string;
  imgClassName?: string;
  priority?: boolean;
}) {
  const [loaded, setLoaded] = useState(false);
  // Photo réelle si : URL http(s), route interne (/api/public/vehicles/<id>/image
  // → base64 décodé côté serveur) ou data URL directe.
  const hasPhoto =
    !!vehicle.imageUrl &&
    (vehicle.imageUrl.startsWith("http") ||
      vehicle.imageUrl.startsWith("/") ||
      vehicle.imageUrl.startsWith("data:"));

  return (
    <div className={cn("relative overflow-hidden bg-surface-muted", className)}>
      {hasPhoto ? (
        <>
          {!loaded && <div className="skeleton absolute inset-0" aria-hidden="true" />}
          <Image
            src={vehicle.imageUrl!}
            alt={`${vehicle.brand} ${vehicle.model} — location ${vehicle.category.name} AHMED-RED-CARS`}
            fill
            priority={priority}
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : "auto"}
            quality={74}
            sizes={sizes ?? "(max-width: 640px) 90vw, (max-width: 1024px) 45vw, 33vw"}
            unoptimized={vehicle.imageUrl!.startsWith("data:")}
            onLoad={() => setLoaded(true)}
            className={cn(
              "h-full w-full object-cover object-center transition-[transform,opacity] duration-700 ease-out",
              "motion-safe:group-hover:scale-[1.035]",
              loaded ? "opacity-100" : "opacity-0",
              imgClassName
            )}
          />
        </>
      ) : (
        // Plaque studio : dégradé d'encre + monogramme, aucun faux visuel.
        <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[linear-gradient(155deg,#1d1d1f_0%,#131315_55%,#0d0d0e_100%)]">
          <div
            className="absolute inset-0 opacity-[0.07] [background-image:radial-gradient(circle_at_26%_22%,#ffffff_0,transparent_46%)]"
            aria-hidden="true"
          />
          <span className="absolute inset-x-8 top-0 h-px bg-white/10" aria-hidden="true" />
          <div className="relative flex flex-col items-center gap-2">
            <span className="font-display text-[1.5rem] font-extrabold uppercase leading-none tracking-[0.1em] text-ivory/90">
              {vehicle.brand.charAt(0)}
              {vehicle.model.charAt(0)}
            </span>
            <span className="h-px w-6 bg-red/70" aria-hidden="true" />
            <span className="text-[8.5px] font-semibold uppercase tracking-[0.24em] text-ivory/35">
              {vehicle.color || vehicle.category.name}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Carte véhicule — le véhicule est le sujet.
 *
 * Hiérarchie : photo (cadre identique pour toute la flotte) → nom →
 * catégorie et millésime → informations techniques → prix → action.
 * Aucune ombre portée superflue, aucun badge décoratif : le statut et le
 * prix sont les deux seuls signaux, et ils sont hiérarchisés.
 *
 * `className` permet à l'appelant de piloter la largeur du cadre (rail
 * aimanté sur mobile, colonne de grille sur desktop) — la carte ne
 * connaît pas son contenant.
 */
export function VehicleCard({
  vehicle,
  className,
  priority = false,
}: {
  vehicle: PublicVehicle;
  className?: string;
  priority?: boolean;
}) {
  const { t } = useI18n();
  const href = `/vehicules/${vehicleSlug(vehicle)}`;
  const bookable = isVehicleBookable(vehicle.status);

  return (
    <Link
      href={href}
      className={cn(
        "group panel panel-interactive flex flex-col overflow-hidden focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-red/30",
        className,
      )}
      aria-label={`${vehicle.brand} ${vehicle.model} — ${statusLabelFrom(vehicle.status, t)}`}
    >
      <div className="relative">
        <VehicleImage
          vehicle={vehicle}
          className="aspect-[4/3] w-full"
          sizes="(max-width: 640px) 86vw, (max-width: 1024px) 46vw, 33vw"
          priority={priority}
        />
        {/* Un seul signal posé sur la photo : la disponibilité. */}
        <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
          <span
            aria-live="polite"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-black/60 px-2.5 py-1 text-[10.5px] font-semibold tracking-[0.01em] text-white/90 backdrop-blur-md"
          >
            <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", statusDot(vehicle.status))} aria-hidden="true" />
            {statusLabelFrom(vehicle.status, t)}
          </span>
        </div>
      </div>

      {/* Bloc d'informations — compact sur mobile (le pouce d'abord :
          paddings resserrés, specs sur une rangée serrée, prix rapproché
          du filet), aéré dès `sm`. Le cadre photo (aspect 4/3) est inchangé. */}
      <div className="flex flex-1 flex-col px-3.5 pb-3 pt-2.5 sm:p-5">
        <h3 className="font-display text-[16px] font-bold leading-tight tracking-[-0.025em] text-foreground sm:text-[17px] sm:leading-snug">
          {vehicle.brand} {vehicle.model}
        </h3>
        <p className="mt-1 text-[10.5px] font-medium uppercase leading-snug tracking-[0.12em] text-foreground-faint sm:mt-1.5">
          {vehicle.category.name}
          <span className="mx-1.5 text-border-strong" aria-hidden="true">/</span>
          <span className="tabular-nums">{vehicle.year}</span>
          {vehicle.color && (
            <>
              <span className="mx-1.5 text-border-strong" aria-hidden="true">/</span>
              {vehicle.color}
            </>
          )}
        </p>

        <div className="mb-3 mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] leading-snug text-foreground-soft sm:mb-5 sm:mt-3.5 sm:gap-x-4 sm:gap-y-2 sm:text-[12px]">
          <span className="inline-flex items-center gap-1 whitespace-nowrap sm:gap-1.5">
            <Settings2 className="h-3 w-3 shrink-0 text-foreground-faint sm:h-3.5 sm:w-3.5" strokeWidth={1.8} />
            {TRANS_LABEL[vehicle.transmission] || vehicle.transmission}
          </span>
          <span className="inline-flex items-center gap-1 whitespace-nowrap sm:gap-1.5">
            <Users className="h-3 w-3 shrink-0 text-foreground-faint sm:h-3.5 sm:w-3.5" strokeWidth={1.8} />
            {vehicle.seats} {t.vehicleDetail.seats}
          </span>
          <span className="inline-flex items-center gap-1 whitespace-nowrap sm:gap-1.5">
            <Fuel className="h-3 w-3 shrink-0 text-foreground-faint sm:h-3.5 sm:w-3.5" strokeWidth={1.8} />
            {FUEL_LABEL[vehicle.fuelType] || vehicle.fuelType}
          </span>
        </div>

        <div className="mt-auto flex flex-nowrap items-end justify-between gap-2 border-t border-border pt-2.5 sm:gap-3 sm:pt-4">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-foreground-faint">
              {t.common.from}
            </p>
            <p className="mt-0.5 font-display text-[18px] font-extrabold leading-none tracking-[-0.03em] text-foreground tnum sm:mt-1 sm:text-[20px]">
              {formatMAD(vehicle.category.basePriceDay)}
              <span className="ms-1 align-middle text-[10.5px] font-medium tracking-normal text-foreground-faint sm:text-[11px]">
                {t.common.perDay}
              </span>
            </p>
          </div>
          <span
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-[12px] font-semibold transition-colors duration-200 sm:px-3.5 sm:py-2 sm:text-[12.5px]",
              bookable
                ? "bg-red text-white group-hover:bg-red-deep"
                : "border border-border-strong text-foreground",
            )}
          >
            {bookable ? t.common.reserve : t.common.seeDetails}
            <ArrowRight
              className="rtl-flip h-3 w-3 transition-transform duration-300 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5 sm:h-3.5 sm:w-3.5"
              strokeWidth={2.2}
              aria-hidden="true"
            />
          </span>
        </div>
      </div>
    </Link>
  );
}

/** Badge de statut sur fond clair (fiche véhicule). */
export function VehicleStatusBadge({ status }: { status: string }) {
  const { t } = useI18n();
  return (
    <span aria-live="polite">
      <Badge tone={statusTone(status)} dot>
        {statusLabelFrom(status, t)}
      </Badge>
    </span>
  );
}
