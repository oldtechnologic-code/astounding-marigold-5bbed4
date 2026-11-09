"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState, type ReactNode } from "react";
import { Fuel, Settings2, Users, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatMAD } from "@/lib/format";
import { useI18n } from "@/components/site/i18n-provider";
import { specLabels, vehicleAlt } from "@/lib/vehicle-labels";
import type { PublicVehicle } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { vehicleSlug } from "@/lib/utils";
import { isVehicleBookable } from "@/lib/vehicle-status";
import { BrandEmblem } from "@/components/site/brand-emblem";
import { FleetVehicleCard } from "@/components/site/fleet-vehicle-card";
import { useVehicleImageFallback } from "@/components/site/use-vehicle-image-fallback";

/* Libellés EXPORTÉS : ce sont les seuls du site à traduire les valeurs brutes
   de la base (`fuelType`, `transmission`). Toute autre surface qui affiche ces
   deux caractéristiques — par exemple les lignes compactes « également
   disponibles » du configurateur de la page d'accueil — importe CES tables
   au lieu d'en écrire une seconde : une valeur ajoutée en base se traduit
   alors partout d'un coup. */
export const FUEL_LABEL: Record<string, string> = {
  essence: "Essence",
  diesel: "Diesel",
  hybride: "Hybride",
  électrique: "Électrique",
  electric: "Électrique",
};

export const TRANS_LABEL: Record<string, string> = {
  manuelle: "Manuelle",
  automatique: "Automatique",
};

export { specLabels, vehicleAlt } from "@/lib/vehicle-labels";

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
 * REPLI DE PHOTO — la seule version autorisée sur le site.
 * --------------------------------------------------------
 * Un aplat sombre, et le NOM du véhicule en petit, discret, en HAUT de la
 * zone photo : jamais d'initiales géantes, jamais de mot de couleur au
 * centre, jamais superposé au titre ni aux textes de la carte (il occupe
 * une bande de 40 px en haut, là où aucun contenu éditorial ne se trouve).
 *
 * La hauteur vient du conteneur (ratio réservé en CSS) : ce repli ne
 * provoque donc aucun décalage de mise en page, qu'il remplace une photo
 * en cours de chargement ou une photo réellement indisponible.
 */
