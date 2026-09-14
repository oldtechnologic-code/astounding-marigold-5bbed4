"use client";

import { MapPin, Phone, Mail, Clock, ExternalLink, MessageCircle } from "lucide-react";
import { useI18n } from "@/components/site/i18n-provider";
import { ContactForm } from "@/components/site/contact-form";
import { WhatsAppQr } from "@/components/site/whatsapp-qr";
import { GoogleMapEmbed } from "@/components/site/google-map-embed";
import type { Agency } from "@/lib/types";

const DEFAULT_ADDRESS = "12 Bd Mohammed V";
const DEFAULT_CITY = "Casablanca";

function getAddress(agency?: Agency | null): string {
  const addr = agency?.address?.trim() || DEFAULT_ADDRESS;
  const city = agency?.city?.trim() || DEFAULT_CITY;
  return `${addr}, ${city}, Maroc`;
}

/**
 * Page contact — formulaire à gauche, coordonnées réelles (AgencySettings)
 * à droite sous forme de tableau à filets + carte + WhatsApp.
 */
export function ContactPageClient({ agency }: { agency?: Agency | null }) {
  const { t } = useI18n();
  const address = getAddress(agency);
  const mapsQuery = address;
  const phone = agency?.phone || "+212 661 412759";
  const email = agency?.email || "contact@ahmed-red-cars.ma";
  const waNumber = phone.replace(/[^0-9]/g, "");

  return (
    <div className="bg-warm-white">
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 py-12 sm:px-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-14 lg:px-8 lg:py-16">
        {/* Formulaire */}
        <div>
          <h2 className="font-display text-lg font-bold tracking-[-0.02em] text-foreground">{t.contact.sectionTitle}</h2>
          <div className="mt-3 h-0.5 w-10 rule-red" aria-hidden="true" />
          <p className="mb-6 mt-3 text-[13.5px] leading-6 text-foreground-soft">{t.contact.message}</p>
          <div className="panel p-6 sm:p-7">
            <ContactForm />
          </div>
        </div>

        {/* Colonne coordonnées */}
        <div className="min-w-0">
          <h2 className="font-display text-lg font-bold tracking-[-0.02em] text-foreground">{t.contact.coordinates}</h2>
          <div className="mt-3 h-0.5 w-10 rule-red" aria-hidden="true" />

          <ul className="mt-5 divide-y divide-border border-y border-border text-sm">
            <li className="flex items-start justify-between gap-4 py-4">
              <span className="inline-flex items-center gap-2.5 text-[12px] font-semibold uppercase tracking-[0.1em] text-foreground-faint">
                <MapPin className="h-4 w-4" strokeWidth={1.9} /> {t.contact.address}
              </span>
              <span className="text-right font-medium text-foreground">{address}</span>
            </li>
            <li className="flex items-center justify-between gap-4 py-4">
              <span className="inline-flex items-center gap-2.5 text-[12px] font-semibold uppercase tracking-[0.1em] text-foreground-faint">
                <Phone className="h-4 w-4" strokeWidth={1.9} /> {t.contact.phone}
              </span>
              <a href={`tel:${phone}`} dir="ltr" className="font-medium tabular-nums text-foreground transition-colors hover:text-red-deep">
                {phone}
              </a>
            </li>
            <li className="flex items-center justify-between gap-4 py-4">
              <span className="inline-flex items-center gap-2.5 text-[12px] font-semibold uppercase tracking-[0.1em] text-foreground-faint">
                <Mail className="h-4 w-4" strokeWidth={1.9} /> {t.contact.email}
              </span>
              <a href={`mailto:${email}`} className="break-all text-right font-medium text-foreground transition-colors hover:text-red-deep">
                {email}
              </a>
            </li>
            <li className="flex items-center justify-between gap-4 py-4">
              <span className="inline-flex items-center gap-2.5 text-[12px] font-semibold uppercase tracking-[0.1em] text-foreground-faint">
                <Clock className="h-4 w-4" strokeWidth={1.9} /> {t.contact.hours}
              </span>
              <span className="font-medium tabular-nums text-foreground">8h – 20h</span>
            </li>
          </ul>

          {/* Livraison */}
          <div className="mt-6">
            <h3 className="font-display text-[14px] font-bold tracking-[-0.01em] text-foreground">{t.contact.deliveryTitle}</h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {t.contact.zones.map((l) => (
                <span key={l} className="rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-medium text-foreground-soft">
                  {l}
                </span>
              ))}
            </div>
            <p className="mt-3 max-w-md text-[13px] leading-6 text-foreground-soft">{t.contact.deliveryDesc}</p>
          </div>

          {/* Carte */}
          <div className="mt-6">
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-display text-[14px] font-bold tracking-[-0.01em] text-foreground">{t.contact.mapTitle}</h3>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapsQuery)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-foreground-soft transition-colors hover:text-red-deep"
              >
                {t.contact.openInMaps}
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
            <div className="mt-3">
              <GoogleMapEmbed query={mapsQuery} height={240} />
            </div>
          </div>

          {/* WhatsApp */}
          <div className="panel mt-6 flex items-center gap-5 p-5">
            <WhatsAppQr size={92} />
            <div className="min-w-0 flex-1">
              <h3 className="inline-flex items-center gap-2 font-display text-[13.5px] font-bold text-foreground">
                <MessageCircle className="h-4 w-4 text-ok" strokeWidth={2} />
                {t.contact.whatsappQr}
              </h3>
              <a
                href={`https://wa.me/${waNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex h-10 items-center gap-2 rounded-full bg-[#1FA855] px-4 text-[13px] font-semibold text-white shadow-soft transition-transform hover:scale-[1.02] active:scale-[0.98]"
              >
                {phone}
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
