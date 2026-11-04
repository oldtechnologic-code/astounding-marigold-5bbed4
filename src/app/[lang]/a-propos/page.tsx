import type { Metadata } from "next";
import { AboutClient } from "@/components/site/about-client";
import { buildMetadata } from "@/lib/seo";
import { dictionaries } from "@/lib/messages";
import { toRouteLocale } from "@/lib/i18n-routing";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const locale = toRouteLocale((await params).lang);
  const { title, description } = dictionaries[locale].seo.about;
  return buildMetadata({ title, description, path: "/a-propos", locale });
}

export default function AboutPage() {
  return <AboutClient />;
}
