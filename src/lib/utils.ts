import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}

export function formatSlug(brand: string, model: string): string {
  return `${slugify(brand)}-${slugify(model)}`;
}

/**
 * Extrait un suffixe stable de 6 caractères alphanumériques en minuscules depuis l'identifiant.
 * Exemple : "c1b2c3d4-e5f6-7a8b-9c0d-1e2f3a4b5c6d" -> "4b5c6d", "veh-test-1" -> "etest1"
 */
export function extractIdSuffix(id: string): string {
  const clean = id.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (clean.length === 0) return slugify(id);
  return clean.slice(-6);
}

/**
 * Extrait le suffixe complet basé sur l'identifiant (en cas de collision).
 */
export function extractFullIdSuffix(id: string): string {
  const s = slugify(id);
  if (s) return s;
  return id.toLowerCase().replace(/[^a-z0-9]/g, "");
}

/** Slug SEO unique d'un véhicule (client-safe, ne dépend pas de la base). */
export function vehicleSlug(v: { brand: string; model: string; id?: string | null }): string {
  const base = formatSlug(v.brand, v.model);
  if (!v.id) return base;
  const suffix = extractIdSuffix(v.id);
  return suffix ? `${base}-${suffix}` : base;
}
