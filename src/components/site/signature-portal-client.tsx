"use client";

import { useState } from "react";
import Link from "next/link";
import { CircleCheck, Car, Calendar, FileText, MapPin, ShieldCheck, Loader2 } from "lucide-react";
import { useI18n } from "@/components/site/i18n-provider";
import { SignaturePad } from "@/components/site/signature-pad";
import { formatMAD, formatDate } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface ContractData {
  reference: string;
  vehicle: { brand: string; model: string; plate: string } | null;
  startDate: string;
  endDate: string;
  days: number;
  pickupLocation: string | null;
  dropoffLocation: string | null;
  subtotalHT: number;
  tvaAmount: number;
  totalTTC: number;
  depositAmount: number;
  status: string;
  alreadySigned: boolean;
  signedAt: string | null;
}

/**
 * Portail de signature — rendu « document officiel » : papier ivoire,
 * tableau récapitulatif à filets, encre sombre, action rouge unique.
 */
export function SignaturePortalClient({ token, data }: { token: string; data: ContractData }) {
  const { t } = useI18n();
  const [signature, setSignature] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [signed, setSigned] = useState(data.alreadySigned);

  const vehicleLabel = data.vehicle ? `${data.vehicle.brand} ${data.vehicle.model}` : "Véhicule";

  async function submit() {
    if (!signature) return;
    setState("sending");
    try {
      const res = await fetch(`/api/public/signature/${token}/sign`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ signature }),
      });
      if (res.ok) {
        setSigned(true);
        setState("done");
      } else {
        setState("error");
      }
    } catch {
      setState("error");
    }
  }

  if (signed) {
    return (
      <section className="min-h-screen bg-warm-white px-4 py-24 sm:py-32">
        <div className="mx-auto max-w-xl text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-ok-border bg-ok-bg">
            <CircleCheck className="h-8 w-8 text-ok" strokeWidth={2} />
          </div>
          <h1 className="mt-6 font-display text-[1.75rem] font-extrabold tracking-[-0.03em] text-foreground">
            {t.signature.signed}
          </h1>
          <p className="mx-auto mt-3 max-w-sm text-sm leading-7 text-foreground-soft">{t.signature.signedDesc}</p>
          <p className="mt-6 inline-flex items-center gap-2 rounded-full border border-border bg-surface px-4 py-1.5 text-sm font-semibold text-foreground shadow-soft">
            <span className="text-[10.5px] font-semibold uppercase tracking-[0.16em] text-foreground-faint">
              {t.signature.reference}
            </span>
            <span className="font-mono tracking-tight" dir="ltr">{data.reference}</span>
          </p>
          {data.signedAt && (
            <p className="mt-3 text-[11.5px] tabular-nums text-foreground-faint">
              {formatDate(data.signedAt)}
            </p>
          )}
          <div className="mt-9">
            <Link href="/">
              <Button variant="primary">{t.signature.back}</Button>
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="min-h-screen bg-ivory/70 px-4 py-24 sm:py-28">
      <div className="mx-auto max-w-2xl">
        {/* En-tête du document */}
        <div className="mb-5 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2.5" aria-label="AHMED-RED-CARS">
            <span className="flex h-11 w-[7.5rem] items-center justify-center overflow-hidden rounded-lg border border-black/10 bg-ink px-2 py-1.5 shadow-soft">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/arc-logo.png" alt="" className="h-full w-full object-contain" />
            </span>
            <span className="font-display text-sm font-extrabold tracking-[-0.02em] text-foreground">AHMED-RED-CARS</span>
          </Link>
          <Badge tone="accent" dot>{t.signature.contractTitle}</Badge>
        </div>

        <article className="overflow-hidden rounded-2xl border border-border bg-surface shadow-lift">
          <header className="h-1 w-full rule-red" aria-hidden="true" />
          <div className="p-6 sm:p-8">
            <div className="flex items-start gap-4">
              <span className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-graphite text-ivory">
                <FileText className="h-5 w-5" strokeWidth={1.9} />
              </span>
              <div className="min-w-0">
                <h1 className="font-display text-[22px] font-extrabold leading-tight tracking-[-0.03em] text-foreground">
                  {t.signature.title}
                </h1>
                <p className="mt-1.5 text-[13px] leading-6 text-foreground-soft">{t.signature.lead}</p>
              </div>
            </div>

            {/* Récapitulatif contractuel */}
            <div className="mt-8 rounded-xl border border-border">
              <div className="flex items-center justify-between gap-3 border-b border-border bg-ivory/60 px-5 py-3">
                <h2 className="font-display text-[12px] font-bold uppercase tracking-[0.14em] text-foreground/70">
                  {t.signature.contractTitle}
                </h2>
                <p className="font-mono text-[12px] font-bold text-foreground" dir="ltr">{data.reference}</p>
              </div>
              <dl className="divide-y divide-border text-[13.5px]">
                <div className="flex items-center justify-between gap-4 px-5 py-3.5">
                  <dt className="flex items-center gap-2.5 font-medium text-foreground-faint">
                    <Car className="h-4 w-4" strokeWidth={1.9} /> {t.signature.vehicle}
                  </dt>
                  <dd className="text-right font-semibold text-foreground">
                    {vehicleLabel}
                    {data.vehicle?.plate && <span className="ms-1.5 font-normal text-foreground-faint" dir="ltr">({data.vehicle.plate})</span>}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 px-5 py-3.5">
                  <dt className="flex items-center gap-2.5 font-medium text-foreground-faint">
                    <Calendar className="h-4 w-4" strokeWidth={1.9} /> {t.signature.period}
                  </dt>
                  <dd className="text-right font-semibold tabular-nums text-foreground">
                    {formatDate(data.startDate)} <span className="text-foreground-faint">→</span> {formatDate(data.endDate)}
                  </dd>
                </div>
                {(data.pickupLocation || data.dropoffLocation) && (
                  <div className="flex items-center justify-between gap-4 px-5 py-3.5">
                    <dt className="flex items-center gap-2.5 font-medium text-foreground-faint">
                      <MapPin className="h-4 w-4" strokeWidth={1.9} /> {t.booking.pickup}
                    </dt>
                    <dd className="text-right text-[13px] font-medium text-foreground-soft">
                      {data.pickupLocation || "—"}
                      {data.dropoffLocation && data.dropoffLocation !== data.pickupLocation && (
                        <> <span className="text-foreground-faint">→</span> {data.dropoffLocation}</>
                      )}
                    </dd>
                  </div>
                )}
              </dl>
              <div className="grid grid-cols-2 gap-4 border-t border-border bg-ivory/40 px-5 py-4 text-[13px] sm:grid-cols-4">
                <Money label={t.vehicleDetail.tarif} value={formatMAD(data.subtotalHT)} />
                <Money label="TVA" value={formatMAD(data.tvaAmount)} />
                <Money label={t.signature.deposit} value={formatMAD(data.depositAmount)} />
                <div>
                  <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-foreground-faint">{t.signature.total}</p>
                  <p className="mt-1 font-display text-[15px] font-extrabold text-red tnum">{formatMAD(data.totalTTC)}</p>
                </div>
              </div>
            </div>

            {/* Conditions */}
            <div className="mt-5 flex items-start gap-3 rounded-xl border border-border bg-warm-white px-5 py-4">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-ok" strokeWidth={2} />
              <div className="min-w-0">
                <h3 className="text-[12px] font-bold uppercase tracking-[0.1em] text-foreground/75">{t.signature.termsTitle}</h3>
                <p className="mt-1.5 text-xs leading-6 text-foreground-soft">{t.signature.termsText}</p>
              </div>
            </div>

            {/* Signature */}
            <div className="mt-8 border-t border-border pt-7">
              <h3 className="font-display text-[15px] font-bold tracking-[-0.02em] text-foreground">{t.signature.signHere}</h3>
              <div className="mt-4">
                <SignaturePad onChange={setSignature} placeholder={t.signature.signHere} />
              </div>

              {state === "error" && (
                <p role="alert" className="mt-4 rounded-lg border border-danger-border bg-danger-bg px-4 py-3 text-[13px] font-medium text-danger">
                  {t.signature.error}
                </p>
              )}

              <Button
                type="button"
                variant="primary"
                size="lg"
                onClick={submit}
                disabled={!signature || state === "sending"}
                className="mt-6 w-full"
              >
                {state === "sending" ? (
                  <>
                    <Loader2 className="h-4.5 w-4.5 animate-spin" /> {t.signature.signing}
                  </>
                ) : (
                  t.signature.signBtn
                )}
              </Button>
              <p className="mt-3 text-center text-[11px] leading-5 text-foreground-faint">
                {data.days} {t.booking.days} · {formatMAD(data.totalTTC)}
              </p>
            </div>
          </div>
        </article>
      </div>
    </section>
  );
}

function Money({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-foreground-faint">{label}</p>
      <p className="mt-1 text-[14px] font-semibold tabular-nums text-foreground">{value}</p>
    </div>
  );
}
