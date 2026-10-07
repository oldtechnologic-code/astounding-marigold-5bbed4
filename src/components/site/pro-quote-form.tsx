"use client";

import { useState } from "react";
import { Send, CircleCheck, Loader2, TriangleAlert, Building2 } from "lucide-react";
import { Input, Textarea, Select, FieldLabel } from "@/components/ui/input";
import { useI18n } from "@/components/site/i18n-provider";
import { cn } from "@/lib/utils";

/**
 * FORMULAIRE DE DEVIS PRO — le vrai remplacement du lien WhatsApp.
 *
 * Mini-formulaire INLINE de la section « Solutions Mobilité Pro » :
 * entreprise, contact, rappel, taille de flotte, durée, message.
 * L'envoi passe par /api/public/quote-pro qui transmet les informations
 * par EMAIL à l'adresse de contact de l'agence — sans stockage en base
 * (le stockage Supabase pourra être ajouté plus tard si besoin).
 *
 * REGISTRE : la section est une lame d'encre anthracite — les champs du
 * design system (surfaces blanches) y sont inversés via `nightField`,
 * même rayon, même focus (halo 3 px), même grammage : seule la matière
 * change, exactement comme `.icon-medal--night`.
 */
export function ProQuoteForm() {
  const { t } = useI18n();
  const f = t.pro.form;

  const [company, setCompany] = useState("");
  const [contactName, setContactName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [fleetSize, setFleetSize] = useState("");
  const [duration, setDuration] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  // Champs du design system, inversés pour la lame d'encre.
  const nightField = cn(
    "border-hairline-strong bg-white/[0.04] text-ivory",
    "placeholder:text-on-night-faint",
    "shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]",
    "focus:border-red-lift/60 focus:ring-red-lift/15",
  );
  const nightLabel = "text-on-night-soft";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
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
          fleetSize,
          duration,
          message,
        }),
      });
      if (res.ok) {
        setSent(true);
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
        className="flex flex-col items-center rounded-2xl border border-hairline-gold bg-white/[0.03] px-6 py-12 text-center"
      >
        <CircleCheck className="h-10 w-10 text-gold-lift" strokeWidth={1.8} />
        <h3 className="mt-4 font-display text-lg font-bold tracking-[-0.02em] text-ivory">
          {f.sent}
        </h3>
        <p className="mt-2 max-w-sm text-[13px] leading-6 text-on-night-soft">
          {f.sentDesc.replace("{company}", company)}
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3.5 lg:space-y-5">
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:gap-x-5 lg:gap-y-4">
        <div className="sm:col-span-2">
          <FieldLabel htmlFor="pro-company" className={nightLabel}>
            {f.company}
          </FieldLabel>
          <div className="relative">
            <Building2
              className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-on-night-faint"
              strokeWidth={1.8}
              aria-hidden="true"
            />
            <Input
              id="pro-company"
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              required
              minLength={2}
              maxLength={160}
              placeholder={f.companyPh}
              autoComplete="organization"
              className={cn(nightField, "ps-10 lg:ps-11")}
            />
          </div>
        </div>

        <div className="sm:col-span-2">
          <FieldLabel htmlFor="pro-contact" className={nightLabel}>
            {f.contactName}
          </FieldLabel>
          <Input
            id="pro-contact"
            value={contactName}
            onChange={(e) => setContactName(e.target.value)}
            required
            minLength={2}
            maxLength={160}
            placeholder={f.contactNamePh}
            autoComplete="name"
            className={nightField}
          />
        </div>

        <div>
          <FieldLabel htmlFor="pro-phone" className={nightLabel}>
            {f.phone}
          </FieldLabel>
          <Input
            id="pro-phone"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            required
            minLength={6}
            maxLength={40}
            placeholder={f.phonePh}
            autoComplete="tel"
            dir="ltr"
            className={nightField}
          />
        </div>

        <div>
          <FieldLabel htmlFor="pro-email" className={nightLabel}>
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
            className={nightField}
          />
        </div>

        <div>
          <FieldLabel htmlFor="pro-fleet" className={nightLabel}>
            {f.fleetSize}
          </FieldLabel>
          <Input
            id="pro-fleet"
            type="number"
            min={1}
            max={500}
            value={fleetSize}
            onChange={(e) => setFleetSize(e.target.value)}
            placeholder={f.fleetSizePh}
            inputMode="numeric"
            dir="ltr"
            className={cn(nightField, "tnum")}
          />
        </div>

        <div>
          <FieldLabel htmlFor="pro-duration" className={nightLabel}>
            {f.duration}
          </FieldLabel>
          <Select
            id="pro-duration"
            className="min-w-0"
            selectClassName={cn(nightField, "truncate lg:pe-11")}
            value={duration}
            onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setDuration(e.target.value)}
            required
            aria-label={f.duration}
          >
            <option value="" disabled className="bg-white text-foreground">
              {f.durationPh}
            </option>
            {f.durations.map((d) => (
              <option key={d.value} value={d.value} className="bg-white text-foreground">
                {d.label}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div>
        <FieldLabel htmlFor="pro-message" className={nightLabel}>
          {f.message}
        </FieldLabel>
        <Textarea
          id="pro-message"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          maxLength={2000}
          placeholder={f.messagePh}
          rows={3}
          className={cn(nightField, "min-h-[84px]")}
        />
      </div>

      {error && (
        <p
          role="alert"
          className="flex items-center gap-2 rounded-lg border border-red-lift/35 bg-red-lift/10 px-4 py-3 text-[13px] font-medium text-red-lift"
        >
          <TriangleAlert className="h-4 w-4 shrink-0" strokeWidth={2} /> {error}
        </p>
      )}

      {/* CTA différencié : anthracite + liseré et icône bordeaux levé —
          jamais le satin rouge des CTA grand public (`btn-satin`). */}
      <button
        type="submit"
        disabled={loading}
        className="btn-pro inline-flex min-h-[44px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-full px-5 py-2.5 text-[13.5px] font-semibold tracking-[-0.01em] text-ivory transition-all duration-300 ease-out hover:-translate-y-px focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-red-lift/45 focus-visible:ring-offset-2 focus-visible:ring-offset-ink active:scale-[0.985] disabled:pointer-events-none disabled:opacity-45 sm:w-auto lg:min-h-12 lg:px-6 lg:text-[15px]"
      >
        {loading ? (
          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-red-lift" strokeWidth={2.2} />
        ) : (
          <Send className="h-4 w-4 shrink-0 text-red-lift" strokeWidth={2.2} aria-hidden="true" />
        )}
        {loading ? f.sending : f.submit}
      </button>
    </form>
  );
}
