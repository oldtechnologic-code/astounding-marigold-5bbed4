import type { Metadata } from "next";
import { headers } from "next/headers";
import { verifySignatureToken } from "@/lib/signature-token";
import { getReservationForSignatureToken, isRepositoryUnavailableError } from "@/lib/repo";
import { buildMetadata } from "@/lib/seo";
import { dictionaries } from "@/lib/messages";
import { toRouteLocale } from "@/lib/i18n-routing";
import { SignaturePortalClient } from "@/components/site/signature-portal-client";
import { SignatureMessageCard } from "@/components/site/signature-message-card";
import { rateLimit, getClientIpFromHeaders } from "@/lib/rate-limit";

type Params = Promise<{ token: string; lang: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const locale = toRouteLocale((await params).lang);
  const { title, description } = dictionaries[locale].seo.signature;
  return buildMetadata({
    title,
    description,
    noIndex: true,
    locale,
  });
}

export default async function SignaturePage({ params }: { params: Params }) {
  const { token } = await params;

  const h = await headers();
  const rl = await rateLimit("signature-page", getClientIpFromHeaders(h), 30, token.slice(0, 32));
  if (!rl.ok) {
    return <SignatureMessageCard kind="tooMany" />;
  }

  let reference: string | null = null;
  try {
    reference = verifySignatureToken(token);
  } catch (e) {
    console.error("[signature-page] configuration signature invalide", e);
    return <SignatureMessageCard kind="unavailable" />;
  }

  let reservation = null;
  try {
    reservation = reference ? await getReservationForSignatureToken(reference) : null;
  } catch (e) {
    if (isRepositoryUnavailableError(e)) {
      return <SignatureMessageCard kind="unavailable" />;
    }
    throw e;
  }

  if (!reference || !reservation) {
    return (
      <SignatureMessageCard kind="invalid" />
    );
  }

  const data = {
    reference: reservation.reference,
    vehicle: reservation.vehicle
      ? {
          brand: reservation.vehicle.brand,
          model: reservation.vehicle.model,
          plate: (reservation.vehicle as any).plate ?? "",
        }
      : null,
    startDate: new Date(reservation.startDate).toISOString(),
    endDate: new Date(reservation.endDate).toISOString(),
    days: reservation.days,
    pickupLocation: reservation.pickupLocation,
    dropoffLocation: reservation.dropoffLocation,
    dailyRate: reservation.dailyRate,
    discountPercent: reservation.discountPercent,
    discountAmount: reservation.discountAmount,
    total: reservation.total,
    depositAmount: reservation.depositAmount,
    status: reservation.status,
    alreadySigned: Boolean((reservation as any).clientSignature),
    signedAt: (reservation as any).signedAt ?? null,
  };

  return <SignaturePortalClient token={token} data={data} />;
}
