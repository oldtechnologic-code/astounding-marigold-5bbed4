"use client";

import { useId, useRef, useState } from "react";
import { CircleCheck, Loader2, TriangleAlert, ChevronDown } from "lucide-react";
import { Input, Textarea, FieldLabel } from "@/components/ui/input";
import { useI18n } from "@/components/site/i18n-provider";
import { cn } from "@/lib/utils";

/**
 * FORMULAIRE DE DEVIS PRO — version « express » (puces + bloc repliable).
 *
 * CONTRAT SERVEUR INCHANGÉ : même endpoint (/api/public/quote-pro), mêmes
 * noms de champs (company, contactName, phone, email, fleetSize, duration,
 * message) et mêmes états (chargement / succès / erreur). Aucun tracking
 * n'existait ici : rien n'a été ajouté ni retiré.
 *
 * CORRESPONDANCE DES PUCES (explicite, commentée) :
 *  · « Véhicules souhaités » → `fleetSize` attend un ENTIER (1–500) :
 *    on envoie la BORNE BASSE de la puce choisie (1 / 2 / 4 / 10).
 *  · « Durée estimée » → `duration` attend l'enum `short` | `1-3` | `3-12`
 *    (contrat serveur inchangé) : les trois puces portent directement ces
 *    valeurs, aucune traduction côté code.
 */

/** Puces véhicules → entier attendu par l'API (borne basse, voir ci-dessus). */
const FLEET_SIZE_BY_CHIP: Record<string, number> = {
  "1": 1,
  "2-3": 2,
  "4-10": 4,
  "10+": 10,
};

function renderProLabel(label: string) {
  const starIdx = label.lastIndexOf("*");
  if (starIdx === -1) return label;
  return (
    <>
      {label.slice(0, starIdx)}
      <span className="pro-field-asterisk">*</span>
      {label.slice(starIdx + 1)}
    </>
  );
}

type Field = "company" | "contactName" | "phone" | "duration";

