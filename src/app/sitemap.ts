import { SITE_URL } from "@/lib/site-url";
import type { MetadataRoute } from "next";
import { getVehicles, resolveFleetSlugs } from "@/lib/repo";
import { fallbackOnRepositoryUnavailable } from "@/lib/static-fallbacks";
import { vehicleSlug } from "@/lib/utils";
import { LOCALES, localizedPath } from "@/lib/i18n-routing";
import { CHAUFFEUR_SLUGS } from "@/data/chauffeur";

const BASE = SITE_URL;

export const revalidate = 3600;

const staticRoutes = [
  { path: "", priority: 1, changeFrequency: "weekly" as const },
  { path: "/vehicules", priority: 0.9, changeFrequency: "weekly" as const },
  { path: "/services", priority: 0.7, changeFrequency: "monthly" as const },
  { path: "/aeroport", priority: 0.7, changeFrequency: "monthly" as const },
  { path: "/a-propos", priority: 0.6, changeFrequency: "monthly" as const },
  { path: "/faq", priority: 0.5, changeFrequency: "monthly" as const },
  { path: "/contact", priority: 0.8, changeFrequency: "monthly" as const },
  { path: "/mentions-legales", priority: 0.3, changeFrequency: "yearly" as const },
];

/**
 * Une entrée par page ET par langue (/…, /ar/…, /en/…), chacune listant
 * ses versions alternatives (hreflang) — x-default : version française.
 */
function localizedEntries(
  path: string,
  entry: Omit<MetadataRoute.Sitemap[number], "url" | "alternates">,
): MetadataRoute.Sitemap {
  const url = (locale: (typeof LOCALES)[number]) => {
    const localized = localizedPath(path || "/", locale);
    return localized === "/" ? BASE : `${BASE}${localized}`;
  };
  const languages = { fr: url("fr"), ar: url("ar"), en: url("en"), "x-default": url("fr") };
  return LOCALES.map((locale) => ({ ...entry, url: url(locale), alternates: { languages } }));
}

/**
 * « Location avec chauffeur » — UN slug par langue (fr / ar :
 * /location-avec-chauffeur ; en : /car-rental-with-driver). Le sitemap ne
 * liste que l'adresse CANONIQUE de chaque langue : les deux dossiers de route
 * répondent dans toutes les langues, mais /en/location-avec-chauffeur (par
 * exemple) déclare /en/car-rental-with-driver comme canonique. Les lister
 * tous les deux envoyait aux moteurs des doublons et des hreflang
 * contradictoires.
 */
function chauffeurEntries(): MetadataRoute.Sitemap {
  const url = (locale: (typeof LOCALES)[number]) => `${BASE}${localizedPath(CHAUFFEUR_SLUGS[locale], locale)}`;
  const languages = { fr: url("fr"), ar: url("ar"), en: url("en"), "x-default": url("fr") };
  return LOCALES.map((locale) => ({
    url: url(locale),
    changeFrequency: "monthly" as const,
    priority: 0.7,
    alternates: { languages },
  }));
}

/*
 * Pas de `lastModified` : ni les pages ni les véhicules ne portent de date de
 * modification fiable. L'ancienne valeur — `new Date()`, l'heure de génération
 * — annonçait « modifié à l'instant » pour toutes les adresses à chaque
 * lecture ; un moteur qui constate qu'une date est fausse cesse de s'y fier.
 * Mieux vaut l'omettre.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const vehicles = await getVehicles({ includeUnavailable: true }).catch(
    fallbackOnRepositoryUnavailable([], "sitemap:vehicles")
  );

  const statics: MetadataRoute.Sitemap = staticRoutes.flatMap((r) =>
    localizedEntries(r.path, {
      changeFrequency: r.changeFrequency,
      priority: r.priority,
    }),
  );

  const slugMap = resolveFleetSlugs(vehicles);
  const seenUrls = new Set<string>();
  const vehicleRoutes: MetadataRoute.Sitemap = [];

  for (const v of vehicles) {
    const slug = slugMap.get(v.id) || vehicleSlug(v);
    const path = `/vehicules/${slug}`;
    if (!seenUrls.has(path)) {
      seenUrls.add(path);
      vehicleRoutes.push(
        ...localizedEntries(path, {
          changeFrequency: "weekly",
          priority: 0.8,
        }),
      );
    }
  }

  return [...statics, ...chauffeurEntries(), ...vehicleRoutes];
}
