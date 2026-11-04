"use client";

import { useEffect, useState } from "react";
import Image from "next/image";

/**
 * IMAGE SÉCURISÉE DES SECTIONS D'ACCUEIL — protection anti-zone-vide
 * ------------------------------------------------------------
 * Enveloppe `next/image` pour les photos de flotte des sections
 * « Faites tourner la flotte » et « Par usage » :
 *
 *   · `width`/`height` explicites quand les dimensions sont connues
 *     (aucun agrandissement au-delà de la taille native ; sinon `fill`
 *     avec `sizes`, le conteneur fixant le cadrage) ;
 *   · `loading="lazy"` sauf première image visible (`eager`), `decoding="async"` ;
 *   · si l'URL est absente OU si le chargement échoue (onError), la zone
 *     n'est jamais vide : fond dégradé sombre neutre aux proportions du
 *     conteneur, nom du véhicule en filigrane discret, et l'erreur est
 *     journalisée en console pour ne plus passer inaperçue.
 */
export interface SafeFleetImageProps {
  /** URL de la photo (chemin relatif, API publique ou import statique). */
  src: string | null | undefined;
  /** Dimensions natives connues (évite tout upscaling). */
  width?: number | null;
  height?: number | null;
  alt: string;
  sizes: string;
  /** Première image visible de la section : chargement eager. */
  eager?: boolean;
  className?: string;
  /** Nom affiché en filigrane si la photo manque ou échoue. */
  watermark?: string;
  /** Contexte pour le message de console (ex. « showroom HYUNDAI Tucson »). */
  context?: string;
}

export function SafeFleetImage({
  src,
  width,
  height,
  alt,
  sizes,
  eager = false,
  className,
  watermark,
  context = "home",
}: SafeFleetImageProps) {
  const [failed, setFailed] = useState(false);
  const usableSrc = typeof src === "string" && src.trim() ? src : null;
  const broken = !usableSrc || failed;

  useEffect(() => {
    if (!usableSrc) {
      console.error(`[${context}] photo absente : aucune URL fournie, affichage du fond de repli.`, {
        watermark,
      });
    } else if (failed) {
      console.error(`[${context}] chargement de la photo échoué : ${usableSrc}`, { watermark });
    }
  }, [usableSrc, failed, context, watermark]);

  if (broken) {
    return (
      <span className="hm-safe-fallback" role="img" aria-label={alt || undefined}>
        {watermark ? (
          <span className="hm-safe-fallback__watermark" aria-hidden="true">
            {watermark}
          </span>
        ) : null}
      </span>
    );
  }

  const hasDims =
    typeof width === "number" &&
    Number.isFinite(width) &&
    width > 0 &&
    typeof height === "number" &&
    Number.isFinite(height) &&
    height > 0;

  return (
    <Image
      src={usableSrc!}
      alt={alt}
      {...(hasDims ? { width, height } : { fill: true })}
      sizes={sizes}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      className={className}
      onError={() => setFailed(true)}
    />
  );
}
