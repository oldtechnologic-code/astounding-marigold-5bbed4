"use client";

import { MapPin, Phone, Mail, ExternalLink } from "lucide-react";
import { useI18n } from "@/components/site/i18n-provider";
import { ContactForm } from "@/components/site/contact-form";
import { WhatsAppQr } from "@/components/site/whatsapp-qr";
import { WhatsAppGlyph } from "@/components/site/whatsapp-glyph";
import { GoogleMapEmbed } from "@/components/site/google-map-embed";
import { Reveal } from "@/components/site/reveal";
import type { Agency } from "@/lib/types";
import { configuredTelNumber, configuredWhatsAppDigits } from "@/lib/contact-links";

/**
 * Contact page: only render agency contact details that are actually configured.
 * The enquiry form remains available even when no phone, email or address is set.
 */
export function ContactPageClient({ agency }: { agency?: Agency | null }) {
  const { t } = useI18n();
  const configuredAddress = agency?.address?.trim() || process.env.NEXT_PUBLIC_ADDRESS?.trim() || "";
  const city = agency?.city?.trim() || process.env.NEXT_PUBLIC_LOCATION?.trim() || "";
  const address = configuredAddress ? [configuredAddress, city].filter(Boolean).join(", ") : "";
  const phone = agency?.phone?.trim() || process.env.NEXT_PUBLIC_CONTACT_PHONE?.trim() || "";
  const telNumber = configuredTelNumber(phone);
  const phoneHref = telNumber ? `tel:${telNumber}` : null;
  const email = agency?.email?.trim() || process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || "";
  const waNumber = process.env.NEXT_PUBLIC_WHATSAPP?.trim() || phone;
  const waDigits = configuredWhatsAppDigits(waNumber);
  const waHref = waDigits
    ? `https://wa.me/${waDigits}?text=${encodeURIComponent(t.common.whatsappMsg)}`
    : null;
  const mapsHref = address
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`
    : null;

  const rows = [
    ...(address && mapsHref ? [{
      key: "address",
      icon: MapPin,
      label: t.contact.address,
      value: address,
      href: mapsHref,
      external: true,
      ltr: false,
    }] : []),
    ...(phoneHref ? [{
      key: "phone",
      icon: Phone,
      label: t.contact.phone,
      value: phone,
      href: phoneHref,
      external: false,
      ltr: true,
    }] : []),
    ...(email ? [{
      key: "email",
      icon: Mail,
      label: t.contact.email,
      value: email,
      href: `mailto:${email}`,
      external: false,
      ltr: true,
    }] : []),
  ];

  const labelCls = "text-xs font-medium uppercase tracking-[0.11em] text-foreground-faint";

  return (
    <div className="bg-background">
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 px-4 py-5 sm:px-6 sm:py-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-10 lg:px-8 lg:py-7 xl:max-w-7xl xl:px-10 2xl:max-w-[90rem] 2xl:px-12">
        <Reveal variant="line" delay={80} className="order-1 min-w-0 lg:order-2">
          {rows.length > 0 ? (
            <>
              <h2 className="arc-block-title text-[17px] text-foreground">{t.contact.coordinates}</h2>
              <span className="mt-2.5 flex h-[2px] w-10 overflow-hidden rounded-full" aria-hidden="true">
                <span className="h-full flex-1 bg-brand-fill" />
                <span className="h-full w-1/3 bg-brand-text-on-light/45" />
              </span>

              <dl className="mt-4 border-t border-border">
                {rows.map((row) => (
                  <div key={row.key} className="group flex items-start gap-3.5 border-b border-border py-3 transition-colors duration-300 hover:border-brand-fill/45">
                    <row.icon className="mt-0.5 h-4 w-4 shrink-0 text-foreground-faint transition-colors duration-300 group-hover:text-ink" strokeWidth={1.8} aria-hidden="true" />
                    <dt className={`w-[4.75rem] shrink-0 pt-0.5 sm:w-[5.5rem] ${labelCls}`}>{row.label}</dt>
                    <dd className="min-w-0 flex-1 text-end text-[13.5px] font-medium leading-6 text-foreground">
                      <a
                        href={row.href}
                        dir={row.ltr ? "ltr" : undefined}
                        {...(row.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                        className="break-words transition-colors duration-200 hover:text-ink"
                      >
                        {row.value}
                      </a>
                    </dd>
                  </div>
                ))}
              </dl>
            </>
          ) : null}

          {phoneHref || waHref ? (
            <div className="mt-4 flex flex-col gap-3 min-[420px]:flex-row min-[420px]:items-center">
              {phoneHref ? (
                <a href={phoneHref} className="btn-secondary [--btn-h:44px] [--btn-px:20px] !text-sm">
                  <Phone className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                  <span dir="ltr" className="tabular-nums">{phone}</span>
                </a>
              ) : null}
              {waHref ? (
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[hsl(var(--green-39))] px-5 text-sm font-medium text-white shadow-soft transition-[filter,transform,box-shadow] duration-300 ease-out hover:-translate-y-px hover:brightness-105 hover:shadow-[0_12px_24px_-12px_hsl(var(--green-39)/0.45)] active:translate-y-0 active:scale-[0.98]"
                >
                  <WhatsAppGlyph className="h-4 w-4" />
                  WhatsApp
                </a>
              ) : null}
            </div>
          ) : null}

          {address ? (
            <div className="mt-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="arc-block-title text-[14px] text-foreground">{t.contact.mapTitle}</h3>
                {mapsHref ? (
                  <a href={mapsHref} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-[12px] font-medium text-foreground-soft transition-colors duration-200 hover:text-ink">
                    {t.contact.openInMaps}
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                ) : null}
              </div>
              <div className="mt-3">
                <GoogleMapEmbed query={address} height={230} />
              </div>
            </div>
          ) : null}

          {waHref ? (
            <div className="mt-6 border-t border-border pt-5">
              <p className="text-xs font-medium uppercase tracking-[0.11em] text-foreground-faint">{t.contact.whatsappQr}</p>
              <WhatsAppQr size={92} phone={waNumber} className="mt-3" />
            </div>
          ) : null}
        </Reveal>

        <Reveal variant="line" className="order-2 min-w-0 lg:order-1">
          <h2 className="arc-block-title text-[17px] text-foreground">{t.contact.sectionTitle}</h2>
          <span className="mt-2.5 flex h-[2px] w-10 overflow-hidden rounded-full" aria-hidden="true">
            <span className="h-full flex-1 bg-brand-fill" />
            <span className="h-full w-1/3 bg-brand-text-on-light/45" />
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
