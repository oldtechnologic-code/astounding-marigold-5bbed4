import { cache } from "react";
import { randomInt } from "crypto";
import { q, qOne } from "./db";
import { isVehicleBookable } from "./vehicle-status";
import {
  vehicleImagePath,
  vehicleImageVersion,
} from "./vehicle-image-url";
import { computeBookingPrice, discountedDailyRate } from "./booking-pricing";
import {
  categoriesSeed,
  vehiclesSeed,
  agencySeed,
  demoStore,
  nextDemoReference,
  nextDemoClientId,
} from "./seed";
import { isDemoMode } from "./demo-mode";
import { errorMessage, logEvent } from "./log";
import { vehicleSlug, formatSlug, extractFullIdSuffix } from "./utils";
import { normalizeBrandName } from "./brand";
import { sameNormalizedName } from "./name-normalization";
import { buildVehicleDescription } from "./vehicle-description";
import { parseDataUrlDimensions, type ImageDimensions } from "./image-dimensions";
import { notifyNewReservation } from "./notifications";
import { uniqueOptionIds } from "./options";
import { PICKUP_HOUR } from "./types";
import type {
  Agency,
  VehicleCategory,
  PublicVehicle,
  VehiclePhoto,
  PublicClient,
  PublicReservation,
  BookingInput,
  PricingResult,
  AvailabilityResult,
  AvailabilitySort,
} from "./types";

export class RepositoryUnavailableError extends Error {
  code = "DB_UNAVAILABLE";
  constructor(message = "Base de données indisponible", public cause?: unknown) {
    super(message);
    this.name = "RepositoryUnavailableError";
  }
}

export function isRepositoryUnavailableError(e: unknown): boolean {
  return e instanceof RepositoryUnavailableError || (e as any)?.code === "DB_UNAVAILABLE";
}

function demoFallbackAllowed(): boolean {
  // Le repli démo n'est PLUS déduit de NODE_ENV : il est activé
  // explicitement par DEMO_MODE=true (comparaison stricte). Toute autre
  // valeur — ou son absence — désactive le repli, y compris en
  // développement : une base injoignable lève alors
  // RepositoryUnavailableError (→ 503 côté routes API).
  return isDemoMode();
}

function throwRepositoryUnavailable(context: string, cause: unknown): never {
  // Message uniquement, JAMAIS l'objet d'erreur brut : le `detail` d'une
  // erreur PostgreSQL contient la ligne fautive en clair (téléphone, email).
  console.error(`[repo] ${context} — base indisponible : ${errorMessage(cause)}`);
  throw new RepositoryUnavailableError("Service temporairement indisponible", cause);
}

function shouldUseDemoFallback(context: string, cause: unknown): boolean {
  if (demoFallbackAllowed()) {
    // Message uniquement (voir throwRepositoryUnavailable) : le `detail`
    // d'une erreur PostgreSQL peut contenir des données personnelles.
    console.warn(`[repo] ${context} — repli démo (DEMO_MODE=true) : ${errorMessage(cause)}`);
    return true;
  }
  return false;
}

// ============================================================
// Mapping DB → types
// ============================================================
interface VehicleRow {
  id: string;
  plate: string;
  brand: string;
  model: string;
  year: number;
  color: string | null;
  fuelType: string;
  transmission: string;
  seats: number;
  doors: number;
  mileage: number;
  status: string;
  /**
   * `updatedAt` remplace `imageUrl` dans toutes les listes et fiches :
   * c'est lui qui porte la version de la photo (voir vehicleSelect()).
   */
  updatedAt: Date | null;
  /**
   * Présence d'une photo, testée SANS lire la valeur (`IS NOT NULL` ne
   * détoaste pas la colonne : 0 octet de photo transféré). Permet de
   * renvoyer `imageUrl: null` — et donc la vignette de repli du site —
   * pour un véhicule dont la photo est NULL en base.
   */
  hasImage: boolean;
  description: string | null;
  /**
   * Liste de photos (1 à N) si la base en fournit une. Colonne additive :
   * absente, la fiche reste sur `imageUrl` (comportement historique).
   */
  photos?: unknown;
  categoryId: string;
  cat_id: string;
  cat_name: string;
  cat_base: number;
  cat_icon: string | null;
}

const VEHICLE_DIMS_CACHE_MAX = 512;
const globalForVehicleDims = globalThis as unknown as {
  __moovVehicleDimsCache?: Map<string, ImageDimensions | null>;
};

function vehicleDimsCache(): Map<string, ImageDimensions | null> {
  if (!globalForVehicleDims.__moovVehicleDimsCache) {
    globalForVehicleDims.__moovVehicleDimsCache = new Map();
  }
  return globalForVehicleDims.__moovVehicleDimsCache;
}

function setCachedVehicleDims(key: string, dims: ImageDimensions | null): void {
  const cacheMap = vehicleDimsCache();
  if (cacheMap.size >= VEHICLE_DIMS_CACHE_MAX && !cacheMap.has(key)) {
    const oldest = cacheMap.keys().next().value;
    if (oldest !== undefined) cacheMap.delete(oldest);
  }
  cacheMap.set(key, dims);
}

async function hydrateVehicleImageDimensions(rows: VehicleRow[]): Promise<void> {
  const cacheMap = vehicleDimsCache();
  const missing = rows.filter(
    (r) => r.hasImage && !cacheMap.has(`${r.id}:${vehicleImageVersion(r.updatedAt)}`)
  );
  if (missing.length === 0) return;

  const byId = new Map(missing.map((r) => [r.id, r]));
  try {
    const heads = await q<{ id: string; head: string | null }>(
      `SELECT id, LEFT("imageUrl", 65536) AS head FROM "Vehicle" WHERE id = ANY($1::text[])`,
      [Array.from(byId.keys())]
    );
    const needFull: string[] = [];
    for (const h of heads) {
      const row = byId.get(h.id);
      if (!row) continue;
      const key = `${row.id}:${vehicleImageVersion(row.updatedAt)}`;
      const raw = h.head?.trim() ?? "";
      if (!raw || /^https?:\/\//i.test(raw)) {
        setCachedVehicleDims(key, null);
        continue;
      }
      const dims = parseDataUrlDimensions(raw);
      if (dims) {
        setCachedVehicleDims(key, dims);
      } else if (h.head && h.head.length >= 65536) {
        needFull.push(h.id);
      } else {
        setCachedVehicleDims(key, null);
      }
    }
    if (needFull.length > 0) {
      const fullRows = await q<{ id: string; imageUrl: string | null }>(
        `SELECT id, "imageUrl" FROM "Vehicle" WHERE id = ANY($1::text[])`,
        [needFull]
      );
      for (const f of fullRows) {
        const row = byId.get(f.id);
        if (!row) continue;
        const key = `${row.id}:${vehicleImageVersion(row.updatedAt)}`;
        setCachedVehicleDims(key, f.imageUrl ? parseDataUrlDimensions(f.imageUrl) : null);
      }
    }
  } catch {
    // Lecture d'en-tête non bloquante : le client mesurera naturalWidth/naturalHeight au chargement.
  }
}

/**
 * La colonne `photos` peut arriver en jsonb déjà désérialisé (driver pg)
 * ou en texte (selon le client SQL). On accepte les deux, et on ignore
 * silencieusement tout ce qui n'est pas une liste d'URL exploitables.
 */
function parsePhotoList(raw: unknown): VehiclePhoto[] | undefined {
  if (raw == null) return undefined;
  let value: unknown = raw;
  if (typeof value === "string") {
    try {
      value = JSON.parse(value);
    } catch {
      return undefined;
    }
  }
  if (!Array.isArray(value)) return undefined;
  const out: VehiclePhoto[] = [];
  for (const entry of value) {
    if (!entry || typeof entry !== "object") continue;
    const item = entry as Record<string, unknown>;
    const url = typeof item.url === "string" ? item.url.trim() : "";
    if (!url) continue;
    out.push({
      url,
      alt: typeof item.alt === "string" ? item.alt : null,
      width: typeof item.width === "number" ? item.width : null,
      height: typeof item.height === "number" ? item.height : null,
    });
  }
  return out.length > 0 ? out : undefined;
}