export function VehiclePhotoFallback({
  name,
  className,
}: {
  name: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative flex h-full w-full items-start justify-start overflow-hidden bg-graphite",
        className,
      )}
      data-vehicle-photo-fallback=""
      aria-hidden="true"
    >
      <span className="absolute inset-x-0 top-0 h-px bg-white/10" aria-hidden="true" />
      <span className="mt-4 line-clamp-1 max-w-[calc(100%-2rem)] px-4 text-[0.625rem] font-medium uppercase leading-none tracking-[0.18em] text-ivory/45">
        {name}
      </span>
    </div>
  );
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
  fallback,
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
  // État vide surchargé (facultatif) : un appelant qui a besoin d'un repli
  // plus discret que la plaque « initiales + couleur » peut le fournir.
  // Par défaut, le repli historique est conservé à l'identique — aucune
  // autre surface n'est modifiée.
  fallback?: ReactNode;
}) {
  const { locale } = useI18n();
  const labels = specLabels(locale);
  const photoUrl = vehicle.imageUrl;
  // `loaded` est lié à l'URL : quand l'app de gestion remplace la photo,
  // l'URL versionnée change et l'ancienne image ne doit pas rester affichée
  // (l'optimiseur et le navigateur cachent une adresse stable).
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);
  // Échec de l'optimiseur → UNE seconde tentative sur la source d'origine
  // de la même photo (voir use-vehicle-image-fallback). Sans cela, une seule
  // erreur d'optimiseur (quota Vercel, `sharp` absent) figeait TOUTES les
  // cartes sur la plaque « initiales + couleur » alors que la photo était
  // disponible. Une nouvelle URL de photo repart de zéro.
  const {
    useOriginal,
    failed,
    onError: handleImageError,
    onLoad: handleImageLoad,
  } = useVehicleImageFallback(photoUrl);
  const loaded = loadedUrl === photoUrl;

  // GARDE-FOU (développement uniquement) : une URL vide ou d'un schéma
  // inattendu ne doit plus passer inaperçue — c'est exactement ce qui
  // produisait des cartes entièrement en repli sans le moindre message.
  // Jamais en production : la console du site public reste propre.
  useEffect(() => {
    if (process.env.NODE_ENV === "production") return;
    if (photoUrl == null) return; // véhicule réellement sans photo : normal
    const looksResolvable =
      photoUrl.startsWith("http") ||
      photoUrl.startsWith("/") ||
      photoUrl.startsWith("data:");
    if (!looksResolvable) {
      console.warn(
        `[photo véhicule] URL inexploitable pour ${vehicle.brand} ${vehicle.model} :`,
        JSON.stringify(photoUrl),
      );
    }
  }, [photoUrl, vehicle.brand, vehicle.model]);

  const hasPhoto =
    !!photoUrl &&
    !failed &&
    (photoUrl.startsWith("http") ||
      photoUrl.startsWith("/") ||
      photoUrl.startsWith("data:"));

  return (
    <div className={cn("relative overflow-hidden bg-surface-muted", className)}>
      {hasPhoto ? (
        <>
          {!loaded && <div className="skeleton absolute inset-0" aria-hidden="true" />}
          <Image
            key={`${photoUrl}:${useOriginal ? "original" : "optimized"}`}
            src={photoUrl!}
            alt={alt ?? vehicleAlt(vehicle, locale)}
            fill
            priority={priority}
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : "auto"}
            quality={quality ?? 74}
            sizes={sizes ?? "(max-width: 640px) 90vw, (max-width: 1024px) 45vw, 33vw"}
            unoptimized={photoUrl!.startsWith("data:") || useOriginal}
            onLoad={(e) => {
              setLoadedUrl(photoUrl);
              handleImageLoad();
              onMeasure?.(e.currentTarget.naturalWidth, e.currentTarget.naturalHeight);
            }}
            onError={handleImageError}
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
      ) : fallback != null ? (
        fallback
      ) : (
        <VehiclePhotoFallback
          name={`${vehicle.brand} ${vehicle.model}`.trim()}
        />
      )}
    </div>
  );
}

/**
 * CARTE VÉHICULE — « la flotte »
 * ------------------------------------------------------------
 * Hiérarchie unique pour toutes les cartes :
 *
 *   ┌──────────────────────────────────────────────┐
 *   │ [● DISPONIBLE]                  [CATÉGORIE]  │  ← photo 7:5
 *   │                                              │    object-cover,
 *   │ ░░░░░░░ voile 80 px (transparent → 75 %) ░░░ │    cadrage centré
 *   │ Marque Modèle                                │  ← 20 px, blanc
 *   └──────────────────────────────────────────────┘
 *   │   ⚙︎        │    👥     │    ⛽︎    │  ← 3 colonnes égales,
 *   │ Manuelle   │ 5 places  │ Essence  │    séparateurs verticaux
 *   À PARTIR DE                          [Réserver →]  ← même ligne,
 *   250 MAD / jour                                        centré vert.
 *
 * Toutes les couleurs vivent dans `.vcard` (globals.css) sous forme de
 * variables : la variante sombre (`.vcard--night`, ou un ancêtre
 * `.dark` / `[data-theme="dark"]`) ne fait que les redéfinir.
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
    dailyRate: number;
    total?: number;
    days?: number;
  } | null;
  // Optional badge override (for availability search)
  availabilityLabel?: string;
  availabilityTone?: "success" | "info" | "amber" | "violet" | "danger";
  /** Alternate presentation used only by the home-page fleet carousel on mobile. */
  mobileShowroom?: boolean;
}

