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
 * CHAQUE carte basculait définitivement sur la plaque de repli alors que la
 * photo était parfaitement disponible.
 *
 * RÈGLE ABSOLUE — AUCUNE BOUCLE
 * ----------------------------
 * La machine d'état est STRICTEMENT MONOTONE :
 *
 *     optimized ──erreur──► original ──erreur──► failed   (état terminal)
 *
 *   · un `onLoad` ne remet JAMAIS l'état en arrière ;
 *   · `failed` est définitif pour une URL donnée ;
 *   · `loaded` ne repasse jamais à `false`.
 *
 * L'ancienne version remettait l'état à `null` dans `onLoad` : quand la
 * variante optimisée échouait alors que la source d'origine chargeait, le
 * composant repartait de `optimized`, échouait, retombait sur l'original…
 * indéfiniment — c'est exactement le clignotement observé (un aller-retour
 * par aller-retour réseau, sur les deux carrousels à la fois).
 *
 * Aucune photo de substitution n'est jamais utilisée : on ne réessaie que
 * le chemin same-origin `/api/public/vehicles/<id>/image[/version]`.
 * Une nouvelle URL (photo remplacée → `updatedAt` change → nouvelle version)
 * repart de `optimized` : une ancienne erreur ne colle jamais à une photo
 * neuve, et l'URL ne contient aucun paramètre variable.
 */

/** Seul ce chemin est réessayé : jamais une autre photo, jamais un domaine tiers. */
const PUBLIC_VEHICLE_IMAGE =
  /^\/api\/public\/vehicles\/[^/?#\\]+\/image(?:\/[^/?#\\]+)?(?:[?#].*)?$/;

export type ImageAttempt = "optimized" | "original" | "failed";
type ErrorResult = Exclude<ImageAttempt, "optimized">;

/**
 * Décide de l'étape suivante après une erreur de chargement.
 * Monotone par construction : `failed` et `original` n'avancent que vers
 * `failed`, jamais vers `optimized`.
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
  const [state, setState] = useState<{
    src: string;
    attempt: ErrorResult;
  } | null>(null);

  const attempt: ImageAttempt =
    src && state?.src === src ? state.attempt : "optimized";

  const onError = useCallback(() => {
    if (!src) return;
    const next = nextVehicleImageAttempt(src, attempt);
    // Garde-fou de développement : une photo qui échoue jusque-là ne doit
    // plus passer inaperçue. Jamais en production (console propre).
    if (process.env.NODE_ENV !== "production" && next === "failed") {
      console.warn(
        `[photo véhicule] optimiseur ET source d'origine en échec pour ${src} — repli définitif (aucun nouvel essai).`,
      );
    }
    setState({ src, attempt: next });
  }, [src, attempt]);

  return {
    useOriginal: attempt === "original",
    failed: attempt === "failed",
    onError,
  };
}
