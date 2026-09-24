/**
 * IDENTITÉ PUBLIQUE D'UNE PHOTO DE VÉHICULE — une seule source de vérité.
 *
 * Règle de base : on ne lit JAMAIS la colonne `"Vehicle"."imageUrl"` pour
 * construire une URL ou un ETag. Cette colonne contient une data URL base64
 * d'environ 557 Ko par véhicule ; la lire pour un simple numéro de version
 * était la cause de l'egress Supabase hors quota.
 *
 * La « version » d'une photo est donc `updatedAt` (en millisecondes) :
 *   · `updatedAt` est maintenu par l'application de gestion (Prisma
 *     `@updatedAt`) — toute modification de la fiche, photo comprise,
 *     change la version, donc l'URL publique ET l'ETag ;
 *   · la colonne est un simple timestamp : quelques octets transférés,
 *     jamais le blob.
 *
 * Conséquence pour le cache : le contenu servi à une URL versionnée ne
 * change jamais → `immutable` sur un an est sûr, et le CDN comme
 * l'optimiseur d'images de Next n'ont pas besoin d'invalidation.
 */

/** Version publique d'une photo : `updatedAt` en ms ("0" si inconnu). */
export function vehicleImageVersion(
  updatedAt: Date | string | null | undefined
): string {
  if (updatedAt == null) return "0";
  const ms =
    updatedAt instanceof Date
      ? updatedAt.getTime()
      : Date.parse(String(updatedAt));
  return Number.isFinite(ms) ? String(ms) : "0";
}

/** URL publique versionnée d'une photo (chemin relatif, même origine). */
export function vehicleImagePath(id: string, version: string): string {
  return `/api/public/vehicles/${encodeURIComponent(id)}/image/${version}`;
}

/** ETag fort d'une photo, dérivé de la seule version (aucune lecture du blob). */
export function vehicleImageEtag(
  updatedAt: Date | string | null | undefined
): string {
  return `"img-${vehicleImageVersion(updatedAt)}"`;
}
