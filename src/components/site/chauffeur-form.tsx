"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Loader2, MessageCircle, TriangleAlert } from "lucide-react";
import type { Locale } from "@/lib/messages";
import { configuredWhatsAppDigits } from "@/lib/contact-links";
import {
  CHAUFFEUR_DESTINATIONS,
  CHAUFFEUR_PICKUPS,
  CHAUFFEUR_SERVICES,
  type ChauffeurServiceId,
  chauffeurCopy,
} from "@/data/chauffeur";

/** Délai minimum de soumission (anti-bot passif) : 2 s. */
const MIN_SUBMIT_MS = 2000;
const PHONE_RE = /^[+0-9][0-9\s().-]{7,19}$/;

type Values = {
  service: ChauffeurServiceId;
  date: string;
  time: string;
  pickup: string;
  destination: string;
  duration: string;
  days: string;
  passengers: number;
  bags: number;
  name: string;
  phone: string;
  email: string;
  replyLang: Locale;
  message: string;
  consent: boolean;
};

type Errors = Partial<Record<keyof Values, string>>;

function todayISO() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

function fieldProps(id: string, error?: string) {
  return {
    id,
    "aria-invalid": error ? ("true" as const) : undefined,
    "aria-describedby": error ? `${id}-error` : undefined,
  };
}

