"use client";

import Link from "next/link";
import { Phone } from "lucide-react";
import { BrandLockup } from "@/components/ui/brand-lockup";
import { WhatsAppGlyph } from "@/components/site/whatsapp-glyph";
import { useI18n } from "@/components/site/i18n-provider";
import { configuredTelNumber, configuredWhatsAppDigits } from "@/lib/contact-links";
import { localizedPath, LOCALES } from "@/lib/i18n-routing";
import { CHAUFFEUR_SLUGS } from "@/data/chauffeur";
import type { Agency } from "@/lib/types";
import type { Locale } from "@/lib/messages";
import "@/app/site-chrome.css";

/**
 * PIED DE PAGE
 *
 * Trois colonnes de liens au maximum, une seule action principale
 * (Réserver), WhatsApp et le téléphone en second. Les langues et les
 * mentions légales vivent sur la dernière ligne, avec l'identifiant
 * légal de l'agence quand il existe.
 *
 * Aucune ombre, aucun dégradé : un filet de 1 px et l'encre.
 */
const LOCALE_LABEL: Record<Locale, string> = { fr: "FR", ar: "AR", en: "EN" };

export function SiteFooter({ agency }: { agency?: Agency | null }) {
  const { t, locale, setLocale } = useI18n();

  const phone =
    agency?.phone?.trim() ||
    process.env.NEXT_PUBLIC_CONTACT_PHONE?.trim() ||
    process.env.NEXT_PUBLIC_WHATSAPP?.trim() ||
    "";
  const telNumber = configuredTelNumber(phone);
  const phoneHref = telNumber ? `tel:${telNumber}` : null;
  const digits = configuredWhatsAppDigits(
    process.env.NEXT_PUBLIC_WHATSAPP?.trim() || phone,
  );
  const waHref = digits
    ? `https://wa.me/${digits}?text=${encodeURIComponent(t.common.whatsappMsg)}`
    : null;

  const groups = [
    {
      key: "explore",
      title: t.chrome.footer.explore,
      links: [
        { label: t.chrome.nav.fleet, href: "/vehicules" },
        { label: t.chrome.nav.pricing, href: "/tarifs" },
        { label: t.chrome.nav.services, href: "/services" },
        { label: t.faq.eyebrow, href: "/faq" },
      ],
    },
    {
      key: "agency",
      title: t.chrome.footer.agency,
      links: [
        { label: t.chrome.nav.agency, href: "/contact" },
        { label: t.chrome.nav.chauffeur, href: CHAUFFEUR_SLUGS[locale] },
        { label: t.chrome.nav.airport, href: "/aeroport" },
        { label: t.chrome.nav.pro, href: "/#pro" },
      ],
    },
    {
      key: "legal",
      title: t.chrome.footer.legal,
      links: [
        { label: t.footer.legalNotice, href: "/mentions-legales" },
        { label: t.footer.legalPrivacy, href: "/mentions-legales#donnees" },
        { label: t.footer.legalCookies, href: "/mentions-legales#cookies" },
      ],
    },
  ];

  return (
    <footer className="aft">
      <div className="aft__inner">
        <div className="aft__top">
          <div className="aft__brand">
            <BrandLockup variant="bare" priority={false} labelAsText={false} />
            <p className="aft__tagline">{t.chrome.footer.tagline}</p>
            <div className="aft__actions">
              <Link
                href={localizedPath("/vehicules", locale)}
                className="aft__cta aft__cta--solid"
              >
                {t.chrome.book}
              </Link>
              {waHref ? (
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="aft__cta"
                >
                  <WhatsAppGlyph className="size-4" />
                  {t.chrome.whatsapp}
                </a>
              ) : null}
              {phoneHref ? (
                <a href={phoneHref} className="aft__cta">
                  <Phone size={15} strokeWidth={1.8} aria-hidden="true" />
                  <span className="ahd-menu__phone">{phone}</span>
                </a>
              ) : null}
            </div>
          </div>

          <div className="aft__groups">
            {groups.map((group) => (
              <nav key={group.key} aria-label={group.title}>
                <h2 className="aft__group-title">{group.title}</h2>
                <ul className="aft__links">
                  {group.links.map((link) => (
                    <li key={link.href}>
                      <Link href={localizedPath(link.href, locale)} className="aft__link">
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>

        <div className="aft__bottom">
          <span>
            © {new Date().getFullYear()} {agency?.name?.trim() || t.chrome.brandFallback}
          </span>
          {agency?.ice ? (
            <span className="aft__legal-id">
              {t.chrome.footer.ice} {agency.ice}
            </span>
          ) : null}
          <span className="aft__bottom-spacer" />
          <div className="aft__langs" role="group" aria-label={t.chrome.language}>
            {LOCALES.map((code) => (
              <button
                key={code}
                type="button"
                className="aft__lang-btn"
                aria-current={code === locale}
                aria-label={`${LOCALE_LABEL[code]} — ${t.chrome.languageNames[code]}`}
                onClick={() => code !== locale && setLocale(code)}
              >
                {LOCALE_LABEL[code]}
              </button>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