function rowToVehicle(r: VehicleRow): PublicVehicle {
  // `imageUrl` n'est PLUS lu depuis la base : la colonne contient une data
  // URL base64 d'environ 557 Ko par véhicule, et la moindre liste la
  // transférait intégralement (egress Supabase hors quota).
  //
  // On renvoie à la place l'URL publique versionnée du endpoint image :
  // le navigateur y télécharge la photo une fois, la garde un an
  // (`immutable`) et revalide par ETag (dérivé de `updatedAt`) sans que le
  // blob soit relu. Le hash md5 de la photo n'est plus calculé en SQL :
  // `updatedAt` (Prisma `@updatedAt`) suffit à versionner l'URL.
  const version = vehicleImageVersion(r.updatedAt);
  const imageUrl = r.hasImage ? vehicleImagePath(r.id, version) : null;
  const dims = r.hasImage
    ? (vehicleDimsCache().get(`${r.id}:${version}`) ?? null)
    : null;
  const category = {
    id: r.categoryId,
    name: r.cat_name || "—",
    basePriceDay: r.cat_base ?? 0,
    icon: r.cat_icon ?? null,
    discountedDailyRate: discountedDailyRate(r.cat_base ?? 0),
  };
  const description =
    r.description ??
    buildVehicleDescription({
      brand: r.brand,
      model: r.model,
      year: r.year,
      categoryName: category.name,
      fuelType: r.fuelType,
      transmission: r.transmission,
      seats: r.seats,
      mileage: r.mileage,
    });
  return {
    id: r.id,
    plate: r.plate,
    brand: r.brand,
    model: r.model,
    year: r.year,
    color: r.color,
    fuelType: r.fuelType,
    transmission: r.transmission,
    seats: r.seats,
    doors: r.doors,
    mileage: r.mileage,
    status: r.status,
    imageUrl,
    photos: parsePhotoList(r.photos),
    imageWidth: dims?.width ?? null,
    imageHeight: dims?.height ?? null,
    description,
    category,
  };
}

// --- Détection de la colonne `description` (additive) : si absente, générée ---
/**
 * PHOTOS 1..N — colonne additive détectée, jamais supposée.
 *
 * `Vehicle.photos` (jsonb) porte la liste ordonnée des photos quand
 * l'agence en dépose plusieurs : `[{ "url": "…", "alt": "…" }]`.
 * Tant que la colonne n'existe pas (base actuelle), la sélection renvoie
 * `NULL` et le site retombe sur `imageUrl` — aucune migration n'est donc
 * nécessaire pour déployer ce code, et en ajouter une ne demandera aucun
 * changement supplémentaire ici.
 */
let photosColCache: boolean | undefined;
async function photosColumnExists(): Promise<boolean> {
  if (photosColCache === undefined) {
    try {
      const r = await qOne<any>(
        `SELECT 1 AS ok FROM information_schema.columns WHERE table_name='Vehicle' AND column_name='photos' LIMIT 1`
      );
      photosColCache = !!r;
    } catch {
      photosColCache = false;
    }
  }
  return photosColCache;
}

let descColCache: boolean | undefined;
async function descriptionColumnExists(): Promise<boolean> {
  if (descColCache === undefined) {
    try {
      const r = await qOne<any>(
        `SELECT 1 AS ok FROM information_schema.columns WHERE table_name='Vehicle' AND column_name='description' LIMIT 1`
      );
      descColCache = !!r;
    } catch {
      descColCache = false;
    }
  }
  return descColCache;
}

async function vehicleSelect(): Promise<string> {
  const [hasDesc, hasPhotos] = await Promise.all([descriptionColumnExists(), photosColumnExists()]);
  const desc = hasDesc ? `v."description" AS description,` : `NULL::text AS description,`;
  // Aucune lecture de blob : la liste ne contient que des URL (et un alt).
  const photos = hasPhotos ? `v."photos" AS photos,` : `NULL::jsonb AS photos,`;
  return `
  SELECT v.id, v.plate, v.brand, v.model, v."year", v.color,
         ${desc}
         ${photos}
         v."fuelType", v."transmission", v.seats, v.doors, v.mileage,
         v.status,
         /* PHOTO — aucune lecture du blob, jamais.
            "updatedAt" porte la version publique de la photo ; le test
            IS NOT NULL n'est qu'un test de présence (aucun détoastage,
            donc aucune lecture des ~557 Ko de la data URL base64). Les
            anciennes expressions (TRIM/md5 sur "imageUrl") obligeaient
            Postgres à détoaster — à sortir du TOAST — la photo ENTIÈRE de
            chaque véhicule à chaque appel de liste. */
         v."updatedAt",
         (v."imageUrl" IS NOT NULL) AS "hasImage",
         v."categoryId",
         c.id AS cat_id, c.name AS cat_name, c."basePriceDay" AS cat_base, c.icon AS cat_icon
  FROM "Vehicle" v
  LEFT JOIN "VehicleCategory" c ON c.id = v."categoryId"
`;
}

/**
 * Plafond dur des listes publiques. Toute lecture de flotte est bornée :
 * une flotte d'agence tient largement dedans, et un `LIMIT` empêche une
 * requête publique de balayer la table si elle grossit un jour.
 */
export const PUBLIC_FLEET_MAX_ROWS = 200;

export interface VehicleFilters {
  category?: string;
  transmission?: string;
  fuel?: string;
  seats?: number;
  minSeats?: number;
  maxPrice?: number;
  sort?: "price_asc" | "price_desc" | "year_desc" | "year_asc" | "default";
  includeUnavailable?: boolean;
  /** Nombre max de lignes (défaut et plafond : PUBLIC_FLEET_MAX_ROWS). */
  limit?: number;
  /** Décalage de pagination (>= 0). */
  offset?: number;
}

// ============================================================
// CATEGORIES
// ============================================================
export async function getCategories(): Promise<VehicleCategory[]> {
  try {
    const rows = await q<any>(`
      SELECT id, name, "basePriceDay" AS base, icon
      FROM "VehicleCategory" ORDER BY "basePriceDay" ASC
    `);
    if (rows.length === 0) return demoFallbackAllowed() ? categoriesSeed : [];
    return rows.map((r) => ({
      id: r.id,
      name: r.name,
      basePriceDay: r.base ?? 250,
      icon: r.icon ?? null,
      discountedDailyRate: discountedDailyRate(r.base ?? 250),
    }));
  } catch (e) {
    if (shouldUseDemoFallback("getCategories", e)) return categoriesSeed;
    throwRepositoryUnavailable("getCategories", e);
  }
}

// ============================================================
// VEHICLES
// ============================================================
export async function getVehicles(filters: VehicleFilters = {}): Promise<PublicVehicle[]> {
  const where: string[] = [];
  const params: any[] = [];
  let i = 1;

  if (filters.category) {
    where.push(`c.name = $${i++}`);
    params.push(filters.category);
  }
  if (filters.transmission) {
    where.push(`v."transmission" = $${i++}`);
    params.push(filters.transmission);
  }
  if (filters.fuel) {
    where.push(`v."fuelType" = $${i++}`);
    params.push(filters.fuel);
  }
  if (filters.minSeats) {
    where.push(`v.seats >= $${i++}`);
    params.push(filters.minSeats);
  }
  if (filters.maxPrice) {
    where.push(`c."basePriceDay" <= $${i++}`);
    params.push(filters.maxPrice);
  }
  if (!filters.includeUnavailable) {
    where.push(`v.status IN ('available', 'rented', 'reserved')`);
  }

  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
  // Tri stable (id en dernier critère) : indispensable dès qu'on pagine,
  // sinon deux pages peuvent se recouvrir ou sauter une ligne.
  let orderSql = `ORDER BY v.brand ASC, v.model ASC, v.id ASC`;
  if (filters.sort === "price_asc") orderSql = `ORDER BY c."basePriceDay" ASC, v.id ASC`;
  else if (filters.sort === "price_desc") orderSql = `ORDER BY c."basePriceDay" DESC, v.id ASC`;
  else if (filters.sort === "year_desc") orderSql = `ORDER BY v."year" DESC, v.id ASC`;
  else if (filters.sort === "year_asc") orderSql = `ORDER BY v."year" ASC, v.id ASC`;

  // Toute liste publique est bornée : jamais de SELECT sans LIMIT.
  const limit = Math.min(Math.max(filters.limit ?? PUBLIC_FLEET_MAX_ROWS, 1), PUBLIC_FLEET_MAX_ROWS);
  const offset = Math.max(filters.offset ?? 0, 0);
  const limitSql = `LIMIT $${i++} OFFSET $${i++}`;
  params.push(limit, offset);

  try {
    const rows = await q<VehicleRow>(
      `${await vehicleSelect()} ${whereSql} ${orderSql} ${limitSql}`,
      params
    );
    if (rows.length === 0) return [];
    await hydrateVehicleImageDimensions(rows);
    return rows.map(rowToVehicle);
  } catch (e) {
    // Repli sur seed uniquement hors production (préview hors-ligne).
    if (shouldUseDemoFallback("getVehicles", e)) {
      return filterSeedVehicles(filters).slice(offset, offset + limit);
    }
    throwRepositoryUnavailable("getVehicles", e);
  }
}

