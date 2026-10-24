"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type FormEvent } from "react";
import Image from "next/image";
import { CircleCheck, Loader2, TriangleAlert } from "lucide-react";
import { useI18n } from "@/components/site/i18n-provider";
import { WhatsAppGlyph } from "@/components/site/whatsapp-glyph";
import type { Agency, PublicVehicle } from "@/lib/types";
import { cn } from "@/lib/utils";

type ProFieldErrorKey = "company" | "phone";

export function ProSection({
  vehicles = [],
  agency,
}: {
  vehicles?: PublicVehicle[];
  agency?: Agency | null;
}) {
  const { t } = useI18n();
  const f = t.pro.form;
  const uid = useId();

  const fleetCount = vehicles.length > 0 ? String(vehicles.length) : "11";
  const rawPhone = agency?.phone?.trim() || process.env.NEXT_PUBLIC_CONTACT_PHONE || "+212 661 412759";
  const waHref = `https://wa.me/${rawPhone.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(f.whatsappMsg)}`;

  const [company, setCompany] = useState("");
  const [phone, setPhone] = useState("");
  const [duration, setDuration] = useState<string>("short");
  const [need, setNeed] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<ProFieldErrorKey, string>>>({});
  const [loading, setLoading] = useState(false);
  const [sentCompany, setSentCompany] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState("");

  const sectionRef = useRef<HTMLElement | null>(null);
  const routeRef = useRef<HTMLOListElement | null>(null);
  const quoteRef = useRef<HTMLDivElement | null>(null);
  const formRef = useRef<HTMLFormElement | null>(null);
  const statusRef = useRef<HTMLDivElement | null>(null);

  const [headVisible, setHeadVisible] = useState(false);
  const [routeVisible, setRouteVisible] = useState(false);
  const [quoteVisible, setQuoteVisible] = useState(false);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") {
      setHeadVisible(true);
      setRouteVisible(true);
      setQuoteVisible(true);
      return;
    }

    const targets: Array<{ el: Element | null; show: () => void }> = [
      { el: sectionRef.current, show: () => setHeadVisible(true) },
      { el: routeRef.current, show: () => setRouteVisible(true) },
      { el: quoteRef.current, show: () => setQuoteVisible(true) },
    ];

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const match = targets.find((item) => item.el === entry.target);
          if (match) {
            match.show();
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.12 },
    );

    for (const item of targets) {
      if (item.el) observer.observe(item.el);
    }
    return () => observer.disconnect();
  }, []);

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
          duration: duration || "short",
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

  return (
    <section
      ref={sectionRef}
      id="pro"
      aria-labelledby="pro-title"
      data-surface="dark"
      className={cn(
        "band-pro pro-section pro-bespoke relative isolate overflow-hidden",
        headVisible && "is-head-inview",
      )}
    >
      {/* Visuel d'atmosphère fondu dans le noir pur, sans filet doré */}
      <div className="pro-bespoke__media" aria-hidden="true">
        <Image
          src="/images/espace-pro-interieur.jpg"
          alt={t.pro.photoAlt}
          width={1600}
          height={1068}
          quality={82}
          sizes="100vw"
          loading="lazy"
          className="pro-bespoke__photo"
        />
      </div>

      <div className="pro-bespoke__shell">
        {/* En-tête éditorial */}
        <header className="pro-bespoke__intro">
          <p className="pro-bespoke__eyebrow">
            <span className="pro-bespoke__eyebrow-line" aria-hidden="true" />
            <span>{t.pro.eyebrow}</span>
            <span className="pro-bespoke__eyebrow-line" aria-hidden="true" />
          </p>
          <h2 id="pro-title" className="pro-bespoke__title">
            {t.pro.titlePre} <span className="pro-bespoke__title-em">{t.pro.titleAccent}</span> {t.pro.titlePost}
          </h2>
          <p className="pro-bespoke__lede">{t.pro.lede}</p>
        </header>

        <div className="pro-bespoke__grid">
          {/* Colonne parcours : chiffre héros unique + ligne de route verticale rouge */}
          <div className="pro-bespoke__narrative">
            <div className="pro-hero-stat">
              <span className="pro-hero-stat__tick" aria-hidden="true" />
              <p className="pro-hero-stat__value">{t.pro.heroFigure.value}</p>
              <p className="pro-hero-stat__sub">{t.pro.heroFigure.sub}</p>
              <p className="pro-hero-stat__meta">
                <span>{t.pro.heroFigure.metaResponse}</span>
                <span className="pro-hero-stat__dot" aria-hidden="true" />
                <span>{t.pro.heroFigure.metaFleet.replace("{count}", fleetCount)}</span>
              </p>
            </div>

            <ol
              ref={routeRef}
              className={cn("pro-roadmap", routeVisible && "is-route-inview")}
            >
              <span className="pro-roadmap__track" aria-hidden="true">
                <span className="pro-roadmap__line" />
              </span>

              {t.pro.roadmap.map((step, index) => (
                <li
                  key={step.title}
                  className="pro-roadmap__step"
                  style={{ "--step-i": index } as CSSProperties}
                >
                  <span
                    className={cn("pro-roadmap__node", index === 0 && "is-origin")}
                    aria-hidden="true"
                  />
                  <div className="pro-roadmap__body">
                    <div className="pro-roadmap__head">
                      <span className="pro-roadmap__num tnum" aria-hidden="true">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <h3 className="pro-roadmap__title">{step.title}</h3>
                      {step.badge && (
                        <span className="pro-roadmap__badge">{step.badge}</span>
                      )}
                    </div>
                    <p className="pro-roadmap__desc">{step.desc}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          {/* Devis direct sur fond noir : aucune carte imbriquée */}
          <div
            ref={quoteRef}
            id="pro-quote-form"
            className={cn("pro-direct-quote", quoteVisible && "is-quote-inview")}
          >
            <div className="pro-direct-quote__head">
              <span className="pro-direct-quote__rule" aria-hidden="true" />
              <h3 className="pro-direct-quote__title">{t.pro.formTitle}</h3>
            </div>

            {sentCompany ? (
              <div
                ref={statusRef}
                role="status"
                tabIndex={-1}
                className="pro-direct-quote__sent"
              >
                <CircleCheck className="pro-direct-quote__sent-icon" size={22} strokeWidth={1.8} aria-hidden="true" />
                <div>
                  <p className="pro-direct-quote__sent-title">{f.sent}</p>
                  <p className="pro-direct-quote__sent-desc">
                    {f.sentDesc.replace("{company}", sentCompany)}
                  </p>
                </div>
              </div>
            ) : (
              <form
                ref={formRef}
                onSubmit={handleSubmit}
                noValidate
                className="pro-direct-form"
              >
                <div className="pro-direct-form__field">
                  <label htmlFor={companyId} className="pro-direct-form__label">
                    {t.pro.quickForm.companyLabel}
                    <span className="pro-direct-form__req" aria-hidden="true"> *</span>
                  </label>
                  <input
                    id={companyId}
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
                    aria-required="true"
                    aria-invalid={Boolean(fieldErrors.company)}
                    aria-describedby={fieldErrors.company ? `${companyId}-err` : undefined}
                    className="pro-direct-form__input"
                  />
                  {fieldErrors.company && (
                    <p id={`${companyId}-err`} className="pro-direct-form__error">
                      {fieldErrors.company}
                    </p>
                  )}
                </div>

                <div className="pro-direct-form__field">
                  <label htmlFor={phoneId} className="pro-direct-form__label">
                    {t.pro.quickForm.phoneLabel}
                    <span className="pro-direct-form__req" aria-hidden="true"> *</span>
                  </label>
                  <input
                    id={phoneId}
                    data-pro-field="phone"
                    type="tel"
                    inputMode="tel"
                    dir="ltr"
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value);
                      if (fieldErrors.phone) setFieldErrors((prev) => ({ ...prev, phone: undefined }));
                    }}
                    maxLength={40}
                    placeholder={f.phonePh}
                    autoComplete="tel"
                    aria-required="true"
                    aria-invalid={Boolean(fieldErrors.phone)}
                    aria-describedby={fieldErrors.phone ? `${phoneId}-err` : undefined}
                    className="pro-direct-form__input tnum"
                  />
                  {fieldErrors.phone && (
                    <p id={`${phoneId}-err`} className="pro-direct-form__error">
                      {fieldErrors.phone}
                    </p>
                  )}
                </div>

                <div className="pro-direct-form__field">
                  <div className="pro-direct-form__label-row">
                    <label htmlFor={needId} className="pro-direct-form__label">
                      {t.pro.quickForm.needLabel}
                    </label>
                    <div className="pro-direct-form__durations" role="radiogroup" aria-label={f.duration}>
                      {f.durations.map((opt) => {
                        const active = duration === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            onClick={() => setDuration(opt.value)}
                            className={cn("pro-duration-pill", active && "is-active")}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <textarea
                    id={needId}
                    rows={2}
                    value={need}
                    onChange={(e) => setNeed(e.target.value)}
                    maxLength={2000}
                    placeholder={t.pro.quickForm.needPh}
                    className="pro-direct-form__textarea"
                  />
                </div>

                {submitError && (
                  <p role="alert" className="pro-direct-form__alert">
                    <TriangleAlert size={16} strokeWidth={2} aria-hidden="true" />
                    <span>{submitError}</span>
                  </p>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="pro-btn-primary pro-direct-form__submit"
                >
                  {loading && <Loader2 className="h-4 w-4 shrink-0 animate-spin" strokeWidth={2.2} aria-hidden="true" />}
                  <span>{loading ? f.sending : t.pro.cta}</span>
                </button>

                <p className="pro-direct-form__advisor">{t.pro.formDesc}</p>
              </form>
            )}

            <a
              href={waHref}
              target="_blank"
              rel="noreferrer"
              className="pro-wa-discrete"
            >
              <WhatsAppGlyph className="pro-wa-discrete__icon" />
              <span>{f.orWhatsapp}</span>
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
