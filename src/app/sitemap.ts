import type { MetadataRoute } from "next";
import { getVehicles, resolveFleetSlugs } from "@/lib/repo";
import { fallbackOnRepositoryUnavailable } from "@/lib/static-fallbacks";
import { vehicleSlug } from "@/lib/utils";

const BASE = process.env.NEXT_PUBLIC_SITE_URL || "https://ahmed-red-cars.ma";

export const revalidate = 3600;

const staticRoutes = [
  { path: "", priority: 1, changeFrequency: "weekly" as const },
  { path: "/vehicules", priority: 0.9, changeFrequency: "weekly" as const },
  { path: "/services", priority: 0.7, changeFrequency: "monthly" as const },
  { path: "/a-propos", priority: 0.6, changeFrequency: "monthly" as const },
  { path: "/faq", priority: 0.5, changeFrequency: "monthly" as const },
  { path: "/contact", priority: 0.8, changeFrequency: "monthly" as const },
  { path: "/mentions-legales", priority: 0.3, changeFrequency: "yearly" as const },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const vehicles = await getVehicles({ includeUnavailable: true }).catch(
    fallbackOnRepositoryUnavailable([], "sitemap:vehicles")
  );

  const statics: MetadataRoute.Sitemap = staticRoutes.map((r) => ({
    url: `${BASE}${r.path}`,
    lastModified: new Date(),
    changeFrequency: r.changeFrequency,
    priority: r.priority,
  }));

  const slugMap = resolveFleetSlugs(vehicles);
  const seenUrls = new Set<string>();
  const vehicleRoutes: MetadataRoute.Sitemap = [];

  for (const v of vehicles) {
    const slug = slugMap.get(v.id) || vehicleSlug(v);
    const url = `${BASE}/vehicules/${slug}`;
    if (!seenUrls.has(url)) {
      seenUrls.add(url);
      vehicleRoutes.push({
        url,
        lastModified: new Date(),
        changeFrequency: "weekly",
        priority: 0.8,
      });
    }
  }

  return [...vehicleRoutes, ...statics];
}
