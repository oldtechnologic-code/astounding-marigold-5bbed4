"use client";

import { useState } from "react";
import { Send, CircleCheck, Loader2, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Textarea, FieldLabel } from "@/components/ui/input";
import { useI18n } from "@/components/site/i18n-provider";

/**
 * Formulaire de contact — surface « dossier », envoi via /api/public/contact
 * (logique inchangée).
 */
export function ContactForm() {
  const { t } = useI18n();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/public/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, subject, message, website }),
      });
      if (res.ok) {
        setSent(true);
      } else {
        setError(t.errors.send);
      }
    } catch {
      setError(t.errors.network);
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <div className="flex flex-col items-center rounded-xl border border-ok-border bg-ok-bg px-6 py-12 text-center" role="status">
        <CircleCheck className="h-10 w-10 text-ok" strokeWidth={1.8} />
        <h3 className="mt-4 font-heading text-lg font-medium tracking-heading text-foreground">{t.contact.form.sent}</h3>
        <p className="mt-2 max-w-sm text-[13px] leading-6 text-foreground-soft">
          {t.contact.form.sentDesc.replace("{name}", name)}
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 lg:space-y-5">
      <input
        type="text"
        name="website"
        value={website}
        onChange={(e) => setWebsite(e.target.value)}
        tabIndex={-1}
        autoComplete="off"
        className="hidden"
        aria-hidden="true"
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:gap-x-5 lg:gap-y-4">
        <div>
          <FieldLabel htmlFor="contact-name">{t.contact.form.name}</FieldLabel>
          <Input id="contact-name" value={name} onChange={(e) => setName(e.target.value)} required maxLength={80} placeholder={t.contact.form.namePh} autoComplete="name" />
        </div>
        <div>
          <FieldLabel htmlFor="contact-email">{t.contact.form.email}</FieldLabel>
          <Input id="contact-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required maxLength={254} placeholder={t.contact.form.emailPh} autoComplete="email" dir="ltr" />
        </div>
        <div>
          <FieldLabel htmlFor="contact-phone">{t.contact.form.phone}</FieldLabel>
          <Input id="contact-phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={20} placeholder={t.contact.form.phonePh} autoComplete="tel" dir="ltr" />
        </div>
        <div>
          <FieldLabel htmlFor="contact-subject">{t.contact.form.subject}</FieldLabel>
          <Input id="contact-subject" value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={160} placeholder={t.contact.form.subjectPh} />
        </div>
      </div>
      <div>
        <FieldLabel htmlFor="contact-message">{t.contact.form.message}</FieldLabel>
        <Textarea id="contact-message" value={message} onChange={(e) => setMessage(e.target.value)} required maxLength={2000} placeholder={t.contact.form.messagePh} />
      </div>

      {error && (
        <p role="alert" className="flex items-center gap-2 rounded-lg border border-danger-border bg-danger-bg px-4 py-3 text-[13px] font-medium text-danger">
          <TriangleAlert className="h-4 w-4 shrink-0" /> {error}
        </p>
      )}

      <Button type="submit" variant="primary" disabled={loading} className="w-full sm:w-auto">
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" strokeWidth={2.2} />}
        {loading ? t.contact.form.sending : t.contact.form.send}
      </Button>
    </form>
  );
}