function filterSeedVehicles(filters: VehicleFilters): PublicVehicle[] {
  let list = [...vehiclesSeed];
  if (filters.category) list = list.filter((v) => v.category.name === filters.category);
  if (filters.transmission) list = list.filter((v) => v.transmission === filters.transmission);
  if (filters.fuel) list = list.filter((v) => v.fuelType === filters.fuel);
  if (filters.minSeats) list = list.filter((v) => v.seats >= filters.minSeats!);
  if (filters.maxPrice) list = list.filter((v) => v.category.basePriceDay <= filters.maxPrice!);
  if (!filters.includeUnavailable) {
    list = list.filter((v) => ["available", "rented", "reserved"].includes(v.status));
  }
  if (filters.sort === "price_asc") list.sort((a, b) => a.category.basePriceDay - b.category.basePriceDay);
  else if (filters.sort === "price_desc") list.sort((a, b) => b.category.basePriceDay - a.category.basePriceDay);
  else if (filters.sort === "year_desc") list.sort((a, b) => b.year - a.year);
  else if (filters.sort === "year_asc") list.sort((a, b) => a.year - b.year);
  return list;
}

/**
 * Calcule les slugs uniques d'un ensemble de véhicules avec détection de collision.
 * Si deux véhicules de même marque/modèle produisent le même suffixe court (les 6 derniers
 * caractères alphanumériques), utilise l'identifiant complet comme suffixe et consigne
 * l'événement VEHICLE_SLUG_COLLISION (critical) via src/lib/log.ts.
 */
export function resolveFleetSlugs<T extends { id: string; brand: string; model: string }>(
  vehicles: T[]
): Map<string, string> {
  const slugMap = new Map<string, string>();
  const candidateGroups = new Map<string, T[]>();

  for (const v of vehicles) {
    const candidate = vehicleSlug(v);
    const group = candidateGroups.get(candidate) ?? [];
    group.push(v);
    candidateGroups.set(candidate, group);
  }

  for (const [candidate, group] of candidateGroups.entries()) {
    if (group.length === 1) {
      slugMap.set(group[0].id, candidate);
    } else {
      // Collision entre plusieurs véhicules produisant le même slug court
      for (const v of group) {
        const fullSlug = `${formatSlug(v.brand, v.model)}-${extractFullIdSuffix(v.id)}`;
        slugMap.set(v.id, fullSlug);
        logEvent("VEHICLE_SLUG_COLLISION", "critical", {
          slug: candidate,
          fullSlug,
          vehicleId: v.id,
          brand: v.brand,
          model: v.model,
        });
      }
    }
  }

  return slugMap;
}

/**
 * Résolution d'un slug SEO (marque-modèle-suffixe ou ancien format marque-modèle) → identifiant.
 *
 * Requête LÉGÈRE et bornée : trois colonnes, aucun JOIN, aucune photo.
 * Avant, un slug non-id chargeait la flotte ENTIÈRE via getVehicles()
 * (jointure catégorie + détourage de toutes les photos) pour retrouver
 * une seule ligne. La fiche complète n'est maintenant lue qu'une fois
 * l'id connu — et une seule fois par requête HTTP (voir `cache`).
 */
export async function findVehicleIdBySlug(slug: string): Promise<string | null> {
  try {
    const rows = await q<{ id: string; brand: string; model: string }>(
      `SELECT v.id, v.brand, v.model FROM "Vehicle" v
       ORDER BY v.brand ASC, v.model ASC, v.id ASC
       LIMIT ${PUBLIC_FLEET_MAX_ROWS}`
    );
    const slugMap = resolveFleetSlugs(rows);

    // 1) Recherche par slug unique exact
    const exact = rows.find((r) => slugMap.get(r.id) === slug);
    if (exact) return exact.id;

    // 2) Rétrocompatibilité : ancien slug "marque-modèle" sans suffixe
    // Renvoie le premier véhicule correspondant avec un avertissement
    const legacy = rows.find((r) => formatSlug(r.brand, r.model) === slug);
    if (legacy) {
      logEvent("SLUG_LEGACY_MATCH", "warn", {
        slug,
        vehicleId: legacy.id,
        brand: legacy.brand,
        model: legacy.model,
      });
      return legacy.id;
    }

    return null;
  } catch (e) {
    if (shouldUseDemoFallback("findVehicleIdBySlug", e)) return null;
    throwRepositoryUnavailable("findVehicleIdBySlug", e);
  }
}

/**
 * `cache()` (React) déduplique l'appel dans un même rendu : sur la fiche
 * véhicule, generateMetadata() ET le composant de page demandent le même
 * slug — une seule requête SQL au lieu de deux.
 */
export const getVehicleBySlug = cache(async (slug: string): Promise<PublicVehicle | null> => {
  // 1) L'id peut être utilisé directement (robustesse)
  try {
    const rows = await q<VehicleRow>(`${await vehicleSelect()} WHERE v."id" = $1`, [slug]);
    if (rows.length > 0) return rowToVehicle(rows[0]);
  } catch (e) {
    if (!shouldUseDemoFallback("getVehicleBySlug:id", e)) throwRepositoryUnavailable("getVehicleBySlug:id", e);
  }

  // 2) Slug SEO brand-model-suffix (ou legacy brand-model) → id (lecture légère), puis fiche par id
  const id = await findVehicleIdBySlug(slug);
  if (id) {
    const vehicle = await getVehicleById(id);
    if (vehicle) return vehicle;
  }

  // 3) Repli seed uniquement hors production
  if (demoFallbackAllowed()) {
    const slugMap = resolveFleetSlugs(vehiclesSeed);
    const exact = vehiclesSeed.find((v) => slugMap.get(v.id) === slug || v.id === slug);
    if (exact) return exact;

    const legacy = vehiclesSeed.find((v) => formatSlug(v.brand, v.model) === slug);
    if (legacy) {
      logEvent("SLUG_LEGACY_MATCH", "warn", {
        slug,
        vehicleId: legacy.id,
        brand: legacy.brand,
        model: legacy.model,
      });
      return legacy;
    }
    return null;
  }
  return null;
});

export async function getVehicleById(id: string): Promise<PublicVehicle | null> {
  try {
    const rows = await q<VehicleRow>(`${await vehicleSelect()} WHERE v."id" = $1`, [id]);
    if (rows.length === 0) return null;
    return rowToVehicle(rows[0]);
  } catch (e) {
    if (shouldUseDemoFallback("getVehicleById", e)) {
      const found = vehiclesSeed.find((v) => v.id === id);
      return found ?? null;
    }
    throwRepositoryUnavailable("getVehicleById", e);
  }
}

// ============================================================
// PHOTO VÉHICULE (décodage base64 → binaire)
// ============================================================
export interface VehicleImageData {
  contentType: string;
  buffer: Buffer;
}

/**
 * Métadonnées d'une photo — PREMIÈRE lecture du endpoint image.
 *
 * Une seule ligne, deux valeurs minuscules :
 *   · `updatedAt`  → version publique + ETag ;
 *   · `hasImage`   → test de présence (`IS NOT NULL`), qui ne détoaste
 *                    JAMAIS la colonne : le blob base64 (~557 Ko) n'est
 *                    pas lu, donc pas transféré depuis Supabase.
 *
 * C'est cette requête — et non le blob — qui répond à If-None-Match : une
 * revalidation conditionnelle coûte quelques dizaines d'octets.
 */
export async function getVehicleImageMeta(id: string): Promise<{
  updatedAt: Date | null;
  hasImage: boolean;
} | null> {
  // Un trou passager du pooler ne doit pas devenir un 404 mis en cache.
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const row = await qOne<{ updatedAt: Date | null; hasImage: boolean }>(
        `SELECT "updatedAt", ("imageUrl" IS NOT NULL) AS "hasImage"
         FROM "Vehicle" WHERE id = $1`,
        [id]
      );
      if (!row) return null;
      return { updatedAt: row.updatedAt ?? null, hasImage: !!row.hasImage };
    } catch (e) {
      if (attempt === 1) {
        // Deux échecs consécutifs : le 404 qui suit n'est PAS un « véhicule
        // sans photo » — il faut distinguer les deux (observable).
        logEvent("IMAGE_LOAD_FAILED", "warn", {
          vehicleId: id,
          context: "meta",
          error: errorMessage(e),
        });
        return null;
      }
    }
  }
  return null;
}

