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

  // Champs exclusifs de la section Pro : fond #1A1A1A, bordure 1px #3A3A3A,
  // rayon 10px, hauteur 52px, texte blanc, placeholder #8A8A8A, focus or.
  const nightField = "pro-field";
  const nightLabel = "pro-field-label";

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
        className="flex flex-col items-center border border-[#2A2A2A] bg-[#1A1A1A] px-6 py-12 text-center"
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

  return (
    <form onSubmit={handleSubmit} className="space-y-4 lg:space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:gap-x-5 lg:gap-y-4">
        <div className="sm:col-span-2">
          <FieldLabel htmlFor="pro-company" className={nightLabel}>
            {renderProLabel(f.company)}
          </FieldLabel>
          <div className="relative">
            <Building2
              className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A8A8A]"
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
            {renderProLabel(f.contactName)}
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
            {renderProLabel(f.phone)}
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
            {renderProLabel(f.email)}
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
            {renderProLabel(f.fleetSize)}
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
            {renderProLabel(f.duration)}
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
            <option value="" disabled className="bg-[#1A1A1A] text-[#8A8A8A]">
              {f.durationPh}
            </option>
            {f.durations.map((d) => (
              <option key={d.value} value={d.value} className="bg-[#1A1A1A] text-white">
                {d.label}
              </option>
            ))}
          </Select>
        </div>
      </div>

      <div>
        <FieldLabel htmlFor="pro-message" className={nightLabel}>
          {renderProLabel(f.message)}
        </FieldLabel>
        <Textarea
          id="pro-message"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          maxLength={2000}
          placeholder={f.messagePh}
          rows={3}
          className={cn(nightField, "min-h-[96px]")}
        />
      </div>

      {error && (
        <p
          role="alert"
          className="flex items-center gap-2 rounded-[10px] border border-[var(--color-gold)] bg-[#1A1A1A] px-4 py-3 text-[13px] font-medium text-white"
        >
          <TriangleAlert className="h-4 w-4 shrink-0 text-[var(--color-gold)]" strokeWidth={2} /> {error}
        </p>
      )}

      {/* Bouton d'envoi : fond blanc, texte --color-ink, même style que le bouton principal. */}
      <button
        type="submit"
        disabled={loading}
        className="pro-btn-primary"
      >
        {loading ? (
          <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[var(--color-ink)]" strokeWidth={2.2} />
        ) : (
          <Send className="h-4 w-4 shrink-0 text-[var(--color-ink)]" strokeWidth={2.2} aria-hidden="true" />
        )}
        {loading ? f.sending : f.submit}
      </button>
    </form>
  );
}
