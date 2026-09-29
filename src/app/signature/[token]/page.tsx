import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { FileX } from "lucide-react";
import { verifySignatureToken } from "@/lib/signature-token";
import { getReservationForSignatureToken, isRepositoryUnavailableError } from "@/lib/repo";
import { buildMetadata } from "@/lib/seo";
import { SignaturePortalClient } from "@/components/site/signature-portal-client";
import { rateLimit, getClientIpFromHeaders } from "@/lib/rate-limit";

type Params = Promise<{ token: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  return buildMetadata({
    title: "Signature du contrat de location",
    description: "Signez électroniquement votre contrat de location de voiture.",
    noIndex: true,
  });
}

function MessageCard({ title, message }: { title: string; message: string }) {
  return (
    <section className="min-h-screen bg-background px-4 pt-[calc(var(--header-h)+2rem)] pb-16 sm:pb-20">
      <div className="mx-auto max-w-xl">
        <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-lift">
          <div className="h-1 w-full rule-duo" aria-hidden="true" />
          <div className="p-8 text-center sm:p-10">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-danger-border bg-danger-bg">
              <FileX className="h-7 w-7 text-danger" strokeWidth={1.8} />
            </div>
            <h1 className="mt-5 font-display text-2xl font-extrabold tracking-[-0.03em] text-foreground">{title}</h1>
            <p className="mx-auto mt-3 max-w-sm text-sm leading-7 text-foreground-soft">{message}</p>
            <Link href="/contact" className="mt-6 inline-flex select-none items-center justify-center gap-2 rounded-full font-semibold tracking-[-0.01em] transition-all duration-200 ease-out active:scale-[0.985] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-45 border border-border-strong bg-transparent text-foreground hover:bg-surface-muted hover:border-foreground/30 focus-visible:ring-foreground/20 h-11 px-5 text-sm">
              Contacter l'agence
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

export default async function SignaturePage({ params }: { params: Params }) {
  const { token } = await params;

  const h = await headers();
  const rl = await rateLimit(`signature-page:${getClientIpFromHeaders(h)}:${token.slice(0, 32)}`, 30);
  if (!rl.ok) {
    return <MessageCard title="Trop de requêtes" message="Veuillez patienter quelques instants avant de réessayer." />;
  }

  let reference: string | null = null;
  try {
    reference = verifySignatureToken(token);
  } catch (e) {
    console.error("[signature-page] configuration signature invalide", e);
    return <MessageCard title="Service indisponible" message="Le service de signature est temporairement indisponible. Contactez l'agence." />;
  }

  let reservation = null;
  try {
    reservation = reference ? await getReservationForSignatureToken(reference) : null;
  } catch (e) {
    if (isRepositoryUnavailableError(e)) {
      return <MessageCard title="Service indisponible" message="Le service de signature est temporairement indisponible. Contactez l'agence." />;
    }
    throw e;
  }

  if (!reference || !reservation) {
    return (
      <MessageCard
        title="Lien invalide"
        message="Ce lien de signature est invalide ou a expiré. Contactez l'agence pour recevoir un nouveau lien."
      />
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
    subtotalHT: reservation.subtotalHT,
    tvaAmount: reservation.tvaAmount,
    totalTTC: reservation.totalTTC,
    depositAmount: reservation.depositAmount,
    status: reservation.status,
    alreadySigned: Boolean((reservation as any).clientSignature),
    signedAt: (reservation as any).signedAt ?? null,
  };

  return <SignaturePortalClient token={token} data={data} />;
}
