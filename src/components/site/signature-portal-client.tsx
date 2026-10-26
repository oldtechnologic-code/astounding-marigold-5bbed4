"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertCircle, CircleCheck, Car, Calendar, FileText, MapPin, ShieldCheck, Loader2 } from "lucide-react";
import { useI18n } from "@/components/site/i18n-provider";
import { SignaturePad } from "@/components/site/signature-pad";
import { formatMAD, formatDate } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BrandLockup } from "@/components/ui/brand-lockup";

interface ContractData {
  reference: string;
  vehicle: { brand: string; model: string; plate: string } | null;
  startDate: string;
  endDate: string;
  days: number;
  pickupLocation: string | null;
  dropoffLocation: string | null;
  dailyRate: number;
  discountPercent: 0 | 10;
  discountAmount: number;
  total: number;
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
  const { t, locale } = useI18n();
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
      <section className="min-h-screen bg-background px-4 pt-[calc(var(--header-h)+2rem)] pb-16 sm:pb-20">
        <div className="mx-auto max-w-xl text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-ok-border bg-ok-bg">
            <CircleCheck className="h-8 w-8 text-ok" strokeWidth={2} />
          </div>
          <h1 className="mt-6 font-heading text-[1.75rem] font-medium tracking-heading text-foreground">
            {t.signature.signed}
          </h1>
          <p className="mx-auto mt-3 max-w-sm text-sm leading-7 text-foreground-soft">{t.signature.signedDesc}</p>
          <p className="mt-6 inline-flex items-center gap-2 rounded-full border border-border bg-surface px-4 py-1.5 text-sm font-medium text-foreground shadow-soft">
            <span className="text-xs font-medium uppercase tracking-[0.16em] text-foreground-faint">
              {t.signature.reference}
            </span>
            <span className="font-mono tracking-tight" dir="ltr">{data.reference}</span>
          </p>
          {data.signedAt && (
            <p className="mt-3 text-xs tabular-nums text-foreground-faint">
              {formatDate(data.signedAt, locale)}
            </p>
          )}
          <div className="mt-9">
                        <Link href="/" className="btn-primary">
              {t.signature.back}
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="min-h-screen bg-background px-4 pt-[calc(var(--header-h)+2rem)] pb-16 sm:pb-20">
      <div className="mx-auto max-w-2xl">
        {/* En-tête du document */}
        <div className="mb-5 flex items-center justify-between gap-3">
          <BrandLockup />
          <Badge tone="accent" dot>{t.signature.contractTitle}</Badge>
        </div>

        <article className="overflow-hidden rounded-2xl border border-border bg-surface shadow-lift">
          <header className="h-1 w-full rule-duo" aria-hidden="true" />
          <div className="p-6 sm:p-8">
            <div className="flex items-start gap-4">
              <span className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-graphite text-ivory">
                <FileText className="h-5 w-5" strokeWidth={1.9} />
              </span>
              <div className="min-w-0">
                <h1 className="font-heading text-[22px] font-medium leading-tight tracking-heading text-foreground">
                  {t.signature.title}
                </h1>
                <p className="mt-1.5 text-[13px] leading-6 text-foreground-soft">{t.signature.lead}</p>
              </div>
            </div>