export function ProQuoteForm({ onSent }: { onSent?: (company: string) => void } = {}) {
  const { t } = useI18n();
  const f = t.pro.form;

  const [company, setCompany] = useState("");
  const [contactName, setContactName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [fleetChip, setFleetChip] = useState("");
  const [duration, setDuration] = useState("");
  const [message, setMessage] = useState("");
  const [optionalOpen, setOptionalOpen] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<Field, string>>>({});
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const optionalId = useId();
  const formRef = useRef<HTMLFormElement>(null);

  const validate = (): Partial<Record<Field, string>> => {
    const next: Partial<Record<Field, string>> = {};
    if (company.trim().length < 2) next.company = f.errorRequired;
    if (contactName.trim().length < 2) next.contactName = f.errorRequired;
    if (phone.replace(/[^0-9]/g, "").length < 6) next.phone = f.errorPhone;
    if (!duration) next.duration = f.errorRequired;
    return next;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const invalid = validate();
    setFieldErrors(invalid);
    const firstInvalid = (["company", "contactName", "phone", "duration"] as Field[]).find((k) => invalid[k]);
    if (firstInvalid) {
      // Focus (et défilement) sur le premier champ invalide, sous les barres fixes.
      const el = formRef.current?.querySelector<HTMLElement>(`[data-field="${firstInvalid}"]`);
      el?.focus({ preventScroll: true });
      el?.scrollIntoView({ block: "center", behavior: "smooth" });
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/public/quote-pro", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          company,
          contactName,
          phone,
          email,
          fleetSize: fleetChip ? String(FLEET_SIZE_BY_CHIP[fleetChip] ?? "") : "",
          duration,
          message,
        }),
      });
      if (res.ok) {
        setSent(true);
        // Le parent (carte repliable) affiche la confirmation et se replie.
        onSent?.(company);
      } else {
        setError(f.error);
      }
    } catch {
      setError(f.error);
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <div
        role="status"
        className="flex flex-col items-center border border-[hsl(var(--neutral-15))] bg-[hsl(var(--neutral-9))] px-6 py-12 text-center"
      >
        <CircleCheck className="h-10 w-10 text-gold" strokeWidth={1.8} />
        <h3 className="mt-4 font-heading text-lg font-medium tracking-heading text-white">
          {f.sent}
        </h3>
        <p className="mt-2 max-w-sm text-[13px] leading-6 text-muted-on-dark">
          {f.sentDesc.replace("{company}", company)}
        </p>
      </div>
    );
  }

  const errorFor = (field: Field) => fieldErrors[field];

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate className="pro-form">
      <div className="pro-form__field">
        <FieldLabel htmlFor="pro-company" className="pro-field-label">
          {renderProLabel(f.company)}
        </FieldLabel>
        <Input
          id="pro-company"
          data-field="company"
          value={company}
          onChange={(e) => setCompany(e.target.value)}
          maxLength={160}
          placeholder={f.companyPh}
          autoComplete="organization"
          aria-required="true"
          aria-invalid={Boolean(errorFor("company"))}
          aria-describedby={errorFor("company") ? "pro-company-error" : undefined}
          className="pro-field"
        />
        {errorFor("company") && (
          <p id="pro-company-error" className="pro-form__error">{errorFor("company")}</p>
        )}
      </div>

      <div className="pro-form__field">
        <FieldLabel htmlFor="pro-contact" className="pro-field-label">
          {renderProLabel(f.contactName)}
        </FieldLabel>
        <Input
          id="pro-contact"
          data-field="contactName"
          value={contactName}
          onChange={(e) => setContactName(e.target.value)}
          maxLength={160}
          placeholder={f.contactNamePh}
          autoComplete="name"
          aria-required="true"
          aria-invalid={Boolean(errorFor("contactName"))}
          aria-describedby={errorFor("contactName") ? "pro-contact-error" : undefined}
          className="pro-field"
        />
        {errorFor("contactName") && (
          <p id="pro-contact-error" className="pro-form__error">{errorFor("contactName")}</p>
        )}
      </div>

      <div className="pro-form__field">
        <FieldLabel htmlFor="pro-phone" className="pro-field-label">
          {renderProLabel(f.phone)}
        </FieldLabel>
        <Input
          id="pro-phone"
          data-field="phone"
          type="tel"
          inputMode="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          maxLength={40}
          placeholder={f.phonePh}
          autoComplete="tel"
          dir="ltr"
          aria-required="true"
          aria-invalid={Boolean(errorFor("phone"))}
          aria-describedby={errorFor("phone") ? "pro-phone-error" : undefined}
          className={cn("pro-field", "tnum")}
        />
        {errorFor("phone") && (
          <p id="pro-phone-error" className="pro-form__error">{errorFor("phone")}</p>
        )}
      </div>

      {/* PUCES — vrais radios dans un fieldset/legend, aucune présélection. */}
      <fieldset className="pro-form__group">
        <legend className="pro-field-label">{f.fleetSize}</legend>
        <div className="pro-chips">
          {f.fleetSizes.map((option) => (
            <label key={option.value} className="pro-chip">
              <input
                type="radio"
                name="pro-fleet"
                value={option.value}
                checked={fleetChip === option.value}
                onChange={() => setFleetChip(option.value)}
                className="pro-chip__input"
              />
              <span className="pro-chip__text">{option.label}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="pro-form__group">
        <legend className="pro-field-label">{renderProLabel(f.duration)}</legend>
        <div className="pro-chips">
          {f.durations.map((option) => (
            <label key={option.value} className="pro-chip">
              <input
                type="radio"
                name="pro-duration"
                data-field={option.value === f.durations[0]?.value ? "duration" : undefined}
                value={option.value}
                checked={duration === option.value}
                onChange={() => setDuration(option.value)}
                aria-invalid={Boolean(errorFor("duration"))}
                aria-describedby={errorFor("duration") ? "pro-duration-error" : undefined}
                className="pro-chip__input"
              />
              <span className="pro-chip__text">{option.label}</span>
            </label>
          ))}
        </div>
        {errorFor("duration") && (
          <p id="pro-duration-error" className="pro-form__error">{errorFor("duration")}</p>
        )}
      </fieldset>

      {/* Bloc repliable : e-mail + message facultatifs, TOUJOURS dans le DOM. */}
      <button
        type="button"
        className="pro-form__toggle"
        aria-expanded={optionalOpen}
        aria-controls={optionalId}
        onClick={() => setOptionalOpen((open) => !open)}
      >
        <ChevronDown
          className={cn("pro-form__toggle-icon", optionalOpen && "is-open")}
          size={16}
          strokeWidth={1.8}
          aria-hidden="true"
        />
        {f.optionalToggle}
      </button>

      <div id={optionalId} className="pro-form__optional" hidden={!optionalOpen}>
        <div className="pro-form__field">
          <FieldLabel htmlFor="pro-email" className="pro-field-label">
            {f.email}
          </FieldLabel>
          <Input
            id="pro-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            maxLength={160}
            placeholder={f.emailPh}
            autoComplete="email"
            dir="ltr"
            className="pro-field"
          />
        </div>
        <div className="pro-form__field">
          <FieldLabel htmlFor="pro-message" className="pro-field-label">
            {f.message}
          </FieldLabel>
          <Textarea
            id="pro-message"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            maxLength={2000}
            placeholder={f.messagePh}
            rows={3}
            className="pro-field"
          />
        </div>
      </div>

      {error && (
        <p role="alert" className="pro-form__error pro-form__error--global">
          <TriangleAlert className="h-4 w-4 shrink-0" strokeWidth={2} aria-hidden="true" /> {error}
        </p>
      )}

      <button type="submit" disabled={loading} className="pro-btn-primary pro-btn-primary--submit">
        {loading ? (
          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-current" strokeWidth={2.2} />
        ) : null}
        {loading ? f.sending : f.submit}
      </button>
      <p className="pro-form__note">{f.requiredNote}</p>
    </form>
  );
}
