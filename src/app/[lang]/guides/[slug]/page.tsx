import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GuidePage, guideCopy } from "@/components/site/roadtrip-guides";
import { JsonLd } from "@/components/seo/json-ld";
import { guideBySlug, roadtripGuides } from "@/data/roadtrip-guides";
import { toRouteLocale } from "@/lib/i18n-routing";
import { buildMetadata } from "@/lib/seo";
import { absoluteUrl, breadcrumbLd, ORGANIZATION_REF, pageUrl } from "@/lib/structured-data";
import { getVehicles } from "@/lib/repo";
import { fallbackOnRepositoryUnavailable } from "@/lib/static-fallbacks";

type Params = Promise<{ lang: string; slug: string }>;
export const revalidate = 60;
export function generateStaticParams() { return roadtripGuides.map(({ slug }) => ({ slug })); }

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { lang, slug } = await params;
  const locale = toRouteLocale(lang);
  const guide = guideBySlug(slug);
  if (!guide) return buildMetadata({ title: guideCopy[locale].eyebrow, description: "", locale, noIndex: true });
  const tr = guide.translations[locale];
  return buildMetadata({ title: tr.seoTitle, description: tr.seoDescription, path: `/guides/${slug}`, image: guide.image, locale, noIndex: true });
}

export default async function RoadtripGuidePage({ params }: { params: Params }) {
  const { lang, slug } = await params;
  const locale = toRouteLocale(lang);
  const guide = guideBySlug(slug);
  if (!guide) notFound();
  const tr = guide.translations[locale];
  const vehicles = await getVehicles({ includeUnavailable: true }).catch(fallbackOnRepositoryUnavailable([], "guides:vehicles"));
  const route = `/guides/${slug}`;
  const article = { "@context": "https://schema.org", "@type": "Article", headline: tr.title, description: tr.hook, inLanguage: locale, mainEntityOfPage: pageUrl(route,locale), image: absoluteUrl(guide.image), publisher: ORGANIZATION_REF };
  const breadcrumb = breadcrumbLd(locale, guideCopy[locale].back, [{ name: guideCopy[locale].eyebrow, path: "/guides" }, { name: tr.title, path: route }]);
  return <><JsonLd data={[breadcrumb, article]} /><GuidePage guide={guide} locale={locale} vehicles={vehicles} /></>;
}