/**
 * Détecte le vrai type d'une image à partir de ses octets (magic bytes).
 * Le site envoie `X-Content-Type-Options: nosniff` : un data URL sans MIME
 * (fréquent sur Android) ou avec un MIME erroné était servi en `image/jpeg`
 * par défaut, et le navigateur refusait la nouvelle photo alors que l'app
 * de gestion (data URL brut) l'affichait.
 */
function sniffImageContentType(buf: Buffer, fallback: string): string {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    buf.length >= 8 &&
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47
  ) {
    return "image/png";
  }
  if (buf.length >= 6 && buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46) {
    return "image/gif";
  }
  if (
    buf.length >= 12 &&
    buf.toString("ascii", 0, 4) === "RIFF" &&
    buf.toString("ascii", 8, 12) === "WEBP"
  ) {
    return "image/webp";
  }
  if (buf.length >= 2 && buf[0] === 0x42 && buf[1] === 0x4d) {
    return "image/bmp";
  }
  if (buf.length >= 12 && buf.toString("ascii", 4, 8) === "ftyp") {
    const brand = buf.toString("ascii", 8, 12);
    if (["heic", "heix", "hevc", "hevx", "mif1", "msf1"].includes(brand)) {
      return "image/heic";
    }
    if (brand === "avif" || brand === "avis") return "image/avif";
  }
  const head = buf.toString("utf8", 0, Math.min(buf.length, 512)).trimStart();
  if (head.startsWith("<svg") || head.startsWith("<?xml")) {
    return "image/svg+xml";
  }
  return fallback;
}

/**
 * Retourne la photo brute d'un véhicule (colonne "Vehicle"."imageUrl").
 *  - data URL base64 → { buffer, contentType }
 *  - URL http(s)     → { redirect }
 *  - vide            → null
 * Lecture seule ; aucune écriture n'est jamais effectuée sur "Vehicle".
 *
 * N'est appelée QUE si le client n'a pas déjà sa copie (ETag différent,
 * voir getVehicleImageMeta) : c'est le seul chemin qui transfère le blob.
 */
export async function getVehicleImage(
  id: string
): Promise<VehicleImageData | { redirect: string } | null> {
  let raw: string | null = null;
  // Un trou passager du pooler ne doit pas devenir un 404 mis en cache.
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const row = await qOne<{ imageUrl: string | null }>(
        `SELECT "imageUrl" FROM "Vehicle" WHERE id = $1`,
        [id]
      );
      if (!row) return null;
      raw = row.imageUrl;
      break;
    } catch (e) {
      if (attempt === 1) {
        logEvent("IMAGE_LOAD_FAILED", "warn", {
          vehicleId: id,
          context: "blob",
          error: errorMessage(e),
        });
        return null;
      }
    }
  }
  if (!raw) return null;
  raw = raw.trim();
  if (!raw) return null;
  if (/^https?:\/\//i.test(raw)) return { redirect: raw };
  const m = /^data:([^;,]+)?(;base64)?,(.*)$/is.exec(raw);
  if (!m) return null;
  const declaredType = m[1] || "";
  const isB64 = !!m[2];
  const payload = m[3];
  const buffer = isB64
    ? Buffer.from(payload, "base64")
    : Buffer.from(decodeURIComponent(payload), "utf8");
  if (buffer.length === 0) return null;
  const contentType = sniffImageContentType(
    buffer,
    declaredType && /^image\//i.test(declaredType) ? declaredType : "image/jpeg"
  );
  return { contentType, buffer };
}

// ============================================================
// AGENCY
// ============================================================
export async function getAgency(): Promise<Agency> {
  try {
    const row = await qOne<any>(
      `SELECT id, name, address, city, phone, email, ice, "ifNumber", patente, rc, "logoUrl", "tvaRate"
       FROM "AgencySettings" WHERE id = 'singleton'`
    );
    if (!row) {
      if (demoFallbackAllowed()) return agencySeed;
      throwRepositoryUnavailable("getAgency:missing", new Error("AgencySettings introuvable"));
    }
    return {
      id: row.id,
      name: normalizeBrandName(row.name),
      address: row.address,
      city: row.city,
      phone: row.phone,
      email: row.email,
      ice: row.ice,
      ifNumber: row.ifNumber,
      patente: row.patente,
      rc: row.rc,
      logoUrl: row.logoUrl ?? null,
      tvaRate: row.tvaRate ?? 0.2,
    };
  } catch (e) {
    if (shouldUseDemoFallback("getAgency", e)) return agencySeed;
    throwRepositoryUnavailable("getAgency", e);
  }
}

// ============================================================
// DISPONIBILITÉ
// ============================================================
const ACTIVE_STATUSES = "('pending','confirmed','active')";

export async function checkAvailability(
  vehicleId: string,
  startDate: Date,
  endDate: Date
): Promise<boolean> {
  if (endDate.getTime() <= startDate.getTime()) return false;

  // Vérifier que le véhicule est réellement louable (pas en maintenance / hors service)
  let vehicleBlocked = false;
  try {
    const v = await qOne<any>(`SELECT status FROM "Vehicle" WHERE id = $1`, [vehicleId]);
    if (v && (v.status === "maintenance" || v.status === "out_of_service")) {
      vehicleBlocked = true;
    }
  } catch (e) {
    if (!shouldUseDemoFallback("checkAvailability:vehicle", e)) {
      throwRepositoryUnavailable("checkAvailability:vehicle", e);
    }
  }

  // Repli seed : uniquement hors production
  if (!vehicleBlocked && demoFallbackAllowed()) {
    const seedVeh = vehiclesSeed.find((v) => v.id === vehicleId);
    if (seedVeh && (seedVeh.status === "maintenance" || seedVeh.status === "out_of_service")) {
      vehicleBlocked = true;
    }
  }
  if (vehicleBlocked) return false;

  try {
    const row = await qOne<{ c: string }>(
      `SELECT COUNT(*)::int AS c FROM "Reservation"
       WHERE "vehicleId" = $1
         AND status IN ${ACTIVE_STATUSES}
         AND NOT ("endDate" <= $2 OR "startDate" >= $3)`,
      [vehicleId, startDate, endDate]
    );
    return (row?.c ?? 0) === 0;
  } catch (e) {
    if (!shouldUseDemoFallback("checkAvailability:reservations", e)) {
      throwRepositoryUnavailable("checkAvailability:reservations", e);
    }
    // Repli : vérifier dans le store démo (hors production uniquement)
    for (const r of demoStore.reservations.values()) {
      if (r.vehicleId !== vehicleId) continue;
      if (!["pending", "confirmed", "active"].includes(r.status)) continue;
      const s = new Date(r.startDate).getTime();
      const e = new Date(r.endDate).getTime();
      const ns = startDate.getTime();
      const ne = endDate.getTime();
      if (!(e <= ns || s >= ne)) return false;
    }
    // En démo hors ligne, aucune réservation seed initiale → disponible.
    return true;
  }
}

// ============================================================
// PRICING — TTC, calcul autoritaire partagé avec l'API
// ============================================================
export function computePricing(
  category: VehicleCategory,
  startDate: Date,
  endDate: Date,
  _optionsIds: string[] = []
): PricingResult {
  const days = Math.max(1, Math.ceil((endDate.getTime() - startDate.getTime()) / 86_400_000));
  const price = computeBookingPrice(category.basePriceDay, days);
  // Preserve the existing caution formula (2 x undiscounted daily rate).
  return { ...price, depositAmount: Math.round(category.basePriceDay * 2) };
}

// ============================================================
// RECHERCHE DE DISPONIBILITÉ — toute la flotte sur une période
// ============================================================
/**
 * Période calendaire → bornes réelles + nombre de jours.
 * Le formulaire d'accueil ne demande plus d'heure : une journée de location
 * vaut une journée calendaire, ouverte et refermée à la même heure
 * conventionnelle (PICKUP_HOUR). C'est le seul moyen de rester cohérent avec
 * computePricing() (qui raisonne en millisecondes) sans inventer d'horaires.
 */
