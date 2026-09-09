"use client";

import { MapPin, Phone, Mail, Clock } from "lucide-react";
import { useI18n } from "@/components/site/i18n-provider";
import { ContactForm } from "@/components/site/contact-form";
import { WhatsAppQr } from "@/components/site/whatsapp-qr";

export function ContactPageClient() {
  const { t } = useI18n();
  return (
    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
        <div className="rounded-3xl border border-border bg-card p-8">
          <h2 className="font-display text-xl font-bold text-white">{t.contact.sectionTitle}</h2>
          <p className="mb-6 mt-2 text-sm text-muted-foreground">{t.contact.message}</p>
          <ContactForm />
        </div>

        <div className="space-y-6">
          <div className="rounded-3xl border border-border bg-gradient-navy p-8 text-white">
            <h2 className="font-display text-xl font-bold">{t.contact.coordinates}</h2>
            <div className="mt-6 space-y-5 text-sm">
              <p className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-gold" />
                <span>12 Bd Mohammed V, Casablanca, Maroc</span>
              </p>
              <p className="flex items-center gap-3">
                <Phone className="h-5 w-5 shrink-0 text-gold" />
                <a href="tel:+212661412759" className="hover:text-white" dir="ltr">+212 661 412759</a>
              </p>
              <p className="flex items-center gap-3">
                <Mail className="h-5 w-5 shrink-0 text-gold" />
                <a href="mailto:contact@ahmed-red-cars.ma" className="hover:text-white">contact@ahmed-red-cars.ma</a>
              </p>
              <p className="flex items-center gap-3">
                <Clock className="h-5 w-5 shrink-0 text-gold" />
                <span>8h – 20h</span>
              </p>
            </div>
          </div>

          <div className="rounded-3xl border border-border bg-card p-8">
            <h3 className="font-display text-lg font-bold text-white">{t.contact.deliveryTitle}</h3>
            <div className="mt-4 flex flex-wrap gap-2">
              {t.contact.zones.map((l) => (
                <span key={l} className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">{l}</span>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border border-border bg-gradient-navy p-8 text-white">
            <h3 className="font-display text-lg font-bold">{t.contact.whatsappQr}</h3>
            <div className="mt-4 flex items-center gap-5">
              <WhatsAppQr />
              <div className="text-sm text-white/70">
                <a
                  href={`https://wa.me/212661412759`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1 inline-flex items-center gap-2 rounded-full bg-[#25D366] px-4 py-2 text-sm font-semibold text-black transition-transform hover:scale-105"
                >
                  +212 661 412759
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
