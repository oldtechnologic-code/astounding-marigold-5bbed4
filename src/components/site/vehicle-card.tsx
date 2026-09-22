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

export function VehicleImage({
  vehicle,
  className,
  sizes,
  imgClassName,
  priority = false,
  alt,
  quality,
  onMeasure,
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
  // Texte alternatif surchargé (ex. cadre de présentation de la flotte,
  // où la photo ne représente pas le véhicule source mais la flotte).
  alt?: string;
  // Qualité d'encodage surchargée (ex. affiche de flotte : 82 — une photo
  // portée en pleine largeur mérite mieux que la vignette 74 des cartes).
  quality?: number;
  // Dimensions naturelles de la photo, transmises au chargement (ex. cadre
  // de présentation de la flotte : le cadre adopte le ratio de la photo
  // pour ne jamais rogner les 3 voitures ni le logo).
  onMeasure?: (w: number, h: number) => void;
}) {
  const photoUrl = vehicle.imageUrl;
  // `loaded` est lié à l'URL : quand l'app de gestion remplace la photo,
  // l'URL versionnée change et l'ancienne image ne doit pas rester affichée
  // (l'optimiseur et le navigateur cachent une adresse stable).
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);
  const loaded = loadedUrl === photoUrl;
  const hasPhoto =
    !!photoUrl &&
    (photoUrl.startsWith("http") ||
      photoUrl.startsWith("/") ||
      photoUrl.startsWith("data:"));

  return (
    <div className={cn("relative overflow-hidden bg-surface-muted", className)}>
      {hasPhoto ? (
        <>
          {!loaded && <div className="skeleton absolute inset-0" aria-hidden="true" />}
          <Image
            key={photoUrl}
            src={photoUrl!}
            alt={alt ?? `${vehicle.brand} ${vehicle.model} — location ${vehicle.category.name} AHMED-RED-CARS`}
            fill
            priority={priority}
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : "auto"}
            quality={quality ?? 74}
            sizes={sizes ?? "(max-width: 640px) 90vw, (max-width: 1024px) 45vw, 33vw"}
            unoptimized={photoUrl!.startsWith("data:")}
            onLoad={(e) => {
              setLoadedUrl(photoUrl);
              onMeasure?.(e.currentTarget.naturalWidth, e.currentTarget.naturalHeight);
            }}
            className={cn(
              // Le cadrage reste neutre (object-center) pour TOUTES les
              // voitures : c'est ce qui rend la grille homogène. Le
              // mouvement au survol est porté par `.card-vehicle__media
              // img` (globals.css) — un seul endroit, donc jamais deux
              // échelles concurrentes sur la même photo.
              //
              // `.vehicle-photo` (et non `transition-opacity duration-500`)
              // porte le fondu de chargement : les utilitaires Tailwind
              // sont dans une couche SUPÉRIEURE à celle de la carte, et
              // écrasaient donc sa transition de `transform` — le zoom au
              // survol se faisait d'un coup, sans mouvement.
              "vehicle-photo h-full w-full object-cover object-center",
              loaded ? "opacity-100" : "opacity-0",
              imgClassName
            )}
          />
        </>
      ) : (
        <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[linear-gradient(155deg,#1d1d1f_0%,#131315_55%,#0d0d0e_100%)]">
          <div className="absolute inset-0 opacity-[0.07] [background-image:radial-gradient(circle_at_26%_22%,#ffffff_0,transparent_46%)]" aria-hidden="true" />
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
 * UNIFIED VEHICLE CARD SYSTEM
 * ------------------------------------------------------------
 * Every vehicle card follows exactly the same hierarchy:
 * [Availability badge]
 * [Vehicle image / visual area — 16/9]
 * Vehicle brand + model
 * CATEGORY · YEAR · COLOR
 * Transmission · Seats · Fuel   (one single line, icons included)
 * À PARTIR DE
 * PRICE MAD / jour
 * [Réserver →]
 *
 * Compact and consistent:
 * - border radius (panel = rounded-2xl)
 * - image ratio (aspect-[16/9] for all — a wide car shot, not a square)
 * - content padding (p-3.5 sm:p-4)
 * - specs on ONE line (transmission · seats · fuel), never three rows
 * - typography hierarchy
 * - button position (mt-auto, border-t)
 * - tight vertical rhythm (mt-2 / pt-2 / pt-2.5) so ~1.5–2 cards fit a phone screen
 * - terminology: Manuelle/Automatique, 5 Places, Essence...
 * - availability green dot preserved
 * - Réserver button unchanged
 * - mobile carousel: card width controlled by parent (w-[80%] shrink-0), no clip, smooth scroll preserved
 */

type CardVariant = "light" | "dark";

type VehicleForCard = PublicVehicle | Omit<PublicVehicle, "plate">;

interface UnifiedCardProps {
  vehicle: VehicleForCard;
  href: string;
  variant?: CardVariant;
  className?: string;
  priority?: boolean;
  // Optional pricing for search results (daily + total)
  pricing?: {
    dailyPriceHT: number;
    totalTTC?: number;
    days?: number;
  } | null;
  // Optional badge override (for availability search)
  availabilityLabel?: string;
  availabilityTone?: "success" | "info" | "amber" | "violet" | "danger";
}

function UnifiedVehicleCard({
  vehicle,
  href,
  variant = "light",
  className,
  priority = false,
  pricing = null,
  availabilityLabel,
  availabilityTone,
}: UnifiedCardProps) {
  const { t } = useI18n();
  const bookable = isVehicleBookable(vehicle.status);
  const isDark = variant === "dark";

  // Hiérarchie STRICTE de la carte : modèle + catégorie + transmission +
  // places + prix. Tout le reste (année, couleur, carburant, porte,
  // description) n'est pas supprimé — il glisse en seconde couche, au
  // survol, ou vit sur la page détaillée. Une carte ne raconte qu'une
  // seule chose : quelle voiture, à quel prix.
  const transLabel = TRANS_LABEL[vehicle.transmission] || vehicle.transmission;
  const fuelLabel = FUEL_LABEL[vehicle.fuelType] || vehicle.fuelType;
  const seatsLabel = `${vehicle.seats} places`;

  const dailyPrice = pricing?.dailyPriceHT ?? vehicle.category.basePriceDay;
  const statusLabel = availabilityLabel ?? statusLabelFrom(vehicle.status, t);
  const tone = availabilityTone ?? statusTone(vehicle.status);

  return (
    <Link
      href={href}
      className={cn(
        "card-vehicle group relative flex flex-col overflow-hidden rounded-2xl border",
        isDark ? "card-vehicle--night bg-charcoal" : "bg-surface",
        "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-red/30",
        className
      )}
      aria-label={`${vehicle.brand} ${vehicle.model} — ${statusLabel}`}
    >
      {/* Image area — 16/9 : un plan large de la voiture, pas un carré.
          Ratio unique pour toute la flotte : aucune voiture n'est
          cadrée différemment d'une autre. */}
      <div className="card-vehicle__media relative aspect-[16/9] w-full overflow-hidden bg-surface-muted">
        <VehicleImage
          vehicle={vehicle}
          className="h-full w-full"
          sizes="(max-width: 640px) 86vw, (max-width: 1024px) 46vw, 33vw"
          priority={priority}
          imgClassName="will-change-transform"
        />
        {/* Filet intérieur d'un demi-pixel : la photo est « montée » dans son
            cadre au lieu d'être posée dessus. Invisible, mais c'est lui qui
            fait propre sur les carrosseries claires. */}
        <span
          className={cn(
            "pointer-events-none absolute inset-0 z-[3] rounded-t-2xl ring-1 ring-inset",
            isDark ? "ring-white/[0.06]" : "ring-black/[0.06]",
          )}
          aria-hidden="true"
        />
        {/* Balayage de lumière : une seule passe rasant la carrosserie au
            survol, jamais en boucle. */}
        <span className="card-vehicle__sheen z-[1]" aria-hidden="true" />
        {/* Voile bas : le prix et le statut se lisent toujours sur la photo. */}
        <span
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] h-16 bg-[linear-gradient(180deg,rgba(8,8,10,0)_0%,rgba(8,8,10,0.42)_100%)] opacity-80"
          aria-hidden="true"
        />
        {/* Insigne d'état — forme raffinée, point animé, liseré champagne
            au survol. La teinte du point porte seule l'information.
            Typographie resserrée (10 px, capitales, interlettre courte) :
            une plaque d'atelier, pas une étiquette d'interface. */}
        <div className="absolute left-3 top-3 z-10">
          <span className="arc-badge-status tnum inline-flex items-center gap-1.5 rounded-full px-2.5 py-[3px] text-[10px] font-semibold uppercase tracking-[0.07em] text-white/90">
            <span
              className={cn("arc-badge-status__dot h-1.5 w-1.5 shrink-0 rounded-full", statusDot(vehicle.status))}
              aria-hidden="true"
            />
            {statusLabel}
          </span>
        </div>
        {/* Optional days badge for search results — top right, does not replace availability.
            Variante champagne : ici l'or porte une information (la durée),
            il ne décore pas. C'est le seul endroit de la carte où il écrit. */}
        {pricing?.days && (
          <div className="absolute right-3 top-3 z-10">
            <span className="arc-badge-status arc-badge-status--accent tnum inline-flex items-center rounded-full px-2.5 py-[3px] text-[10px] font-bold uppercase tracking-[0.07em]">
              {pricing.days} {pricing.days > 1 ? "jours" : "jour"}
            </span>
          </div>
        )}
      </div>

      {/* Content — padding resserré, flex-1 pour aligner le prix */}
      <div className="flex flex-1 flex-col p-3.5 sm:p-4">
        {/* Brand + Model */}
        <div>
          <h3 className={cn("arc-block-title line-clamp-2 text-[15.5px] sm:text-[16.5px]", isDark ? "text-ivory" : "text-foreground")}>
            {vehicle.brand} {vehicle.model}
          </h3>
          <div className="mt-1.5 flex items-center gap-1.5">
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2 py-[3px] text-[9.5px] font-bold uppercase tracking-[0.12em] transition-all duration-300",
                isDark
                  ? "bg-gold/15 text-gold-lift ring-1 ring-gold/30 group-hover:ring-gold/50"
                  : "bg-gold-soft text-gold-deep ring-1 ring-gold/30 group-hover:shadow-[0_2px_8px_-3px_rgba(201,164,76,0.4)] group-hover:ring-gold/55"
              )}
            >
              <span className="h-1 w-1 rounded-full bg-gold" aria-hidden="true" />
              {vehicle.category.name}
            </span>
          </div>
        </div>

        {/* Specs — transmission · places · carburant sur UNE seule ligne.
            Toute la ligne est une seconde couche sur les périphériques à
            souris : au doigt, l'information est là, telle quelle. */}
        <div className={cn("mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 border-t pt-2", isDark ? "border-white/[0.07]" : "border-border")}>
          <span className={cn("inline-flex items-center gap-1.5 text-[11.5px] font-medium", isDark ? "text-on-night-soft" : "text-foreground-soft")}>
            <Settings2 className={cn("h-3.5 w-3.5 shrink-0", isDark ? "text-on-night-faint" : "text-foreground-faint")} strokeWidth={1.8} aria-hidden="true" />
            {transLabel}
          </span>
          <span className={cn("inline-flex items-center gap-1.5 text-[11.5px] font-medium", isDark ? "text-on-night-soft" : "text-foreground-soft")}>
            <Users className={cn("h-3.5 w-3.5 shrink-0", isDark ? "text-on-night-faint" : "text-foreground-faint")} strokeWidth={1.8} aria-hidden="true" />
            {seatsLabel}
          </span>
          <span className={cn("card-vehicle__reveal inline-flex items-center gap-1.5 text-[11.5px] font-medium", isDark ? "text-on-night-soft" : "text-foreground-soft")}>
            <Fuel className={cn("h-3.5 w-3.5 shrink-0", isDark ? "text-on-night-faint" : "text-foreground-faint")} strokeWidth={1.8} aria-hidden="true" />
            {fuelLabel}
          </span>
        </div>

        {/* Price area — identical treatment, always visible, mt-auto keeps button aligned, responsive at 320px */}
        <div className={cn("relative mt-auto border-t pt-3", isDark ? "border-white/[0.07]" : "border-border")}>
          {/* Liseré champagne : il ne s'allume qu'au survol, sur la ligne
              de séparation prix / caractéristiques. */}
          <span
            className="rule-gold absolute inset-x-0 -top-px h-px opacity-0 transition-opacity duration-500 group-hover:opacity-100"
            aria-hidden="true"
          />
          <p className={cn("text-[10px] font-semibold uppercase tracking-[0.14em]", isDark ? "text-on-night-faint" : "text-foreground-faint")}>À partir de</p>
          <div className="mt-1 flex flex-wrap items-end justify-between gap-2 sm:gap-3">
            <p className={cn("min-w-0 font-display text-[18px] font-extrabold leading-none tracking-[-0.035em] tnum transition-colors duration-300 sm:text-[20px]", isDark ? "text-ivory group-hover:text-gold-lift" : "text-foreground group-hover:text-red-deep")}>
              <span className="break-words">{formatMAD(dailyPrice)}</span>
              <span className={cn("ms-1 align-middle text-[11px] font-medium tracking-normal", isDark ? "text-on-night-faint" : "text-foreground-faint")}>/ jour</span>
            </p>
            <span
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-[11.5px] font-semibold transition-all duration-300 ease-out sm:px-3.5 sm:py-1.5 sm:text-[12.5px]",
                bookable
                  ? "btn-satin text-white ring-1 ring-gold/35 group-hover:ring-gold/60 group-hover:shadow-[0_12px_24px_-12px_rgba(201,164,76,0.35)] group-hover:-translate-y-px"
                  : isDark
                    ? "border border-white/15 text-ivory group-hover:border-gold/45"
                    : "border border-border-strong text-foreground group-hover:border-gold/60"
              )}
            >
              {bookable ? t.common.reserve : t.common.seeDetails}
              <ArrowRight
                className="rtl-flip h-3.5 w-3.5 transition-transform duration-300 ease-out group-hover:translate-x-0.5"
                strokeWidth={2.2}
                aria-hidden="true"
              />
            </span>
          </div>
          {/* Optional total for search results — does not break hierarchy, just extra transparency */}
          {pricing?.totalTTC && pricing?.days && (
            <p className={cn("mt-1.5 text-[11px] font-medium tnum", isDark ? "text-on-night-faint" : "text-foreground-faint")}>
              {pricing.days} {pricing.days > 1 ? "jours" : "jour"} · Total {formatMAD(pricing.totalTTC)} TTC
            </p>
          )}
        </div>
      </div>
    </Link>
  );
}

// Primary card used across site (fleet explorer, showroom)
export function VehicleCard({ vehicle, className, priority = false }: { vehicle: VehicleForCard; className?: string; priority?: boolean }) {
  const href = `/vehicules/${vehicleSlug(vehicle)}`;
  return <UnifiedVehicleCard vehicle={vehicle} href={href} variant="light" className={className} priority={priority} />;
}

// Light variant with pricing for search results — keeps same hierarchy but shows daily + total
export function VehicleCardWithPricing({
  vehicle,
  href,
  pricing,
  className,
}: {
  vehicle: VehicleForCard;
  href: string;
  pricing: { dailyPriceHT: number; totalTTC: number; days: number } | null;
  className?: string;
}) {
  return <UnifiedVehicleCard vehicle={vehicle} href={href} variant="light" pricing={pricing} className={className} />;
}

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
