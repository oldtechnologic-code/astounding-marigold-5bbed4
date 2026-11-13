import type { Metadata } from "next";
import { GuideIndex, guideCopy } from "@/components/site/roadtrip-guides";
import { toRouteLocale } from "@/lib/i18n-routing";
import { buildMetadata } from "@/lib/seo";

type Params = Promise<{ lang: string }>;
type Search = Promise<{ duration?: string; departure?: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const locale = toRouteLocale((await params).lang);
  const t = guideCopy[locale];
  return buildMetadata({ title: t.eyebrow, description: t.intro, path: "/guides", locale, noIndex: true });
}

export default async function GuidesIndexPage({ params, searchParams }: { params: Params; searchParams: Search }) {
  const locale = toRouteLocale((await params).lang);
  const { duration, departure } = await searchParams;
  return <GuideIndex locale={locale} duration={duration} departure={departure} />;
}
