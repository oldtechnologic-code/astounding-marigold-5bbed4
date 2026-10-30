"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { CircleCheck, Loader2, TriangleAlert } from "lucide-react";
import { useI18n } from "@/components/site/i18n-provider";
import { cn } from "@/lib/utils";

type ProFieldErrorKey = "company" | "phone";

export function ProQuoteClient({ waHref }: { waHref?: string }) {
  const { t } = useI18n();
  const f = t.pro.form;
  const uid = useId();

  const [company, setCompany] = useState("");
  const [phone, setPhone] = useState("");
  const [detailOpen, setDetailOpen] = useState(false);
  const [need, setNeed] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<ProFieldErrorKey, string>>>({});
  const [loading, setLoading] = useState(false);
  const [sentCompany, setSentCompany] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState("");

  const formRef = useRef<HTMLFormElement | null>(null);
  const statusRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!sentCompany) return;
    statusRef.current?.focus({ preventScroll: true });
  }, [sentCompany]);

  const validate = (): Partial<Record<ProFieldErrorKey, string>> => {
    const errors: Partial<Record<ProFieldErrorKey, string>> = {};
    if (company.trim().length < 2) errors.company = f.errorRequired;
    const digits = phone.replace(/[^0-9]/g, "");
    if (digits.length < 6 || !/^\+?[0-9][0-9 ()+.-]{4,19}$/.test(phone.trim())) {
      errors.phone = f.errorPhone;
    }
    return errors;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitError("");
    const errors = validate();
    setFieldErrors(errors);

    const firstInvalid = (["company", "phone"] as ProFieldErrorKey[]).find((key) => errors[key]);
    if (firstInvalid) {
      const target = formRef.current?.querySelector<HTMLElement>(`[data-pro-field="${firstInvalid}"]`);
      target?.focus({ preventScroll: true });
      target?.scrollIntoView({ block: "center", behavior: "smooth" });
      return;
    }

    const cleanCompany = company.trim();
    setLoading(true);
    try {
      const res = await fetch("/api/public/quote-pro", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          company: cleanCompany,
          contactName: cleanCompany.slice(0, 80),
          phone: phone.trim(),
          duration: "short",
          message: need.trim(),
        }),
      });
      if (res.ok) {
        setSentCompany(cleanCompany);
      } else {
        setSubmitError(f.error);
      }
    } catch {
      setSubmitError(f.error);
    } finally {
      setLoading(false);
    }
  };

  const companyId = `${uid}-company`;
  const phoneId = `${uid}-phone`;
  const needId = `${uid}-need`;
  const detailRegionId = `${uid}-detail-region`;

  return (
    <div id="pro-quote-form" className="scroll-mt-[calc(var(--header-h)+1rem)] text-start">
      <h3 className="font-heading text-[clamp(1.375rem,5.5vw,1.625rem)] font-medium leading-[1.06] text-ink">
        {t.pro.formTitle}
      </h3>

      {sentCompany ? (
        <div
          ref={statusRef}
          role="status"
          tabIndex={-1}
          className="mt-3.5 flex items-start gap-2.5 border-y border-ink/10 py-3.5 focus:outline-none"
        >
          <CircleCheck className="mt-0.5 size-5 shrink-0 text-ok" strokeWidth={1.8} aria-hidden="true" />
          <div className="min-w-0">
            <p className="font-heading text-lg font-medium leading-tight text-ink">{f.sent}</p>
            <p className="mt-0.5 text-[0.8125rem] leading-relaxed text-muted-on-light">
              {f.sentDesc.replace("{company}", sentCompany)}
            </p>
          </div>
        </div>
      ) : (
        <form ref={formRef} onSubmit={handleSubmit} noValidate className="mt-3.5 space-y-3">
          <div>
            <label htmlFor={companyId} className="block text-[0.8125rem] font-medium text-ink">
              {t.pro.quickForm.companyLabel}
            </label>
            <input
              id={companyId}
              name="company"
              data-pro-field="company"
              type="text"
              value={company}
              onChange={(e) => {
                setCompany(e.target.value);
                if (fieldErrors.company) setFieldErrors((prev) => ({ ...prev, company: undefined }));
              }}
              maxLength={160}
              placeholder={f.companyPh}
              autoComplete="organization"
              required
              aria-invalid={Boolean(fieldErrors.company)}
              aria-describedby={fieldErrors.company ? `${companyId}-err` : undefined}
              className={cn(
                "mt-1 block h-11 w-full rounded-xl border bg-surface ps-3.5 pe-3.5 text-start text-base text-ink placeholder:text-placeholder/75 transition-colors focus-visible:border-ink focus-visible:outline-none",
                fieldErrors.company ? "border-destructive" : "border-ink/15 hover:border-ink/30",
              )}
            />
            {fieldErrors.company ? (
              <p id={`${companyId}-err`} className="mt-1 text-xs text-destructive">
                {fieldErrors.company}
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor={phoneId} className="block text-[0.8125rem] font-medium text-ink">
              {t.pro.quickForm.phoneLabel}
            </label>
            <input
              id={phoneId}
              name="phone"
              data-pro-field="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              dir="ltr"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                if (fieldErrors.phone) setFieldErrors((prev) => ({ ...prev, phone: undefined }));
              }}
              maxLength={40}
              placeholder={f.phonePh}
              required
              aria-invalid={Boolean(fieldErrors.phone)}
              aria-describedby={fieldErrors.phone ? `${phoneId}-err` : undefined}
              className={cn(
                "mt-1 block h-11 w-full rounded-xl border bg-surface ps-3.5 pe-3.5 text-start text-base tabular-nums text-ink placeholder:text-placeholder/75 transition-colors focus-visible:border-ink focus-visible:outline-none rtl:text-end",
                fieldErrors.phone ? "border-destructive" : "border-ink/15 hover:border-ink/30",
              )}
            />
            {fieldErrors.phone ? (
              <p id={`${phoneId}-err`} className="mt-1 text-xs text-destructive">
                {fieldErrors.phone}
              </p>
            ) : null}
          </div>

          <div>
            {!detailOpen ? (
              <button
                type="button"
                aria-expanded={false}
                aria-controls={detailRegionId}
                onClick={() => setDetailOpen(true)}
                className="inline-flex cursor-pointer items-center py-0.5 text-start text-[0.8125rem] font-medium text-muted-on-light underline decoration-ink/20 underline-offset-4 transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              >
                {t.pro.quickForm.addDetail}
              </button>
            ) : (
              <div id={detailRegionId} className="space-y-1">
                <label htmlFor={needId} className="block text-[0.8125rem] font-medium text-ink">
                  {t.pro.quickForm.needLabel}
                </label>
                <textarea
                  id={needId}
                  name="message"
                  rows={2}
                  value={need}
                  onChange={(e) => setNeed(e.target.value)}
                  maxLength={2000}
                  placeholder={t.pro.quickForm.needPh}
                  className="block w-full rounded-xl border border-ink/15 bg-surface px-3.5 py-2.5 text-start text-base text-ink placeholder:text-placeholder/75 transition-colors hover:border-ink/30 focus-visible:border-ink focus-visible:outline-none"
                />
              </div>
            )}
          </div>

          {submitError ? (
            <p role="alert" className="flex items-center gap-2 border-s-2 border-destructive ps-2.5 text-xs text-destructive">
              <TriangleAlert className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
              <span>{submitError}</span>
            </p>
          ) : null}

          <button
            type="submit"
            disabled={loading}
            className="inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-ink px-6 py-3 text-[0.9375rem] font-medium text-white transition-colors hover:bg-ink-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink disabled:cursor-not-allowed disabled:bg-border disabled:text-disabled"
          >
            {loading ? <Loader2 className="size-4 shrink-0 animate-spin" strokeWidth={2.2} aria-hidden="true" /> : null}
            <span>{loading ? f.sending : t.pro.cta}</span>
          </button>
        </form>
      )}

      {waHref ? (
        <div className="mt-2.5 text-center">
          <a
            href={waHref}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-9 items-center justify-center text-[0.8125rem] font-medium text-muted-on-light underline decoration-ink/25 underline-offset-4 transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          >
            {f.orWhatsapp}
          </a>
        </div>
      ) : null}
    </div>
  );
}