            {/* Récapitulatif contractuel */}
            <div className="mt-8 rounded-xl border border-border">
              <div className="flex items-center justify-between gap-3 border-b border-border bg-surface-muted/60 px-5 py-3">
                <h2 className="font-sans text-[12px] font-medium uppercase tracking-[0.14em] text-foreground/70">
                  {t.signature.contractTitle}
                </h2>
                <p className="font-mono text-[12px] font-medium text-foreground" dir="ltr">{data.reference}</p>
              </div>
              <dl className="divide-y divide-border text-[13.5px]">
                <div className="flex items-center justify-between gap-4 px-5 py-3.5">
                  <dt className="flex items-center gap-2.5 font-medium text-foreground-faint">
                    <Car className="h-4 w-4" strokeWidth={1.9} /> {t.signature.vehicle}
                  </dt>
                  <dd className="text-end font-medium text-foreground">
                    {vehicleLabel}
                    {data.vehicle?.plate && <span className="ms-1.5 font-normal text-foreground-faint" dir="ltr">({data.vehicle.plate})</span>}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 px-5 py-3.5">
                  <dt className="flex items-center gap-2.5 font-medium text-foreground-faint">
                    <Calendar className="h-4 w-4" strokeWidth={1.9} /> {t.signature.period}
                  </dt>
                  <dd className="text-end font-medium tabular-nums text-foreground">
                    {formatDate(data.startDate, locale)} <span className="text-foreground-faint">→</span> {formatDate(data.endDate, locale)}
                  </dd>
                </div>
                {(data.pickupLocation || data.dropoffLocation) && (
                  <div className="flex items-center justify-between gap-4 px-5 py-3.5">
                    <dt className="flex items-center gap-2.5 font-medium text-foreground-faint">
                      <MapPin className="h-4 w-4" strokeWidth={1.9} /> {t.booking.pickup}
                    </dt>
                    <dd className="text-end text-[13px] font-medium text-foreground-soft">
                      {data.pickupLocation || "—"}
                      {data.dropoffLocation && data.dropoffLocation !== data.pickupLocation && (
                        <> <span className="text-foreground-faint">→</span> {data.dropoffLocation}</>
                      )}
                    </dd>
                  </div>
                )}
              </dl>
              <div className="grid grid-cols-2 gap-4 border-t border-border bg-surface-muted/40 px-5 py-4 text-[13px] sm:grid-cols-4">
                <Money label={t.bookingForm.dailyRateTTC || "Tarif journalier TTC"} value={formatMAD(data.dailyRate, locale)} />
                {data.discountPercent === 10 ? <Money label={t.bookingForm.discountLine || "Remise 10 % (dès 7 jours)"} value={`-${formatMAD(data.discountAmount, locale)}`} /> : <Money label={t.signature.deposit} value={formatMAD(data.depositAmount, locale)} />}
                <div>
                  <p className="text-xs font-medium uppercase tracking-[0.12em] text-foreground-faint">{t.bookingForm.totalPayOnPickup || "Total TTC à régler à la prise en charge"}</p>
                  <p className="mt-1 font-sans text-[15px] font-medium text-ink tnum">{formatMAD(data.total, locale)}</p>
                  <p className="mt-1 text-[10px] text-foreground-faint">{t.bookingForm.vatIncluded || "TVA 20 % incluse"}</p>
                </div>
                {data.discountPercent === 10 && <Money label={t.signature.deposit} value={formatMAD(data.depositAmount, locale)} />}
              </div>
            </div>

            {/* Conditions */}
            <div className="mt-5 flex items-start gap-3 rounded-xl border border-border bg-warm-white px-5 py-4">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-ok" strokeWidth={2} />
              <div className="min-w-0">
                <h3 className="text-[12px] font-medium uppercase tracking-[0.1em] text-foreground/75">{t.signature.termsTitle}</h3>
                <p className="mt-1.5 text-xs leading-6 text-foreground-soft">{t.signature.termsText}</p>
              </div>
            </div>

            {/* Signature */}
            <div className="mt-8 border-t border-border pt-7">
              <h3 className="font-heading text-[17px] font-medium tracking-heading text-foreground">{t.signature.padTitle}</h3>
              <div className="mt-4">
                <SignaturePad onChange={setSignature} placeholder={t.signature.signHere} />
              </div>

              {state === "error" && (
                <p role="alert" className="mt-4 flex items-center gap-2 rounded-lg border border-danger-border bg-danger-bg px-4 py-3 text-[13px] font-medium text-danger">
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{t.signature.error}</span>
                </p>
              )}

              <Button
                type="button"
                variant="primary"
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
              <p className="mt-3 text-center text-xs leading-5 text-foreground-faint">
                {data.days} {t.booking.days} · {formatMAD(data.total, locale)}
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
      <p className="text-xs font-medium uppercase tracking-[0.12em] text-foreground-faint">{label}</p>
      <p className="mt-1 text-[14px] font-medium tabular-nums text-foreground">{value}</p>
    </div>
  );
}