function UnifiedVehicleCard({
  vehicle,
  href,
  variant = "light",
  className,
  priority = false,
  pricing = null,
  availabilityLabel,
  mobileShowroom = false,
}: UnifiedCardProps) {
  const { t, locale } = useI18n();
  const bookable = isVehicleBookable(vehicle.status);
  const isDark = variant === "dark";

  const labels = specLabels(locale);
  const transLabel = labels.trans(vehicle.transmission) || vehicle.transmission;
  const fuelLabel = labels.fuel(vehicle.fuelType) || vehicle.fuelType;
  const seatsLabel = labels.seats(vehicle.seats);

  const dailyPrice = pricing?.dailyRate ?? vehicle.category.basePriceDay;
  const statusLabel = availabilityLabel ?? statusLabelFrom(vehicle.status, t);
  const vehicleName = `${vehicle.brand} ${vehicle.model}`;

  const specs = [
    { key: "trans", icon: Settings2, label: transLabel },
    { key: "seats", icon: Users, label: seatsLabel },
    { key: "fuel", icon: Fuel, label: fuelLabel },
  ];

  return (
    <Card
      className={cn(
        "card-vehicle vcard group relative gap-0 overflow-hidden py-0 shadow-none",
        isDark && "vcard--night",
        "focus-within:ring-[3px] focus-within:ring-ink/45",
        className
      )}
    >
      {/* Lien étiré : toute la carte reste cliquable, un seul arrêt de tabulation. */}
      <Link
        href={href}
        className="absolute inset-0 z-20 rounded-[inherit] outline-none"
        aria-label={`${vehicleName} — ${statusLabel}`}
      />
      {/* Photo — 7:5, object-cover, cadrage centré inchangé pour TOUTE la flotte. */}
      <div className="card-vehicle__media relative aspect-[4/3] w-full overflow-hidden">
        <VehicleImage
          vehicle={vehicle}
          className="h-full w-full"
          sizes="(max-width: 640px) 86vw, (max-width: 1024px) 46vw, 33vw"
          priority={priority}
          imgClassName="will-change-transform"
        />
        {/* Balayage de lumière : une seule passe au survol. */}
        <span className="card-vehicle__sheen z-[1]" aria-hidden="true" />
        {/* Voile bas : transparent → noir 75 %, 80 px — porte le nom. */}
        <span className="vcard__veil pointer-events-none absolute inset-x-0 bottom-0 z-[2]" aria-hidden="true" />
        {/* Filet intérieur : la photo est « montée » dans son cadre. */}
        <span className="vcard__frame pointer-events-none absolute inset-0 z-[3]" aria-hidden="true" />

        {/* Nom — bas gauche de la photo : 14 px du bord gauche, 14 px du bas.
            Le dégagement l'empêche de toucher le bas de la voiture. */}
        <h3 className="vcard__name absolute bottom-[14px] start-[14px] end-[14px] z-[4] flex items-center gap-2 line-clamp-2">
          <BrandEmblem brand={vehicle.brand} className="vehicle-brand-emblem shrink-0" />
          <span className="min-w-0">{vehicleName}</span>
        </h3>

        {/* Pastilles — statut en haut à gauche, catégorie en haut à
            droite, toutes deux à 10 px des bords. La catégorie cède la
            passe sous le statut (toujours à droite) si la carte est trop
            étroite pour les deux — jamais tronquée. */}
        <div className="vcard__badges absolute inset-x-[10px] top-[10px] z-10 flex flex-wrap items-start justify-between gap-1.5">
          <Badge tone={statusTone(vehicle.status)} dot className="shrink-0 bg-white/95">
            {statusLabel}
          </Badge>
          <Badge tone="neutral" className="ms-auto bg-white/95 text-foreground">
            {labels.category(vehicle.category.name)}
          </Badge>
        </div>
      </div>

      {mobileShowroom && (
        <div className="vcard__mobile-showroom">
          <div className="vcard__mobile-showroom-head">
            <h3 className="vcard__mobile-showroom-name">{vehicleName}</h3>
            <p className="vcard__mobile-showroom-price tnum">
              <span>{formatMAD(dailyPrice, locale)}</span>
              <span className="vcard__mobile-showroom-per">{t.home.fleetCardPerDay}</span>
            </p>
          </div>
          <p className="vcard__mobile-showroom-specs" lang={labels.lang}>
            <span>{transLabel}</span>
            <span aria-hidden="true">·</span>
            <span>{seatsLabel}</span>
            <span aria-hidden="true">·</span>
            <span>{fuelLabel}</span>
          </p>
          {/* Variante pilotée par le STATUT, jamais par la place : une seule
              action pleine par carte (48 px, bouton de carte partagé). */}
          <span
            className={cn(
              "vcard__mobile-showroom-cta btn-card",
              bookable ? "btn-primary" : "btn-secondary",
            )}
          >
            {bookable ? t.common.reserve : t.common.seeDetails}
          </span>
        </div>
      )}

      {/* Zone d'informations — 14 px en haut, 18 px en bas, 16 px sur les côtés. */}
      <div className="vcard__desktop-info flex flex-1 flex-col px-4 pb-[18px] pt-[14px]">
        {/* Caractéristiques — 3 colonnes égales, icône au-dessus du texte. */}
        <ul className="vcard__specs grid grid-cols-3" aria-label={t.a11y.specs}>
          {specs.map(({ key, icon: Icon, label }) => (
            <li key={key} className="vcard__spec flex min-w-0 flex-col items-center text-center">
              <Icon className="vcard__spec-icon h-[22px] w-[22px] shrink-0" strokeWidth={1.5} fill="none" aria-hidden="true" />
              <span className="vcard__spec-label" lang={labels.lang}>{label}</span>
            </li>
          ))}
        </ul>

        {/* Prix à gauche, bouton à droite — 16 px sous les caractéristiques. */}
        <div className="mt-auto pt-[16px]">
          {/* Ligne prix + bouton : une seule ligne (bouton à droite, centré
              verticalement). Sous 280 px de largeur de carte, `.vcard__row`
              (globals.css) repasse le bouton sous le prix, en pleine largeur. */}
          <div className="vcard__row flex items-center justify-between gap-x-3">
            <div className="vcard__pricing min-w-0">
              <p className="vcard__from">{t.common.from}</p>
              <p className="mt-1 flex items-baseline gap-x-1 whitespace-nowrap leading-none">
                <span className="vcard__price tnum">{formatMAD(dailyPrice, locale)}</span>
                <span className="vcard__per">{t.home.fleetCardPerDay}</span>
              </p>
            </div>
            <span
              className={cn(
                "vcard__cta btn-card shrink-0",
                bookable ? "btn-primary" : "btn-secondary"
              )}
            >
              {bookable ? t.common.reserve : t.common.seeDetails}
              <ArrowRight
                className="rtl-flip h-4 w-4 transition-transform duration-300 ease-out group-hover:translate-x-0.5"
                strokeWidth={2.2}
                aria-hidden="true"
              />
            </span>
          </div>
          {/* Total pour les résultats de recherche (dates connues). */}
          {pricing?.total != null && pricing?.days && (
            <p className="vcard__total tnum mt-2">
              {pricing.days} {pricing.days > 1 ? "jours" : "jour"} · Total {formatMAD(pricing.total, locale)} TTC
            </p>
          )}
        </div>
      </div>
    </Card>
  );
}

// Primary card used across site (fleet explorer, showroom)
export function VehicleCard({
  vehicle,
  className,
  priority = false,
  mobileShowroom = false,
}: {
  vehicle: VehicleForCard;
  className?: string;
  priority?: boolean;
  mobileShowroom?: boolean;
}) {
  const href = `/vehicules/${vehicleSlug(vehicle)}`;
  return (
    <UnifiedVehicleCard
      vehicle={vehicle}
      href={href}
      variant="light"
      className={className}
      priority={priority}
      mobileShowroom={mobileShowroom}
    />
  );
}

// Light variant with pricing for search results — reuses the compact fleet card (`results` variant)
export function VehicleCardWithPricing({
  vehicle,
  href,
  pricing,
  priority = false,
  className,
}: {
  vehicle: VehicleForCard;
  href: string;
  pricing: { dailyRate: number; total: number; days: number } | null;
  priority?: boolean;
  className?: string;
}) {
  return (
    <FleetVehicleCard
      vehicle={vehicle}
      variant="results"
      reserveHref={href}
      pricing={pricing}
      priority={priority}
      className={className}
    />
  );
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
