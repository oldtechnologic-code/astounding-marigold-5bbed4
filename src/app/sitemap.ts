import { SITE_URL } from "@/lib/site-url";
import type { MetadataRoute } from "next";
import { getVehicles, resolveFleetSlugs } from "@/lib/repo";
import { fallbackOnRepositoryUnavailable } from "@/lib/static-fallbacks";
import { vehicleSlug } from "@/lib/utils";
import { LOCALES, localizedPath } from "@/lib/i18n-routing";

const BASE = SITE_URL;

export const revalidate = 3600;

const staticRoutes = [
  { path: "", priority: 1, changeFrequency: "weekly" as const },
  { path: "/vehicules", priority: 0.9, changeFrequency: "weekly" as const },
  { path: "/services", priority: 0.7, changeFrequency: "monthly" as const },
  { path: "/aeroport", priority: 0.7, changeFrequency: "monthly" as const },
  { path: "/location-avec-chauffeur", priority: 0.7, changeFrequency: "monthly" as const },
  { path: "/car-rental-with-driver", priority: 0.7, changeFrequency: "monthly" as const },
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

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const vehicles = await getVehicles({ includeUnavailable: true }).catch(
    fallbackOnRepositoryUnavailable([], "sitemap:vehicles")
  );

  const statics: MetadataRoute.Sitemap = staticRoutes.flatMap((r) =>
    localizedEntries(r.path, {
      lastModified: new Date(),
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
          lastModified: new Date(),
          changeFrequency: "weekly",
          priority: 0.8,
        }),
      );
    }
  }

  return [...vehicleRoutes, ...statics];
}
