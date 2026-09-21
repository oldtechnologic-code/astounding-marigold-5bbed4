import type { Metadata } from "next";
import Link from "next/link";
import { FileX } from "lucide-react";
import { verifySignatureToken } from "@/lib/signature-token";
import { getReservationForSignatureToken } from "@/lib/repo";
import { buildMetadata } from "@/lib/seo";
import { SignaturePortalClient } from "@/components/site/signature-portal-client";
import { Button } from "@/components/ui/button";

type Params = Promise<{ token: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  return buildMetadata({
    title: "Signature du contrat de location",
    description: "Signez électroniquement votre contrat de location de voiture.",
    noIndex: true,
  });
}

export default async function SignaturePage({ params }: { params: Params }) {
  const { token } = await params;
  const reference = verifySignatureToken(token);
  const reservation = reference ? await getReservationForSignatureToken(reference) : null;

  if (!reference || !reservation) {
    return (
      <section className="min-h-screen bg-background px-4 pt-[calc(var(--header-h)+2rem)] pb-16 sm:pb-20">
        <div className="mx-auto max-w-xl">
          <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-lift">
            <div className="h-1 w-full rule-duo" aria-hidden="true" />
            <div className="p-8 text-center sm:p-10">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-danger-border bg-danger-bg">
                <FileX className="h-7 w-7 text-danger" strokeWidth={1.8} />
              </div>
              <h1 className="mt-5 font-display text-2xl font-extrabold tracking-[-0.03em] text-foreground">Lien invalide</h1>
              <p className="mx-auto mt-3 max-w-sm text-sm leading-7 text-foreground-soft">
                Ce lien de signature est invalide ou a expiré. Contactez l'agence pour recevoir un nouveau lien.
              </p>
                            <Link href="/contact" className="inline-flex select-none items-center justify-center gap-2 rounded-full font-semibold tracking-[-0.01em] transition-all duration-200 ease-out active:scale-[0.985] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-45 border border-border-strong bg-transparent text-foreground hover:bg-surface-muted hover:border-foreground/30 focus-visible:ring-foreground/20 h-11 px-5 text-sm">
                Contacter l'agence
              </Link>
            </div>
          </div>
        </div>
      </section>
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
