"use client";

import { MapPin, Phone, Mail, Clock, ExternalLink } from "lucide-react";
import { useI18n } from "@/components/site/i18n-provider";
import { ContactForm } from "@/components/site/contact-form";
import { WhatsAppQr } from "@/components/site/whatsapp-qr";
import { WhatsAppGlyph } from "@/components/site/whatsapp-glyph";
import { GoogleMapEmbed } from "@/components/site/google-map-embed";
import { Reveal } from "@/components/site/reveal";
import type { Agency } from "@/lib/types";

const DEFAULT_ADDRESS = "12 Bd Mohammed V";
const DEFAULT_CITY = "Casablanca";

function getAddress(agency?: Agency | null): string {
  const addr = agency?.address?.trim() || DEFAULT_ADDRESS;
  const city = agency?.city?.trim() || DEFAULT_CITY;
  return `${addr}, ${city}, Maroc`;
}

/**
 * Page contact — la coordonnée utile d'abord.
 *
 * Sur mobile, les coordonnées passent avant le formulaire : un appel ou un
 * message WhatsApp se fait en un geste. Le formulaire reste la voie longue,
 * à droite sur grand écran.
 */
export function ContactPageClient({ agency }: { agency?: Agency | null }) {
  const { t } = useI18n();
  const address = getAddress(agency);
  const mapsQuery = address;
  const phone = agency?.phone?.trim() || "+212 661 412759";
  const email = agency?.email?.trim() || "contact@ahmed-red-cars.ma";
  const waNumber = phone.replace(/[^0-9]/g, "");
  const waHref = `https://wa.me/${waNumber}?text=${encodeURIComponent(t.common.whatsappMsg)}`;

  const rows = [
    {
      key: "address",
      icon: MapPin,
      label: t.contact.address,
      value: address,
      href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapsQuery)}`,
      external: true,
    },
    { key: "phone", icon: Phone, label: t.contact.phone, value: phone, href: `tel:${phone}`, ltr: true },
    { key: "email", icon: Mail, label: t.contact.email, value: email, href: `mailto:${email}` },
    { key: "hours", icon: Clock, label: t.contact.hours, value: "8h – 20h", ltr: true },
  ] as const;

  const labelCls = "text-[11px] font-semibold uppercase tracking-[0.11em] text-foreground-faint";

  return (
    <div className="bg-background">
      {/* Page compacte : les deux colonnes se répondent sans vide entre
          elles ; chaque bloc s'enchaîne au suivant à intervalle constant. */}
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 px-4 py-5 sm:px-6 sm:py-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-10 lg:px-8 lg:py-7 xl:max-w-7xl xl:px-10 2xl:max-w-[90rem] 2xl:px-12">
        {/* Coordonnées */}
        <Reveal variant="line" delay={80} className="order-1 min-w-0 lg:order-2">
          <h2 className="arc-block-title text-[17px] text-foreground">
            {t.contact.coordinates}
          </h2>
          <span className="mt-2.5 flex h-[2px] w-10 overflow-hidden rounded-full" aria-hidden="true">
            <span className="h-full flex-1 bg-red-true" />
            <span className="h-full w-1/3 bg-gold/80" />
          </span>

          <dl className="mt-4 border-t border-border">
            {rows.map((r) => (
              <div key={r.key} className="group flex items-start gap-3.5 border-b border-border py-3 transition-colors duration-300 hover:border-gold/45">
                <r.icon className="mt-0.5 h-4 w-4 shrink-0 text-foreground-faint transition-colors duration-300 group-hover:text-gold-deep" strokeWidth={1.8} aria-hidden="true" />
                <dt className={`w-[4.75rem] shrink-0 pt-0.5 sm:w-[5.5rem] ${labelCls}`}>{r.label}</dt>
                <dd className="min-w-0 flex-1 text-end text-[13.5px] font-medium leading-6 text-foreground">
                  {"href" in r && r.href ? (
                    <a
                      href={r.href}
                      dir={"ltr" in r && r.ltr ? "ltr" : undefined}
                      {...("external" in r && r.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                      className="break-words transition-colors duration-200 hover:text-red-deep"
                    >
                      {r.value}
                    </a>
                  ) : (
                    <span dir={"ltr" in r && r.ltr ? "ltr" : undefined} className="tabular-nums">{r.value}</span>
                  )}
                </dd>
              </div>
            ))}
          </dl>

          {/* Actions directes — l'appel et WhatsApp d'abord, sur mobile. */}
          <div className="mt-4 flex flex-col gap-3 min-[420px]:flex-row min-[420px]:items-center">
            <a
              href={`tel:${phone}`}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-border-strong bg-white px-5 text-sm font-semibold text-foreground transition-all duration-300 ease-out hover:-translate-y-px hover:border-gold/55 hover:bg-surface-muted hover:shadow-[0_10px_22px_-14px_rgba(22,21,26,0.35)] active:translate-y-0"
            >
              <Phone className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
              <span dir="ltr" className="tabular-nums">{phone}</span>
            </a>
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#1FA855] px-5 text-sm font-semibold text-white shadow-soft transition-[filter,transform,box-shadow] duration-300 ease-out hover:-translate-y-px hover:brightness-105 hover:shadow-[0_12px_24px_-12px_rgba(31,168,85,0.45)] active:translate-y-0 active:scale-[0.98]"
            >
              <WhatsAppGlyph className="h-4 w-4" />
              WhatsApp
            </a>
          </div>

          {/* Livraison */}
          <div className="mt-6">
            <h3 className="arc-block-title text-[14px] text-foreground">
              {t.contact.deliveryTitle}
            </h3>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {t.contact.zones.map((l) => (
                <span
                  key={l}
                  className="rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-medium text-foreground-soft transition-all duration-300 hover:-translate-y-px hover:border-gold/50 hover:text-foreground"
                >
                  {l}
                </span>
              ))}
            </div>
            <p className="mt-2.5 max-w-md text-[13px] leading-6 text-foreground-soft">{t.contact.deliveryDesc}</p>
          </div>

          {/* Carte */}
          <div className="mt-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="arc-block-title text-[14px] text-foreground">
                {t.contact.mapTitle}
              </h3>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapsQuery)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-foreground-soft transition-colors duration-200 hover:text-red-deep"
              >
                {t.contact.openInMaps}
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
            <div className="mt-3">
              <GoogleMapEmbed query={mapsQuery} height={230} />
            </div>
          </div>

          {/* QR — utile au comptoir et sur documents ; discret ici. */}
          <div className="mt-6 border-t border-border pt-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.11em] text-foreground-faint">
              {t.contact.whatsappQr}
            </p>
            <WhatsAppQr size={92} phone={phone} className="mt-3" />
          </div>
        </Reveal>

        {/* Formulaire */}
        <Reveal variant="line" className="order-2 min-w-0 lg:order-1">
          <h2 className="arc-block-title text-[17px] text-foreground">
            {t.contact.sectionTitle}
          </h2>
          <span className="mt-2.5 flex h-[2px] w-10 overflow-hidden rounded-full" aria-hidden="true">
            <span className="h-full flex-1 bg-red-true" />
            <span className="h-full w-1/3 bg-gold/80" />
          </span>
          <p className="mb-4 mt-2.5 max-w-md text-[13.5px] leading-6 text-foreground-soft">{t.contact.message}</p>
          <div className="panel p-5 sm:p-6 lg:p-7">
            <ContactForm />
          </div>
        </Reveal>
      </div>
    </div>
  );
}
