"use client";

import { MapPin, Phone, Mail, ArrowUpRight } from "lucide-react";
import { useI18n } from "@/components/site/i18n-provider";
import { ContactForm } from "@/components/site/contact-form";
import { WhatsAppQr } from "@/components/site/whatsapp-qr";
import { WhatsAppGlyph } from "@/components/site/whatsapp-glyph";
import { GoogleMapEmbed } from "@/components/site/google-map-embed";
import { TrackedAnchor } from "@/components/site/tracked-link";
import { configuredTelNumber, configuredWhatsAppDigits } from "@/lib/contact-links";
import type { Agency } from "@/lib/types";
import "@/app/booking-2026.css";

/**
 * CONTACT
 * ------------------------------------------------------------
 * On ne montre que ce qui est réellement publié par l'agence : adresse,
 * téléphone, e-mail, WhatsApp, horaires. Un champ absent n'est pas rendu —
 * jamais de coordonnée inventée, jamais de lien mort.
 *
 * Ordre de lecture : les trois façons de nous joindre, puis le formulaire,
 * puis le plan et le QR. Sur téléphone, tout s'empile dans cet ordre.
 */
export function ContactPageClient({ agency }: { agency?: Agency | null }) {
  const { t } = useI18n();

  const address = agency?.address?.trim()
    ? [agency.address.trim(), agency.city?.trim()].filter(Boolean).join(", ")
    : "";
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
  const hours = t.homeExtra.hoursValue;

  const actions = [
    waHref
      ? {
          key: "wa",
          icon: <WhatsAppGlyph className="size-[18px]" />,
          label: t.chrome.tools.whatsapp,
          value: t.chrome.tools.whatsappMeta,
          href: waHref,
          external: true,
        }
      : null,
    phoneHref
      ? {
          key: "tel",
          icon: <Phone size={17} strokeWidth={1.9} aria-hidden="true" />,
          label: t.chrome.tools.call,
          value: phone,
          href: phoneHref,
          external: false,
        }
      : null,
    mapsHref
      ? {
          key: "map",
          icon: <MapPin size={17} strokeWidth={1.9} aria-hidden="true" />,
          label: t.contact.address,
          value: address,
          href: mapsHref,
          external: true,
        }
      : null,
  ].filter(Boolean) as {
    key: string;
    icon: React.ReactNode;
    label: string;
    value: string;
    href: string;
    external: boolean;
  }[];

  const rows = [
    address && mapsHref ? { key: "address", label: t.contact.address, value: address, href: mapsHref, external: true, ltr: false } : null,
    phoneHref ? { key: "phone", label: t.contact.phone, value: phone, href: phoneHref, external: false, ltr: true } : null,
    email ? { key: "email", label: t.contact.email, value: email, href: `mailto:${email}`, external: false, ltr: true } : null,
    hours ? { key: "hours", label: t.chrome.agency.hoursLabel, value: hours, href: null, external: false, ltr: true } : null,
  ].filter(Boolean) as {
    key: string;
    label: string;
    value: string;
    href: string | null;
    external: boolean;
    ltr: boolean;
  }[];

  return (
    <div className="ct">
      <div className="ct__inner">
        <header className="ct__head">
          <h1 className="ct__title">{t.contact.title}</h1>
          <p className="ct__lead">{t.contact.desc}</p>
        </header>

        {actions.length > 0 ? (
          <div className="ct__actions">
            {actions.map((action) =>
              action.external ? (
                <TrackedAnchor
                  key={action.key}
                  href={action.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  action={action.key}
                  placement="agency"
                  className="ct-action"
                >
                  {action.icon}
                  <span className="min-w-0">
                    <span className="ct-action__label">{action.label}</span>
                    <span className="ct-action__value" dir={action.key === "tel" ? "ltr" : undefined}>
                      {action.value}
                    </span>
                  </span>
                </TrackedAnchor>
              ) : (
                <TrackedAnchor
                  key={action.key}
                  href={action.href}
                  action={action.key}
                  placement="agency"
                  className="ct-action"
                >
                  {action.icon}
                  <span className="min-w-0">
                    <span className="ct-action__label">{action.label}</span>
                    <span className="ct-action__value" dir={action.key === "tel" ? "ltr" : undefined}>
                      {action.value}
                    </span>
                  </span>
                </TrackedAnchor>
              ),
            )}
          </div>
        ) : null}

        <div className="ct__grid">
          <section className="ct__form" aria-labelledby="ct-form-title">
            <h2 id="ct-form-title" className="ct__section-title">
              {t.contact.sectionTitle}
            </h2>
            <p className="ct__section-lead">{t.contact.message}</p>
            <ContactForm />
          </section>

          <aside aria-labelledby="ct-agency-title">
            <h2 id="ct-agency-title" className="ct__section-title">
              {t.contact.coordinates}
            </h2>

            {rows.length > 0 ? (
              <dl className="ct__details">
                {rows.map((row) => (
                  <div key={row.key} className="ct__row">
                    <dt>{row.label}</dt>
                    <dd>
                      {row.href ? (
                        <a
                          href={row.href}
                          dir={row.ltr ? "ltr" : undefined}
                          {...(row.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                        >
                          {row.value}
                        </a>
                      ) : (
                        <span dir={row.ltr ? "ltr" : undefined}>{row.value}</span>
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            ) : null}

            {mapsHref ? (
              <a
                href={mapsHref}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex min-h-[44px] items-center gap-1.5 text-[13px] font-medium"
              >
                {t.contact.openInMaps}
                <ArrowUpRight size={14} strokeWidth={1.9} aria-hidden="true" />
              </a>
            ) : null}

            {address ? (
              <div className="ct__map">
                <GoogleMapEmbed query={address} height={230} />
              </div>
            ) : null}

            {waHref ? (
              <div className="ct__qr">
                <p className="ct__qr-label">{t.contact.whatsappQr}</p>
                <WhatsAppQr size={92} phone={waNumber} />
              </div>
            ) : null}

            {email ? (
              <p className="mt-5 flex items-center gap-2 text-[13px]">
                <Mail size={15} strokeWidth={1.9} aria-hidden="true" />
                <a href={`mailto:${email}`} dir="ltr" className="underline-offset-4 hover:underline">
                  {email}
                </a>
              </p>
            ) : null}
          </aside>
        </div>
      </div>
    </div>
  );
}