export function periodBounds(
  startDate: string,
  endDate: string
): { start: Date; end: Date; days: number } | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate) || !/^\d{4}-\d{2}-\d{2}$/.test(endDate)) return null;
  const [sy, sm, sd] = startDate.split("-").map(Number);
  const [ey, em, ed] = endDate.split("-").map(Number);
  const start = new Date(Date.UTC(sy, sm - 1, sd, PICKUP_HOUR));
  const end = new Date(Date.UTC(ey, em - 1, ed, PICKUP_HOUR));
  const days = Math.round((end.getTime() - start.getTime()) / 86_400_000);
  if (!Number.isFinite(days) || days < 1) return null;
  return { start, end, days };
}

/** Identifiants des véhicules immobilisés par une réservation active sur [start, end[. */
async function busyVehicleIds(start: Date, end: Date): Promise<Set<string>> {
  try {
    const rows = await q<{ id: string }>(
      `SELECT DISTINCT "vehicleId" AS id FROM "Reservation"
       WHERE status IN ${ACTIVE_STATUSES}
         AND NOT ("endDate" <= $1 OR "startDate" >= $2)`,
      [start, end]
    );
    return new Set(rows.map((r) => r.id));
  } catch (e) {
    if (!shouldUseDemoFallback("busyVehicleIds", e)) {
      throwRepositoryUnavailable("busyVehicleIds", e);
    }
    // Repli démo : mêmes règles d'intervalle que checkAvailability()
    const ids = new Set<string>();
    for (const r of demoStore.reservations.values()) {
      if (!["pending", "confirmed", "active"].includes(r.status)) continue;
      const s = new Date(r.startDate).getTime();
      const e = new Date(r.endDate).getTime();
      if (!(e <= start.getTime() || s >= end.getTime())) ids.add(r.vehicleId);
    }
    return ids;
  }
}

/**
 * Recherche de disponibilité sur la flotte — un seul aller-retour en base.
 *
 * Filtrage, dans l'ordre :
 *  1. véhicule louable — `isVehicleBookable`, la règle d'action déjà utilisée
 *     par les cartes de flotte ET par le garde de la page de réservation : un
 *     résultat proposé ici ne peut donc pas être refusé ensuite ;
 *  2. absence de réservation active sur [start, end[ (une requête groupée,
 *     pas N requêtes de disponibilité) ;
 *  3. tarification TTC de la période par véhicule via le calcul canonique
 *     (remise automatique de 10 % dès 7 jours) → prix affiché par l'API.
 *
 * Un véhicule marqué « en location » dans l'application de gestion reste
 * invisible tant que l'agence ne l'a pas remis en « available » : le site
 * n'invente jamais une remise en service.
 *
 * Les lieux ne filtrent pas la flotte : le modèle de l'agence ne rattache
 * aucun véhicule à un point de prise en charge. Ils sont transmis au tunnel de
 * réservation (où l'aller simple est traité comme une demande à confirmer) et
 * signalés au client quand la restitution change de lieu.
 *
 * Tri par défaut : total TTC croissant, puis millésime le plus récent.
 */
export async function searchFleetAvailability(
  start: Date,
  end: Date,
  sort: AvailabilitySort = "price_asc"
): Promise<{ fleetCount: number; busyCount: number; results: AvailabilityResult[] }> {
  const fleet = (await getVehicles({ includeUnavailable: true })).filter((v) =>
    isVehicleBookable(v.status)
  );
  const busy = await busyVehicleIds(start, end);

  const kept = fleet.filter((v) => !busy.has(v.id));
  const busyCount = fleet.length - kept.length;

  const results: AvailabilityResult[] = kept.map((vehicle) => {
    const { plate: _plate, ...pub } = vehicle;
    return { vehicle: pub, pricing: computePricing(vehicle.category, start, end) };
  });

  if (sort === "price_desc") {
    results.sort((a, b) => b.pricing.total - a.pricing.total);
  } else if (sort === "year_desc") {
    results.sort((a, b) => b.vehicle.year - a.vehicle.year || a.pricing.total - b.pricing.total);
  } else {
    results.sort(
      (a, b) =>
        a.pricing.total - b.pricing.total ||
        b.vehicle.year - a.vehicle.year ||
        `${a.vehicle.brand}${a.vehicle.model}`.localeCompare(`${b.vehicle.brand}${b.vehicle.model}`)
    );
  }

  return { fleetCount: fleet.length, busyCount, results };
}

// ============================================================
// RÉSERVATION — création (évite les doubles réservations)
// ============================================================
/** Extrait la liste d'ids d'options depuis le champ `options` (string JSON ou tableau). */
function parseOptionsIds(options: string | null | undefined): string[] {
  if (!options) return [];
  try {
    const parsed = JSON.parse(options);
    if (Array.isArray(parsed)) {
      // Peut être un tableau d'objets {id} ou de strings
      return uniqueOptionIds(
        parsed
          .map((x) => (typeof x === "string" ? x : x?.id))
          .filter(Boolean) as string[]
      );
    }
    if (Array.isArray(parsed.ids)) return uniqueOptionIds(parsed.ids.filter(Boolean) as string[]);
  } catch {
    // options est peut-être une simple string JSON d'ids
  }
  return [];
}

export async function createReservation(input: BookingInput): Promise<PublicReservation> {
  const vehicle = await getVehicleById(input.vehicleId);
  if (!vehicle) {
    const err = new Error("Véhicule introuvable");
    (err as any).code = "VEHICLE_NOT_FOUND";
    throw err;
  }

  const startDate = new Date(input.startDate);
  const endDate = new Date(input.endDate);

  // 1) Vérifier la disponibilité réelle
  const available = await checkAvailability(vehicle.id, startDate, endDate);
  if (!available) {
    const err = new Error("Véhicule non disponible sur cette période");
    (err as any).code = "UNAVAILABLE";
    throw err;
  }

  // 2) Recalcul TTC autoritaire; les anciens identifiants d'options restent
  // acceptés à l'entrée mais n'influent plus sur le prix.
  const optionsIds = parseOptionsIds(input.options);
  const pricing = computePricing(vehicle.category, startDate, endDate, optionsIds);

  // 3) Client (trouver par téléphone/CIN ou créer)
  const client = await findOrCreateClient(input);
  if (!client) throw new Error("Impossible d'identifier le client");

  // 3bis) Refuser si le client est blacklisté
  const blacklisted = await isClientBlacklisted({ id: client.id, cin: input.cin, phone: input.phone });
  if (blacklisted) {
    const err = new Error("Ce client est inscrit sur la liste noire de l'agence.");
    (err as any).code = "BLACKLISTED";
    throw err;
  }

  // 4) Enregistrer la réservation + notification
  const reservation = await persistReservation(
    input,
    vehicle,
    client,
    pricing,
    optionsIds,
  );
  return reservation;
}

/** Vérifie si un client (par id/CIN/téléphone) est blacklisté. */
async function isClientBlacklisted(
  ref: { id?: string; cin?: string; phone?: string }
): Promise<boolean> {
  try {
    const row = await qOne<{ blacklisted: boolean }>(
      `SELECT blacklisted FROM "Client"
       WHERE (($1::text IS NOT NULL AND id = $1::text)
          OR ($2::text IS NOT NULL AND cin = $2::text)
          OR ($3::text IS NOT NULL AND phone = $3::text))
         AND blacklisted = true
       LIMIT 1`,
      [ref.id ?? null, ref.cin ?? null, ref.phone ?? null]
    );
    return !!row;
  } catch (e) {
    if (shouldUseDemoFallback("isClientBlacklisted", e)) {
      // Repli démo (aucun client blacklisté en seed)
      return false;
    }
    throwRepositoryUnavailable("isClientBlacklisted", e);
  }
}

const CLIENT_SELECT = `
  id, type, "firstName", "lastName", cin, "passportNumber", phone, email,
  address, city, "licenseNumber", "licenseExpiryDate", "licenseCountry",
  nationality, "kycStatus"
`;

async function findClientByMatchingIdentity(input: BookingInput): Promise<any | null> {
  // Le CIN est prioritaire : il identifie le client indépendamment du nom.
  if (input.cin != null) {
    const row = await qOne<any>(
      `SELECT ${CLIENT_SELECT}
       FROM "Client"
       WHERE cin IS NOT NULL AND cin = $1
         AND blacklisted = false
       ORDER BY "createdAt" ASC
       LIMIT 1`,
      [input.cin]
    );
    if (row) return row;
  }

  // La comparaison des accents est faite en TypeScript afin de ne pas
  // dépendre de l'extension PostgreSQL `unaccent`, absente de certaines
  // bases de test et de développement. Tous les candidats sont ordonnés
  // pour que le premier client créé soit choisi de façon déterministe.
  if (input.phone == null) return null;
  const rows = await q<any>(
    `SELECT ${CLIENT_SELECT}, "createdAt"
     FROM "Client"
     WHERE phone IS NOT NULL AND phone = $1
       AND blacklisted = false
     ORDER BY "createdAt" ASC`,
    [input.phone]
  );
  return (
    rows.find(
      (row) =>
        sameNormalizedName(row.firstName ?? "", input.firstName) &&
        sameNormalizedName(row.lastName ?? "", input.lastName)
    ) ?? null
  );
}

