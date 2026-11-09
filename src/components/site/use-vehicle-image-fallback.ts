"use client";

import { useCallback, useState } from "react";

/**
 * REPLI DES PHOTOS DE VÉHICULES — une seule logique, partagée.
 * ============================================================
 * POURQUOI CE HOOK EXISTE
 * -----------------------
 * Les photos de véhicules ne vivent pas dans `/public` : elles sont servies
 * à la demande par `GET /api/public/vehicles/<id>/image/<version>` (une data
 * URL base64 en base, ~557 Ko par véhicule). L'affichage passe donc par
 * l'optimiseur `/_next/image?url=%2Fapi%2Fpublic%2F…`.
 *
 * Cet optimiseur peut refuser TOUTES les variantes d'un coup, pour des
 * raisons qui n'ont rien à voir avec le fichier :
 *   · quota / facturation d'optimisation d'images de l'hébergeur
 *     (`402 OPTIMIZED_IMAGE_REQUEST_PAYMENT_REQUIRED` sur Vercel) ;
 *   · `sharp` indisponible ou installé pour une autre plateforme (400) ;
 *   · cache d'images invalide après un redéploiement.
 * L'image d'origine, elle, reste servie en 200. Sans seconde tentative,
 * CHAQUE carte basculait donc définitivement sur la plaque « initiales +
 * couleur » alors que la photo était parfaitement disponible.
 *
 * COMPORTEMENT
 * ------------
 *   optimisée → en cas d'échec, UNE seule tentative sur la source d'origine
 *   de LA MÊME photo (sans optimiseur) → si elle échoue aussi, `failed`.
 *
 * Aucune photo de substitution n'est jamais utilisée : on ne réessaie que
 * le chemin same-origin `/api/public/vehicles/<id>/image[/version]`.
 * Une nouvelle URL (photo remplacée → `updatedAt` change → nouvelle version)
 * repart de zéro, par l'optimiseur : une ancienne erreur ne colle donc
 * jamais à une nouvelle photo.
 */

/** Seul ce chemin est réessayé : jamais une autre photo, jamais un domaine tiers. */
const PUBLIC_VEHICLE_IMAGE =
  /^\/api\/public\/vehicles\/[^/?#\\]+\/image(?:\/[^/?#\\]+)?(?:[?#].*)?$/;

export type ImageAttempt = "optimized" | "original" | "failed";
type ErrorResult = Exclude<ImageAttempt, "optimized">;

/**
 * Décide de l'étape suivante après une erreur de chargement.
 * Exporté pour être testable sans navigateur (voir scripts/test).
 */
export function nextVehicleImageAttempt(
  src: string,
  attempt: ImageAttempt,
): ErrorResult {
  return attempt === "optimized" && PUBLIC_VEHICLE_IMAGE.test(src)
    ? "original"
    : "failed";
}

export function useVehicleImageFallback(src: string | null | undefined) {
  const [fallback, setFallback] = useState<{
    src: string;
    attempt: ErrorResult;
  } | null>(null);

  const attempt: ImageAttempt =
    src && fallback?.src === src ? fallback.attempt : "optimized";

  const onError = useCallback(() => {
    if (!src) return;
    const next = nextVehicleImageAttempt(src, attempt);
    // Garde-fou de développement : une photo qui échoue jusque-là ne doit
    // plus passer inaperçue. Jamais en production (console propre).
    if (process.env.NODE_ENV !== "production" && next === "failed") {
      console.warn(
        `[photo véhicule] l'optimiseur ET la source d'origine ont échoué pour ${src} — repli sur la plaque discrète.`,
      );
    }
    setFallback({ src, attempt: next });
  }, [src, attempt]);

  const onLoad = useCallback(() => {
    // Retour à la normale dès qu'un chargement réussit (ex. après un
    // redéploiement qui rétablit l'optimiseur).
    setFallback((current) => (current?.src === src ? null : current));
  }, [src]);

  return {
    useOriginal: attempt === "original",
    failed: attempt === "failed",
    onError,
    onLoad,
  };
}
