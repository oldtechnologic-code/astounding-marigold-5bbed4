import type { Metadata } from "next";
import { getReservationByReference } from "@/lib/repo";
import { toConfirmationReservationDto } from "@/lib/public-reservation";
import { buildMetadata } from "@/lib/seo";
import { dictionaries, fill } from "@/lib/messages";
import { toRouteLocale } from "@/lib/i18n-routing";
import { ConfirmationClient } from "@/components/site/confirmation-client";

type Params = Promise<{ reference: string; lang: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { reference, lang } = await params;
  const locale = toRouteLocale(lang);
  const seo = dictionaries[locale].seo.confirmation;
  return buildMetadata({
    title: fill(seo.title, { reference }),
    description: seo.description,
    path: `/reservation/confirme/${reference}`,
    noIndex: true,
    locale,
  });
}

export default async function ConfirmationPage({ params }: { params: Params }) {
  const { reference } = await params;
  const reservation = await getReservationByReference(reference);
  const safeReservation = toConfirmationReservationDto(reservation);

  return <ConfirmationClient reservation={safeReservation} reference={reference} />;
}