async function findClientByIdentifier(input: BookingInput): Promise<any | null> {
  // Repli après une violation d'unicité : dans ce cas le client existe déjà,
  // y compris s'il est blacklisté. La vérification inchangée
  // isClientBlacklisted() sera ainsi toujours exécutée par l'appelant.
  return qOne<any>(
    `SELECT ${CLIENT_SELECT}
     FROM "Client"
     WHERE ((cin IS NOT NULL AND $1::text IS NOT NULL AND cin = $1::text)
        OR (phone IS NOT NULL AND $2::text IS NOT NULL AND phone = $2::text))
     ORDER BY "createdAt" ASC
     LIMIT 1`,
    [input.cin ?? null, input.phone ?? null]
  );
}

async function findOrCreateClient(
  input: BookingInput
): Promise<PublicClient> {
  // MODE DÉMO : le client ne vit QUE dans le store mémoire — aucune
  // écriture (ni lecture) dans la base, même si elle est joignable.
  if (demoFallbackAllowed()) return findOrCreateDemoClient(input);
  try {
    const row = await findClientByMatchingIdentity(input);
    if (row) return mapClient(row);

    // Créer
    const cols = [`"firstName"`, `"lastName"`, `phone`];
    const vals = [input.firstName, input.lastName, input.phone];
    if (input.cin) { cols.push("cin"); vals.push(input.cin); }
    if (input.passportNumber) { cols.push(`"passportNumber"`); vals.push(input.passportNumber); }
    if (input.email) { cols.push("email"); vals.push(input.email); }
    if (input.address) { cols.push("address"); vals.push(input.address); }
    if (input.city) { cols.push("city"); vals.push(input.city); }
    if (input.licenseNumber) { cols.push(`"licenseNumber"`); vals.push(input.licenseNumber); }
    if (input.licenseCountry) { cols.push(`"licenseCountry"`); vals.push(input.licenseCountry); }
    if (input.nationality) { cols.push("nationality"); vals.push(input.nationality); }

    try {
      const insert = await qOne<any>(
        `INSERT INTO "Client" (${cols.join(", ")})
         VALUES (${vals.map((_, j) => `$${j + 1}`).join(", ")})
         RETURNING ${CLIENT_SELECT}`,
        [...vals]
      );
      return mapClient(insert);
    } catch (e) {
      if ((e as any)?.code === "23505") {
        logEvent("CLIENT_UNIQUE_CONFLICT", "warn", {
          context: "findOrCreateClient",
        });
        const existing = await findClientByIdentifier(input);
        if (existing) return mapClient(existing);
      }
      throw e;
    }
  } catch (e) {
    // Message uniquement : le `detail` d'une erreur PostgreSQL contient la
    // ligne fautive en clair (données personnelles) — jamais d'objet brut.
    console.error(`[findOrCreateClient] ERREUR SQL : ${errorMessage(e)}`);
    // Plus de repli démo implicite : sans DEMO_MODE=true, l'échec remonte
    // (RepositoryUnavailableError → 503) au lieu d'écrire dans un store
    // mémoire invisible.
    throwRepositoryUnavailable("findOrCreateClient", e);
  }
}

/**
 * Client du store mémoire — MODE DÉMO uniquement (DEMO_MODE=true).
 * Recherche par CIN ou par téléphone + prénom/nom normalisés, puis création
 * en mémoire ; la base n'est jamais contactée, même si elle est joignable.
 */
function findOrCreateDemoClient(input: BookingInput): PublicClient {
  for (const c of demoStore.clients.values()) {
    if (
      input.cin != null &&
      c.cin != null &&
      c.cin === input.cin
    ) {
      return c;
    }
    if (
      c.phone === input.phone &&
      sameNormalizedName(c.firstName, input.firstName) &&
      sameNormalizedName(c.lastName, input.lastName)
    ) {
      return c;
    }
  }
  const client: PublicClient = {
    id: nextDemoClientId(),
    type: "individual",
    firstName: input.firstName,
    lastName: input.lastName,
    cin: input.cin ?? null,
    passportNumber: input.passportNumber ?? null,
    phone: input.phone,
    email: input.email ?? null,
    address: input.address ?? null,
    city: input.city ?? null,
    licenseNumber: input.licenseNumber ?? null,
    licenseCountry: input.licenseCountry ?? null,
    nationality: input.nationality ?? null,
    kycStatus: "pending",
  };
  demoStore.clients.set(client.id, client);
  return client;
}

function mapClient(r: any): PublicClient {
  return {
    id: r.id,
    type: r.type,
    firstName: r.firstName,
    lastName: r.lastName,
    cin: r.cin ?? null,
    passportNumber: r.passportNumber ?? null,
    phone: r.phone,
    email: r.email ?? null,
    address: r.address ?? null,
    city: r.city ?? null,
    licenseNumber: r.licenseNumber ?? null,
    licenseExpiryDate: r.licenseExpiryDate ?? null,
    licenseCountry: r.licenseCountry ?? null,
    nationality: r.nationality ?? null,
    kycStatus: r.kycStatus,
  };
}

function safeParseJson(raw: string | null): Record<string, any> | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

// --- Détection de colonnes additives sur Reservation (ex: pickupLocation) ---
let _resColCache = new Map<string, boolean>();
async function reservationColExists(col: string): Promise<boolean> {
  if (_resColCache.has(col)) return _resColCache.get(col)!;
  try {
    const r = await qOne<any>(
      `SELECT 1 AS ok FROM information_schema.columns WHERE table_name='Reservation' AND column_name=$1 LIMIT 1`,
      [col]
    );
    _resColCache.set(col, !!r);
    return !!r;
  } catch {
    _resColCache.set(col, false);
    return false;
  }
}

const REFERENCE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const REFERENCE_SUFFIX_LENGTH = 8;
const RESERVATION_REFERENCE_RETRIES = 5;

function randomReferenceSuffix(): string {
  let out = "";
  for (let i = 0; i < REFERENCE_SUFFIX_LENGTH; i++) {
    out += REFERENCE_ALPHABET[randomInt(0, REFERENCE_ALPHABET.length)];
  }
  return out;
}

function generateReservationReference(): string {
  // En mode démo, le préfixe DEMO- rend une référence fictive
  // immédiatement identifiable. Normalement inatteignable (persistReservation
  // ne fait jamais d'INSERT SQL en mode démo) : simple garde de sécurité.
  const prefix = demoFallbackAllowed() ? "DEMO-RES" : "RES";
  return `${prefix}-${new Date().getFullYear()}-${randomReferenceSuffix()}`;
}

function isUniqueViolation(e: unknown): boolean {
  return (e as any)?.code === "23505";
}