export function ChauffeurForm({
  locale,
  phone,
  initialService = null,
  service: serviceProp = null,
  onServiceChange,
}: {
  locale: Locale;
  phone: string;
  initialService?: ChauffeurServiceId | null;
  /**
   * Service piloté depuis l'extérieur (accordéon de la page, en mobile) :
   * source unique de vérité quand il est fourni. La logique d'envoi, les
   * étapes et la validation restent identiques.
   */
  service?: ChauffeurServiceId | null;
  onServiceChange?: (service: ChauffeurServiceId) => void;
}) {
  const t = chauffeurCopy[locale].form;
  const whatsappDigits = configuredWhatsAppDigits(phone);
  const [step, setStep] = useState(0);
  const [values, setValues] = useState<Values>({
    service: initialService ?? "transfert",
    date: "",
    time: "",
    pickup: "",
    destination: "",
    duration: "",
    days: "",
    passengers: 2,
    bags: 2,
    name: "",
    phone: "",
    email: "",
    replyLang: locale,
    message: "",
    consent: false,
  });
  const [errors, setErrors] = useState<Errors>({});
  /* Service effectif : voir plus bas, après `set`. */
  const activeService = serviceProp ?? values.service;
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [failure, setFailure] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const mountedAt = useRef(Date.now());
  const summaryRef = useRef<HTMLDivElement | null>(null);
  const stepRef = useRef<HTMLDivElement | null>(null);

  const set = useCallback(<K extends keyof Values>(key: K, value: Values[K]) => {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((e) => (e[key] ? { ...e, [key]: undefined } : e));
  }, []);

  /* Service piloté par l'accordéon de la page quand la props est
     fournie ; l'état interne reste la source sinon. */
  const selectService = useCallback(
    (next: ChauffeurServiceId) => {
      if (onServiceChange) {
        onServiceChange(next);
        return;
      }
      set("service", next);
    },
    [onServiceChange, set],
  );

  const needsDuration = activeService !== "transfert";

  const validate = useCallback(
    (which: 0 | 1): Errors => {
      const next: Errors = {};
      if (which === 0) {
        if (!values.date) next.date = t.required;
        else if (values.date < todayISO()) next.date = t.invalidDate;
        if (!values.time) next.time = t.required;
        if (!values.pickup.trim()) next.pickup = t.required;
        if (!values.destination.trim()) next.destination = t.required;
        if (needsDuration && !values.duration) next.duration = t.required;
        if (needsDuration && values.duration === "days" && !values.days) next.days = t.required;
      } else {
        if (!values.name.trim()) next.name = t.required;
        if (!values.phone.trim()) next.phone = t.required;
        else if (!PHONE_RE.test(values.phone.trim())) next.phone = t.invalidPhone;
        if (values.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(values.email.trim()))
          next.email = t.invalidPhone;
        if (!values.consent) next.consent = t.required;
      }
      return next;
    },
    [t, values, needsDuration],
  );

  const goNext = () => {
    const next = validate(0);
    setErrors(next);
    if (Object.keys(next).length) {
      requestAnimationFrame(() => summaryRef.current?.focus());
      return;
    }
    setFailure("");
    setStep(1);
    requestAnimationFrame(() => stepRef.current?.focus());
  };

  const goBack = () => {
    setStep(0);
    requestAnimationFrame(() => stepRef.current?.focus());
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next = validate(1);
    setErrors(next);
    if (Object.keys(next).length) {
      requestAnimationFrame(() => summaryRef.current?.focus());
      return;
    }
    setSubmitting(true);
    setFailure("");
    // Délai minimum : une soumission plus rapide qu'un humain est suspecte.
    const waited = Date.now() - mountedAt.current;
    if (waited < MIN_SUBMIT_MS) await new Promise((r) => setTimeout(r, MIN_SUBMIT_MS - waited));
    try {
      const res = await fetch("/api/public/chauffeur", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, locale, website: honeypot }),
      });
      if (res.ok) setSent(true);
      else setFailure(t.errorText);
    } catch {
      setFailure(t.errorText);
    } finally {
      setSubmitting(false);
    }
  };

  const recapMessage = useMemo(() => {
    const c = chauffeurCopy[locale];
    const lines = [
      c.whatsappMessage,
      `${t.service} : ${t.services[activeService]}`,
      `${t.date} : ${values.date} ${values.time}`,
      `${t.pickup} : ${values.pickup}`,
      `${t.destination} : ${values.destination}`,
      needsDuration ? `${t.duration} : ${t.durations[Number(values.duration)] ?? values.days}` : "",
      `${t.passengers} : ${values.passengers} · ${t.bags} : ${values.bags}`,
      `${t.name} : ${values.name}`,
      `${t.phone} : ${values.phone}`,
      values.email ? `${t.email} : ${values.email}` : "",
      values.message ? values.message : "",
    ].filter(Boolean);
    return lines.join("\n");
  }, [locale, t, values, needsDuration]);

  useEffect(() => {
    if (sent) requestAnimationFrame(() => stepRef.current?.focus());
  }, [sent]);

  if (sent) {
    return (
      <div className="ch-card ch-success" ref={stepRef} tabIndex={-1}>
        <div className="ch-success__icon" aria-hidden="true">
          <Check className="h-6 w-6" strokeWidth={2.2} />
        </div>
        <h3 className="mt-4 font-heading text-2xl text-[hsl(var(--neutral-15))]">{t.successTitle}</h3>
        <p className="mx-auto mt-3 max-w-md text-[15px] leading-relaxed text-[hsl(var(--neutral-39))]">
          {t.successText}
        </p>
        <dl className="ch-recap" style={{ textAlign: "start" }}>
          <div>
            <dt>{t.service}</dt>
            <dd>{t.services[activeService]}</dd>
          </div>
          <div>
            <dt>{t.date}</dt>
            <dd>
              {values.date} · {values.time}
            </dd>
          </div>
          <div>
            <dt>{t.pickup}</dt>
            <dd>{values.pickup}</dd>
          </div>
          <div>
            <dt>{t.destination}</dt>
            <dd>{values.destination}</dd>
          </div>
          <div>
            <dt>{t.passengers}</dt>
            <dd>
              {values.passengers} · {t.bags} {values.bags}
            </dd>
          </div>
        </dl>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {whatsappDigits ? (
            <a
              className="ch-btn ch-btn--solid"
              href={`https://wa.me/${whatsappDigits}?text=${encodeURIComponent(recapMessage)}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              {t.successWhatsapp}
            </a>
          ) : null}
          <button
            type="button"
            className="ch-btn"
            style={{ borderColor: "hsl(var(--neutral-15) / 0.16)", color: "hsl(var(--neutral-15))" }}
            onClick={() => {
              setSent(false);
              setStep(0);
            }}
          >
            {t.newRequest}
          </button>
        </div>
      </div>
    );
  }

  const errorList = Object.entries(errors).filter(([, v]) => v) as [keyof Values, string][];

  return (
    <form className="ch-card" onSubmit={submit} noValidate>
      {/* Progression : mêmes pills que le hero. */}
      <div className="mb-6 flex items-center justify-between gap-4">
        <ol className="ch-form__pills" aria-label={`${t.step1} / ${t.step2}`}>
          {[0, 1].map((i) => (
            <li key={i}>
              <button
                type="button"
                className="ch-pill"
                data-active={i === step ? "true" : "false"}
                data-done={i < step ? "true" : "false"}
                aria-current={i === step ? "step" : undefined}
                aria-label={i === 0 ? t.step1 : t.step2}
                onClick={() => (i < step ? goBack() : undefined)}
              >
                <span className="ch-pill__fill" />
              </button>
            </li>
          ))}
        </ol>
        <span className="text-[13px] text-[hsl(var(--neutral-39))]">
          {step === 0 ? t.step1Title : t.step2Title}
        </span>
      </div>

      {/* Résumé d'erreurs, focalisé à la soumission. */}
      <div
        ref={summaryRef}
        tabIndex={-1}
        role={errorList.length || failure ? "alert" : undefined}
        hidden={!errorList.length && !failure}
        className="ch-summary"
      >
        <h3>{t.errorTitle}</h3>
        <ul>
          {errorList.map(([k, v]) => (
            <li key={k}>{v}</li>
          ))}
          {failure ? <li>{failure}</li> : null}
        </ul>
      </div>

      <div ref={stepRef} tabIndex={-1}>
        {step === 0 ? (
          <fieldset>
            <legend className="sr-only">{t.step1Title}</legend>

            <div className="ch-field" data-ch-service-field="true">
              <span className="ch-label" id="ch-service-label">
                {t.service}
              </span>
              <div className="ch-seg" role="group" aria-labelledby="ch-service-label">
                {CHAUFFEUR_SERVICES.map((s) => (
                  <button
                    key={s}
                    type="button"
                    className="ch-seg__btn"
                    aria-pressed={activeService === s}
                    onClick={() => selectService(s)}
                  >
                    {t.services[s]}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="ch-field" htmlFor="ch-date">
                <span className="ch-label">{t.date}</span>
                <input
                  {...fieldProps("ch-date", errors.date)}
                  className="ch-input"
                  type="date"
                  min={todayISO()}
                  value={values.date}
                  onChange={(e) => set("date", e.target.value)}
                  autoComplete="off"
                />
                {errors.date ? (
                  <span className="ch-error" id="ch-date-error">
                    {errors.date}
                  </span>
                ) : null}
              </label>

              <label className="ch-field" htmlFor="ch-time">
                <span className="ch-label">{t.time}</span>
                <input
                  {...fieldProps("ch-time", errors.time)}
                  className="ch-input"
                  type="time"
                  value={values.time}
                  onChange={(e) => set("time", e.target.value)}
                  autoComplete="off"
                />
                {errors.time ? (
                  <span className="ch-error" id="ch-time-error">
                    {errors.time}
                  </span>
                ) : null}
              </label>
            </div>

            <label className="ch-field" htmlFor="ch-pickup">
              <span className="ch-label">{t.pickup}</span>
              <input
                {...fieldProps("ch-pickup", errors.pickup)}
                className="ch-input"
                type="text"
                value={values.pickup}
                onChange={(e) => set("pickup", e.target.value)}
                placeholder={t.pickupPh}
                autoComplete="off"
                maxLength={120}
              />
              {errors.pickup ? (
                <span className="ch-error" id="ch-pickup-error">
                  {errors.pickup}
                </span>
              ) : null}
            </label>
            <div className="ch-chips">
              {CHAUFFEUR_PICKUPS.map((p) => (
                <button
                  key={p}
                  type="button"
                  className="ch-chipbtn"
                  onClick={() => set("pickup", p)}
                >
                  {p}
                </button>
              ))}
            </div>

            <label className="ch-field" htmlFor="ch-destination">
              <span className="ch-label">{t.destination}</span>
              <input
                {...fieldProps("ch-destination", errors.destination)}
                className="ch-input"
                type="text"
                value={values.destination}
                onChange={(e) => set("destination", e.target.value)}
                placeholder={t.destinationPh}
                autoComplete="off"
                maxLength={240}
              />
              {errors.destination ? (
                <span className="ch-error" id="ch-destination-error">
                  {errors.destination}
                </span>
              ) : null}
            </label>
            {CHAUFFEUR_DESTINATIONS.length > 0 ? (
              <>
                <p className="ch-label" style={{ marginBlockStart: 12 }}>
                  {t.destinationsHint}
                </p>
                <div className="ch-chips">
                  {CHAUFFEUR_DESTINATIONS.map((d) => (
                    <button
                      key={d}
                      type="button"
                      className="ch-chipbtn"
                      onClick={() =>
                        set(
                          "destination",
                          values.destination ? `${values.destination} · ${d}` : d,
                        )
                      }
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </>
            ) : null}

            {needsDuration ? (
              <label className="ch-field" htmlFor="ch-duration">
                <span className="ch-label">{t.duration}</span>
                <select
                  {...fieldProps("ch-duration", errors.duration)}
                  className="ch-select"
                  value={values.duration}
                  onChange={(e) => set("duration", e.target.value)}
                >
                  <option value="">—</option>
                  {t.durations.map((d, i) => (
                    <option key={d} value={String(i)}>
                      {d}
                    </option>
                  ))}
                </select>
                {errors.duration ? (
                  <span className="ch-error" id="ch-duration-error">
                    {errors.duration}
                  </span>
                ) : null}
              </label>
            ) : null}

            {needsDuration && values.duration === "2" ? (
              <label className="ch-field" htmlFor="ch-days">
                <span className="ch-label">{t.days}</span>
                <input
                  {...fieldProps("ch-days", errors.days)}
                  className="ch-input"
                  type="number"
                  min={2}
                  max={30}
                  inputMode="numeric"
                  value={values.days}
                  onChange={(e) => set("days", e.target.value)}
                />
                {errors.days ? (
                  <span className="ch-error" id="ch-days-error">
                    {errors.days}
                  </span>
                ) : null}
              </label>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2">
              {(
                [
                  ["passengers", t.passengers, 1, 8],
                  ["bags", t.bags, 0, 12],
                ] as const
              ).map(([key, label, min, max]) => (
                <div className="ch-field" key={key}>
                  <span className="ch-label">{label}</span>
                  <div className="ch-stepper">
                    <button
                      type="button"
                      aria-label={`${t.decrement} — ${label}`}
                      onClick={() => set(key, Math.max(min, values[key] - 1))}
                      disabled={values[key] <= min}
                    >
                      −
                    </button>
                    <output aria-live="polite">{values[key]}</output>
                    <button
                      type="button"
                      aria-label={`${t.increment} — ${label}`}
                      onClick={() => set(key, Math.min(max, values[key] + 1))}
                      disabled={values[key] >= max}
                    >
                      +
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-8">
              <button type="button" className="ch-btn ch-btn--solid" onClick={goNext}>
                {t.next}
                <ArrowRight className="h-4 w-4 rtl:-scale-x-100" aria-hidden="true" />
              </button>
            </div>
          </fieldset>
        ) : (
          <fieldset>
            <legend className="sr-only">{t.step2Title}</legend>

            <label className="ch-field" htmlFor="ch-name">
              <span className="ch-label">{t.name}</span>
              <input
                {...fieldProps("ch-name", errors.name)}
                className="ch-input"
                type="text"
                value={values.name}
                onChange={(e) => set("name", e.target.value)}
                placeholder={t.namePh}
                autoComplete="name"
                enterKeyHint="next"
                maxLength={80}
                required
              />
              {errors.name ? (
                <span className="ch-error" id="ch-name-error">
                  {errors.name}
                </span>
              ) : null}
            </label>

            <label className="ch-field" htmlFor="ch-phone">
              <span className="ch-label">{t.phone}</span>
              <input
                {...fieldProps("ch-phone", errors.phone)}
                className="ch-input"
                type="tel"
                inputMode="tel"
                dir="ltr"
                value={values.phone}
                onChange={(e) => set("phone", e.target.value)}
                placeholder={t.phonePh}
                autoComplete="tel"
                enterKeyHint="next"
                maxLength={24}
                required
              />
              {errors.phone ? (
                <span className="ch-error" id="ch-phone-error">
                  {errors.phone}
                </span>
              ) : null}
            </label>

            <label className="ch-field" htmlFor="ch-email">
              <span className="ch-label">
                {t.email} <span className="opacity-60">({t.emailOptional})</span>
              </span>
              <input
                {...fieldProps("ch-email", errors.email)}
                className="ch-input"
                type="email"
                inputMode="email"
                dir="ltr"
                value={values.email}
                onChange={(e) => set("email", e.target.value)}
                placeholder={t.emailPh}
                autoComplete="email"
                enterKeyHint="next"
                maxLength={254}
              />
              {errors.email ? (
                <span className="ch-error" id="ch-email-error">
                  {errors.email}
                </span>
              ) : null}
            </label>

            <label className="ch-field" htmlFor="ch-replylang">
              <span className="ch-label">{t.replyLang}</span>
              <select
                id="ch-replylang"
                className="ch-select"
                value={values.replyLang}
                onChange={(e) => set("replyLang", e.target.value as Locale)}
              >
                <option value="fr">Français</option>
                <option value="en">English</option>
                <option value="ar">العربية</option>
              </select>
            </label>

            <label className="ch-field" htmlFor="ch-message">
              <span className="ch-label">
                {t.message} <span className="opacity-60">({t.messageOptional})</span>
              </span>
              <textarea
                {...fieldProps("ch-message", errors.message)}
                className="ch-textarea"
                value={values.message}
                onChange={(e) => set("message", e.target.value)}
                placeholder={t.messagePh}
                maxLength={1000}
              />
            </label>

            <label className="ch-consent" htmlFor="ch-consent">
              <input
                {...fieldProps("ch-consent", errors.consent)}
                id="ch-consent"
                type="checkbox"
                checked={values.consent}
                onChange={(e) => set("consent", e.target.checked)}
                style={{ marginBlockStart: 3 }}
              />
              <span>
                {t.consent}
                {errors.consent ? (
                  <span className="ch-error" id="ch-consent-error">
                    {errors.consent}
                  </span>
                ) : null}
              </span>
            </label>

            {/* Honeypot : invisible, tabulable mais hors champ de lecture. */}
            <input
              type="text"
              name="website"
              value={honeypot}
              onChange={(e) => setHoneypot(e.target.value)}
              tabIndex={-1}
              autoComplete="off"
              className="hidden"
              aria-hidden="true"
            />

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button type="button" className="ch-btn" onClick={goBack} style={{ borderColor: "hsl(var(--neutral-15) / 0.16)", color: "hsl(var(--neutral-15))" }}>
                <ArrowLeft className="h-4 w-4 rtl:-scale-x-100" aria-hidden="true" />
                {t.back}
              </button>
              <button type="submit" className="ch-btn ch-btn--solid" disabled={submitting}>
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    {t.submitting}
                  </>
                ) : (
                  <>
                    {t.submit}
                    <ArrowRight className="h-4 w-4 rtl:-scale-x-100" aria-hidden="true" />
                  </>
                )}
              </button>
            </div>
          </fieldset>
        )}
      </div>
    </form>
  );
}
