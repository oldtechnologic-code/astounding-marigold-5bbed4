import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, Calendar, MapPin, Car, Euro, Clock, Phone } from "lucide-react";
import { getReservationByReference } from "@/lib/repo";
import { buildMetadata } from "@/lib/seo";
import { formatMAD, formatDateShort } from "@/lib/format";
import { vehicleOptions } from "@/lib/content";
import { Button } from "@/components/ui/button";

type Params = Promise<{ reference: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { reference } = await params;
  return buildMetadata({
    title: `Réservation ${reference}`,
    description: "Votre demande de réservation a été enregistrée. Merci !",
    path: `/reservation/confirme/${reference}`,
    noIndex: true,
  });
}

export default async function ConfirmationPage({ params }: { params: Params }) {
  const { reference } = await params;
  const reservation = await getReservationByReference(reference);

  return (
    <section className="bg-hero">
      <div className="mx-auto max-w-3xl px-4 pb-24 pt-36 sm:px-6 lg:px-8">
        <div className="rounded-[2rem] border border-[#ff2a36]/20 bg-[#0b0b0f] p-8 shadow-2xl shadow-black/50 backdrop-blur sm:p-12">
          <div className="flex flex-col items-center text-center">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-emerald-500/15 border border-emerald-500/30 shadow-[0_0_30px_-6px_rgba(16,185,129,0.5)]">
              <CheckCircle2 className="h-11 w-11 text-emerald-400" />
            </div>
            <h1 className="mt-6 font-display text-3xl font-extrabold text-navy">Demande enregistrée !</h1>
            <p className="mt-3 max-w-md text-muted-foreground">
              Votre demande de réservation a bien été transmise à notre équipe. Nous vous
              contacterons rapidement pour la confirmer. Conservez cette référence :
            </p>
            <div className="mt-5 rounded-2xl border border-border bg-background px-6 py-3 font-mono text-lg font-bold text-navy">
              {reference}
            </div>
          </div>

          {reservation ? (
            <div className="mt-10 space-y-5">
              <h2 className="font-display text-lg font-bold text-navy">Récapitulatif</h2>

              <div className="rounded-2xl border border-border p-5">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-navy text-white">
                    <Car className="h-6 w-6" />
                  </div>
                  <div>
                    <div className="font-display font-bold text-navy">
                      {reservation.vehicle ? `${reservation.vehicle.brand} ${reservation.vehicle.model}` : "Véhicule"}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {reservation.vehicle ? `${reservation.vehicle.category.name} · ${reservation.vehicle.year}` : ""}
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Fact icon={Calendar} label="Départ" value={`${formatDateShort(reservation.startDate)}`} />
                <Fact icon={Clock} label="Retour" value={`${formatDateShort(reservation.endDate)}`} />
                <Fact icon={MapPin} label="Prise en charge" value={reservation.pickupLocation || "—"} />
                <Fact icon={MapPin} label="Restitution" value={reservation.dropoffLocation || "—"} />
                <Fact icon={Car} label="Durée" value={`${reservation.days} jour${reservation.days > 1 ? "s" : ""}`} />
                <Fact icon={Euro} label="Total TTC" value={formatMAD(reservation.totalTTC)} />
              </div>

              <PricingDetail reservation={reservation} />

              <div className="rounded-2xl border border-border bg-background p-5 text-sm text-muted-foreground">
                <p className="flex items-center gap-2">
                  <Phone className="h-4 w-4 text-[#ff2a36]" />
                  Pour toute question, contactez-nous au <span className="font-semibold text-navy">+212 661 412759</span> ou
                  sur WhatsApp en citant votre référence.
                </p>
              </div>
            </div>
          ) : (
            <p className="mt-8 text-center text-sm text-muted-foreground">
              Détails indisponibles. Si cette demande vient d'être créée, rafraîchissez la page.
            </p>
          )}

          <div className="mt-10 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
            <Link href="/vehicules">
              <Button variant="secondary" className="w-full sm:w-auto">Voir la flotte</Button>
            </Link>
            <Link href="/">
              <Button variant="primary" className="w-full sm:w-auto">Retour à l'accueil</Button>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

function Fact({ icon: Icon, label, value }: { icon: typeof Car; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-border p-4">
      <Icon className="h-5 w-5 shrink-0 text-[#ff2a36]" />
      <div>
        <div className="text-xs text-muted-foreground">{label}</div>
        <div className="text-sm font-semibold text-navy">{value}</div>
      </div>
    </div>
  );
}

/** Lit les options sélectionnées depuis le JSON `options` de la réservation. */
function parseSelectedOptions(optionsRaw: string | null): { id: string; label: string; totalHT: number }[] {
  if (!optionsRaw) return [];
  try {
    const parsed = JSON.parse(optionsRaw);
    if (parsed?.options && Array.isArray(parsed.options)) {
      return parsed.options.map((o: any) => ({
        id: o.id,
        label: o.label,
        totalHT: o.totalHT ?? 0,
      }));
    }
    if (Array.isArray(parsed.ids)) {
      return parsed.ids
        .map((id: any) => {
          const opt = vehicleOptions.find((o) => o.id === id);
          return opt ? { id, label: opt.label, totalHT: 0 } : null;
        })
        .filter(Boolean) as { id: string; label: string; totalHT: number }[];
    }
  } catch {
    /* ignore */
  }
  return [];
}

function PricingDetail({ reservation }: { reservation: any }) {
  const selected = parseSelectedOptions(reservation.options);
  const optionsHT = (() => {
    try {
      const parsed = JSON.parse(reservation.options || "{}");
      return typeof parsed.optionsHT === "number" ? parsed.optionsHT : 0;
    } catch {
      return 0;
    }
  })();
  const vehicleHT = reservation.subtotalHT - optionsHT;

  return (
    <div className="rounded-2xl border border-border bg-background p-5 text-sm">
      <div className="flex justify-between py-1">
        <span className="text-muted-foreground">Véhicule ({reservation.days} j)</span>
        <span className="font-semibold text-navy">{formatMAD(vehicleHT)}</span>
      </div>
      {selected.length > 0 && (
        <>
          {selected.map((o) => (
            <div key={o.id} className="flex justify-between py-1">
              <span className="text-muted-foreground">{o.label}</span>
              <span className="font-medium text-navy">{formatMAD(o.totalHT)}</span>
            </div>
          ))}
          <div className="flex justify-between py-1 border-t border-border/60">
            <span className="text-muted-foreground">Options (HT)</span>
            <span className="font-medium text-navy">{formatMAD(optionsHT)}</span>
          </div>
        </>
      )}
      <div className="flex justify-between py-1">
        <span className="text-muted-foreground">TVA 20%</span>
        <span className="font-medium text-navy">{formatMAD(reservation.tvaAmount)}</span>
      </div>
      <div className="flex justify-between py-2 border-t border-border">
        <span className="font-semibold text-navy">Total TTC</span>
        <span className="font-display text-lg font-extrabold text-navy">{formatMAD(reservation.totalTTC)}</span>
      </div>
    </div>
  );
}