async function persistReservation(
  input: BookingInput,
  vehicle: PublicVehicle,
  client: PublicClient,
  pricing: PricingResult,
  optionsIds: string[],
): Promise<PublicReservation> {
  // MODE DÉMO : jamais d'INSERT SQL — la réservation vit dans le store
  // mémoire, même si la base est joignable (aucune ligne réelle créée).
  if (demoFallbackAllowed()) {
    return persistDemoReservation(input, vehicle, client, pricing, optionsIds);
  }
  // --- Encodage des métadonnées non-persistées dans `options` (JSON) ---
  // Votre table Reservation n'a pas de colonnes pickupLocation/dropoffLocation.
  // On les encode dans le champ `options` existant (JSON) pour que l'app
  // puisse les lire. Si un jour les colonnes existent, on les écrit directement.
  const rawOptions = safeParseJson(input.options ?? null);
  const enrichedOptions = {
    ...(rawOptions ?? {}),
    ids: optionsIds,
    pricing: {
      dailyRate: pricing.dailyRate,
      days: pricing.days,
      discountPercent: pricing.discountPercent,
      discountAmount: pricing.discountAmount,
      total: pricing.total,
    },
    pickupLocation: input.pickupLocation ?? null,
    dropoffLocation: input.dropoffLocation ?? null,
    licenseNumber: input.licenseNumber ?? null,
    licenseCountry: input.licenseCountry ?? null,
    nationality: input.nationality ?? null,
    source: "website",
  };
  const optionsJson = JSON.stringify(enrichedOptions);

  // Détection colonne pickupLocation/dropoffLocation (additives optionnelles)
  const hasPickupCol = await reservationColExists("pickupLocation");
  const hasDropoffCol = await reservationColExists("dropoffLocation");

  let lastError: unknown = null;
  for (let attempt = 1; attempt <= RESERVATION_REFERENCE_RETRIES; attempt++) {
    const reference = generateReservationReference();
    try {
      const insertCols = [
        "reference", "\"vehicleId\"", "\"clientId\"", "\"startDate\"", "\"endDate\"",
        "\"dailyPriceHT\"", "days", "\"subtotalHT\"", "\"tvaRate\"", "\"tvaAmount\"", "\"totalTTC\"",
        "\"depositAmount\"", "status", "\"paymentStatus\"", "options",
      ];
      const insertVals = [
        "$1","$2","$3","$4","$5","$6","$7","$8","$9","$10","$11","$12","'pending'","'unpaid'","$13",
      ];
      const params: any[] = [
        reference,
        vehicle.id,
        client.id,
        new Date(input.startDate),
        new Date(input.endDate),
        pricing.dailyRate,
        pricing.days,
        pricing.total, // Legacy `subtotalHT`: stores the final TTC total.
        0, // Legacy `tvaRate`: no VAT is added to TTC rates.
        0, // Legacy `tvaAmount`: deliberately zero.
        pricing.total,
        pricing.depositAmount,
        optionsJson,
      ];
      let colIdx = 14;
      if (hasPickupCol) { insertCols.push("\"pickupLocation\""); insertVals.push(`$${colIdx++}`); params.push(input.pickupLocation ?? null); }
      if (hasDropoffCol) { insertCols.push("\"dropoffLocation\""); insertVals.push(`$${colIdx++}`); params.push(input.dropoffLocation ?? null); }

      const row = await qOne<any>(
        `INSERT INTO "Reservation"
          (${insertCols.join(", ")})
         VALUES (${insertVals.join(", ")})
         RETURNING id, reference, "vehicleId", "clientId", "startDate", "endDate",
                   "dailyPriceHT", days, "subtotalHT", "tvaRate", "tvaAmount", "totalTTC",
                   "depositAmount", status, "paymentStatus", options, "clientSignature", "signedAt", "createdAt"`,
        params
      );
      if (!row) throw new Error("INSERT Reservation sans RETURNING");
      const reservation = mapReservation(row);
      reservation.vehicle = vehicle;
      reservation.client = client;
      reservation.pickupLocation = input.pickupLocation ?? null;
      reservation.dropoffLocation = input.dropoffLocation ?? null;
      // Notifications (in-app + email/WhatsApp si configurés)
      await notifyNewReservation({
        type: "reservation_new",
        title: `Nouvelle réservation ${reference}`,
        message: `Réservation ${reference} — ${vehicle.brand} ${vehicle.model} du ${new Date(input.startDate).toLocaleDateString("fr-FR")} au ${new Date(input.endDate).toLocaleDateString("fr-FR")}. Client : ${client.firstName} ${client.lastName}, ${client.phone}.`,
        reservationId: row.id,
        reference,
        vehicleLabel: `${vehicle.brand} ${vehicle.model} · ${vehicle.plate}`,
      });
      try {
        await q(
          `INSERT INTO "AuditLog" (action, entity, "entityId", "entityLabel", details, "ipAddress")
           VALUES ('create', 'reservation', $1, $2, $3, null)`,
          [row.id, reference, `Réservation publique ${reference} — ${vehicle.brand} ${vehicle.model} (statut: pending)`]
        );
      } catch (e) {
        // Best-effort (l'audit ne doit pas faire échouer la réservation),
        // mais l'échec est journalisé : traçabilité observable.
        logEvent("AUDIT_INSERT_FAILED", "warn", {
          reference,
          error: errorMessage(e),
        });
      }
      return reservation;
    } catch (e) {
      lastError = e;
      if (isUniqueViolation(e) && attempt < RESERVATION_REFERENCE_RETRIES) {
        console.warn(`[persistReservation] référence en conflit, retry ${attempt}/${RESERVATION_REFERENCE_RETRIES}`);
        continue;
      }
      // Message uniquement (le `detail` PostgreSQL peut contenir la ligne
      // fautive — données personnelles — jamais d'objet brut dans les logs).
      console.error(`[persistReservation] INSERT ECHOUE : ${errorMessage(e)}`);
      break;
    }
  }

  // MODE DÉMO déjà traité en tête de fonction : ici, sans DEMO_MODE,
  // tout échec d'INSERT remonte (503) — plus de persistance mémoire
  // implicite.
  throwRepositoryUnavailable("persistReservation", lastError);
}

/**
 * Réservation du store mémoire — MODE DÉMO uniquement (DEMO_MODE=true).
 * Aucun INSERT SQL (ni Reservation, ni AuditLog) : la réservation vit en
 * mémoire avec une référence DEMO-RES-…, même si la base est joignable.
 */
async function persistDemoReservation(
  input: BookingInput,
  vehicle: PublicVehicle,
  client: PublicClient,
  pricing: PricingResult,
  optionsIds: string[],
): Promise<PublicReservation> {
  const demoOptionsJson = JSON.stringify({
    ...(safeParseJson(input.options ?? null) ?? {}),
    ids: optionsIds,
    pricing: {
      dailyRate: pricing.dailyRate,
      days: pricing.days,
      discountPercent: pricing.discountPercent,
      discountAmount: pricing.discountAmount,
      total: pricing.total,
    },
    pickupLocation: input.pickupLocation ?? null,
    dropoffLocation: input.dropoffLocation ?? null,
    licenseNumber: input.licenseNumber ?? null,
    licenseCountry: input.licenseCountry ?? null,
    nationality: input.nationality ?? null,
    source: "website",
  });
  const reservation: PublicReservation = {
    id: `demo-res-${Date.now()}`,
    reference: nextDemoReference(),
    vehicleId: vehicle.id,
    clientId: client.id,
    startDate: new Date(input.startDate),
    endDate: new Date(input.endDate),
    dailyRate: pricing.dailyRate,
    days: pricing.days,
    total: pricing.total,
    discountPercent: pricing.discountPercent,
    discountAmount: pricing.discountAmount,
    depositAmount: pricing.depositAmount,
    status: "pending",
    paymentStatus: "unpaid",
    options: demoOptionsJson,
    pickupLocation: input.pickupLocation ?? null,
    dropoffLocation: input.dropoffLocation ?? null,
    createdAt: new Date(),
    vehicle,
    client,
  };
  demoStore.reservations.set(reservation.reference, reservation);
  // Notifications : en mode démo, createNotification et les canaux
  // externes (email/WhatsApp) sont neutralisés avec un log — jamais
  // d'écriture en base ni d'envoi réel.
  await notifyNewReservation({
    type: "reservation_new",
    title: `Nouvelle réservation ${reservation.reference}`,
    message: `Réservation ${reservation.reference} — ${vehicle.brand} ${vehicle.model} du ${new Date(input.startDate).toLocaleDateString("fr-FR")} au ${new Date(input.endDate).toLocaleDateString("fr-FR")}. Client : ${client.firstName} ${client.lastName}, ${client.phone}.`,
    reservationId: reservation.id,
    reference: reservation.reference,
    vehicleLabel: `${vehicle.brand} ${vehicle.model} · ${vehicle.plate}`,
  });
  return reservation;
}

function mapReservation(r: any): PublicReservation {
  // La base n'a pas de colonnes pickupLocation/dropoffLocation → ils sont
  // encodés dans le JSON `options`. On les extrait pour l'affichage public.
  let pickup = r.pickupLocation ?? null;
  let dropoff = r.dropoffLocation ?? null;
  const parsedOptions = safeParseJson(r.options ?? null);
  if (parsedOptions) {
    pickup = pickup ?? parsedOptions.pickupLocation ?? null;
    dropoff = dropoff ?? parsedOptions.dropoffLocation ?? null;
  }
  const storedPricing = parsedOptions?.pricing && typeof parsedOptions.pricing === "object"
    ? parsedOptions.pricing as Record<string, unknown>
    : null;
  const isNewTtcPricing = Number(r.tvaRate) === 0 && Number(r.tvaAmount) === 0;
  const storedDiscount = storedPricing?.discountPercent;
  const discountPercent: 0 | 10 = storedDiscount === 10 || (!storedPricing && isNewTtcPricing && r.days >= 7) ? 10 : 0;
  // Legacy rows remain unchanged in storage; convert their historical HT daily rate
  // to a TTC display amount while preserving their recorded totalTTC.
  const dailyRate = typeof storedPricing?.dailyRate === "number"
    ? storedPricing.dailyRate
    : Math.round(Number(r.dailyPriceHT ?? 0) * (1 + Number(r.tvaRate ?? 0)));
  return {
    id: r.id,
    reference: r.reference,
    vehicleId: r.vehicleId,
    clientId: r.clientId,
    startDate: r.startDate,
    endDate: r.endDate,
    dailyRate,
    days: r.days,
    total: typeof storedPricing?.total === "number" ? storedPricing.total : r.totalTTC,
    discountPercent,
    discountAmount: discountPercent
      ? (typeof storedPricing?.discountAmount === "number"
          ? storedPricing.discountAmount
          : Math.max(0, r.dailyPriceHT * r.days - r.totalTTC))
      : 0,
    depositAmount: r.depositAmount,
    status: r.status,
    paymentStatus: r.paymentStatus,
    options: r.options ?? null,
    pickupLocation: pickup,
    dropoffLocation: dropoff,
    createdAt: r.createdAt,
    vehicle: null,
    client: null,
    ...("clientSignature" in r ? { clientSignature: r.clientSignature ?? null } : {}),
    ...("signedAt" in r ? { signedAt: r.signedAt ?? null } : {}),
  } as PublicReservation;
}

export async function getReservationByReference(
  reference: string,
  opts: { includeClient?: boolean } = {}
): Promise<PublicReservation | null> {
  // MODE DÉMO : les réservations créées en démo vivent en mémoire — on les
  // résout AVANT la base. Les références réelles restent lisibles (lecture
  // seule autorisée en mode démo).
  if (demoFallbackAllowed()) {
    const demoRes = demoStore.reservations.get(reference);
    if (demoRes) return demoRes;
  }
  try {
    const row = await qOne<any>(
      `SELECT r.id, r.reference, r."vehicleId", r."clientId", r."startDate", r."endDate",
              r."dailyPriceHT", r.days, r."subtotalHT", r."tvaRate", r."tvaAmount", r."totalTTC",
              r."depositAmount", r.status, r."paymentStatus", r.options, r."clientSignature", r."signedAt", r."createdAt"
       FROM "Reservation" r WHERE r.reference = $1`,
      [reference]
    );
    if (!row) return null;
    const reservation = mapReservation(row);
    reservation.vehicle = await getVehicleById(row.vehicleId);
    if (opts.includeClient) {
      try {
        const cli = await qOne<any>(
          `SELECT id, type, "firstName", "lastName", cin, "passportNumber", phone, email,
                  address, city, "licenseNumber", "licenseExpiryDate", "licenseCountry",
                  nationality, "kycStatus"
           FROM "Client" WHERE id = $1`,
          [row.clientId]
        );
        if (cli) reservation.client = mapClient(cli);
      } catch (e) {
        if (!shouldUseDemoFallback("getReservationByReference:client", e)) {
          throwRepositoryUnavailable("getReservationByReference:client", e);
        }
      }
    }
    return reservation;
  } catch (e) {
    if (shouldUseDemoFallback("getReservationByReference", e)) {
      return demoStore.reservations.get(reference) ?? null;
    }
    throwRepositoryUnavailable("getReservationByReference", e);
  }
}

/**
 * Enregistre la signature électronique du client sur une réservation.
 * Met à jour clientSignature + signedAt (colonnes existantes).
 * MODE DÉMO : la signature n'est JAMAIS écrite en base — uniquement dans
 * la réservation du store mémoire. Retourne true si mis à jour.
 */
export async function saveClientSignature(
  reference: string,
  signatureDataUrl: string
): Promise<boolean> {
  // MODE DÉMO : aucun UPDATE de la base, même joignable. Une réservation
  // réelle (lue depuis la base) ne peut donc pas être signée en démo :
  // on refuse proprement (log) plutôt que d'écrire pour de vrai.
  if (demoFallbackAllowed()) {
    const res = demoStore.reservations.get(reference);
    if (res) {
      (res as any).clientSignature = signatureDataUrl;
      (res as any).signedAt = new Date();
      (res as any).demoSignatureSavedAt = new Date();
      return true;
    }
    console.warn(
      `[signature] mode démo — aucune réservation démo « ${reference} » en mémoire : écriture en base refusée`
    );
    return false;
  }
  try {
    const updated = await qOne<any>(
      `UPDATE "Reservation"
       SET "clientSignature" = $1, "signedAt" = NOW()
       WHERE reference = $2
       RETURNING id`,
      [signatureDataUrl, reference]
    );
    return Boolean(updated);
  } catch (e) {
    // Depuis l'étape 1, l'échec DB remonte (503) — jamais de repli silencieux.
    // Le log structuré ajoute le code stable pour l'observabilité centralisée.
    logEvent("SIGNATURE_SAVE_FAILED", "error", {
      reference,
      error: errorMessage(e),
    });
    throwRepositoryUnavailable("saveClientSignature", e);
  }
}

/**
 * Récupère une réservation par référence à partir d'un token vérifié.
 * Le token a déjà été validé par verifySignatureToken (appelant).
 */
export async function getReservationForSignatureToken(reference: string): Promise<PublicReservation | null> {
  return getReservationByReference(reference);
}

export async function getRecentReservations(limit = 6): Promise<PublicReservation[]> {
  try {
    const rows = await q<any>(
      `SELECT id, reference, "vehicleId", "clientId", "startDate", "endDate",
              "dailyPriceHT", days, "subtotalHT", "tvaRate", "tvaAmount", "totalTTC",
              "depositAmount", status, "paymentStatus", options, "createdAt"
       FROM "Reservation" ORDER BY "createdAt" DESC LIMIT $1`,
      [limit]
    );
    const out: PublicReservation[] = [];
    for (const r of rows) {
      const res = mapReservation(r);
      res.vehicle = await getVehicleById(r.vehicleId);
      out.push(res);
    }
    return out;
  } catch (e) {
    if (shouldUseDemoFallback("getRecentReservations", e)) {
      return [...demoStore.reservations.values()].slice(0, limit);
    }
    throwRepositoryUnavailable("getRecentReservations", e);
  }
}

/**
 * Réservations dont la date de début tombe dans la fenêtre donnée (en heures),
 * pour l'envoi d'emails de rappel. Repli démo → réservations en mémoire.
 */
export async function getUpcomingReservations(
  withinHours = 48,
  statuses: string[] = ["pending", "confirmed"]
): Promise<PublicReservation[]> {
  try {
    const rows = await q<any>(
      `SELECT id, reference, "vehicleId", "clientId", "startDate", "endDate",
              "dailyPriceHT", days, "subtotalHT", "tvaRate", "tvaAmount", "totalTTC",
              "depositAmount", status, "paymentStatus", options, "createdAt"
       FROM "Reservation"
       WHERE "startDate" BETWEEN NOW() AND NOW() + ($1 || ' hours')::interval
         AND status = ANY($2)
       ORDER BY "startDate" ASC`,
      [`${withinHours}`, statuses]
    );
    const out: PublicReservation[] = [];
    for (const r of rows) {
      const res = mapReservation(r);
      res.vehicle = await getVehicleById(r.vehicleId);
      try {
        const cli = await qOne<any>(
          `SELECT id, type, "firstName", "lastName", cin, "passportNumber", phone, email,
                  address, city, "licenseNumber", "licenseExpiryDate", "licenseCountry",
                  nationality, "kycStatus"
           FROM "Client" WHERE id = $1`,
          [r.clientId]
        );
        if (cli) res.client = mapClient(cli);
      } catch (e) {
        if (!shouldUseDemoFallback("getUpcomingReservations:client", e)) {
          throwRepositoryUnavailable("getUpcomingReservations:client", e);
        }
      }
      out.push(res);
    }
    return out;
  } catch (e) {
    if (!shouldUseDemoFallback("getUpcomingReservations", e)) {
      throwRepositoryUnavailable("getUpcomingReservations", e);
    }
    const cutoff = Date.now() + withinHours * 3600_000;
    const now = Date.now();
    return [...demoStore.reservations.values()].filter(
      (r) => {
        const t = new Date(r.startDate).getTime();
        return t >= now && t <= cutoff;
      }
    );
  }
}
