"use client";

import Link from "next/link";
import { MapPin, Phone, Mail, Clock } from "lucide-react";
import { useI18n } from "@/components/site/i18n-provider";
import { WhatsAppQr } from "@/components/site/whatsapp-qr";
import { BrandLockup } from "@/components/ui/brand-lockup";
import type { Agency } from "@/lib/types";

const SITE_NAME = "AHMED-RED-CARS";
const PHONE = process.env.NEXT_PUBLIC_CONTACT_PHONE || "+212 661 412759";
const EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL || "contact@ahmed-red-cars.ma";
const ADDRESS = "12 Bd Mohammed V, Casablanca";

/**
 * Footer — conclusion de l'expérience de marque.
 *
 * Encre profonde, filet rouge unique (signature), lockup identique à
 * l'en-tête, quatre colonnes denses et un bas de page qui ne répète pas
 * les liens déjà présents. Aucun vide décoratif.
 */
export function Footer({ agency }: { agency?: Agency | null }) {
  const { t } = useI18n();
  const phone = agency?.phone?.trim() || PHONE;
  const email = agency?.email?.trim() || EMAIL;
  const address = agency?.address?.trim()
    ? `${agency.address}${agency.city ? `, ${agency.city}` : ""}`
    : ADDRESS;
  const name = agency?.name || SITE_NAME;

  const companyLinks = [
    { href: "/a-propos", label: t.nav.about },
    { href: "/services", label: t.nav.services },
    { href: "/contact", label: t.nav.contact },
    { href: "/faq", label: t.faqPage.title },
    { href: "/conditions", label: t.common.cgv },
    { href: "/confidentialite", label: t.common.privacy },
  ];

  // Identifiants légaux réels (AgencySettings) — affichés s'ils existent
  const legal = [
    { label: "ICE", value: agency?.ice },
    { label: "IF", value: agency?.ifNumber },
    { label: "RC", value: agency?.rc },
    { label: "Patente", value: agency?.patente },
  ].filter((l) => Boolean(l.value));

  const colTitle =
    "text-[10.5px] font-semibold uppercase tracking-[0.18em] text-ivory/50";
  const colLink =
    "inline-flex py-1 text-[13px] leading-6 text-ivory/65 transition-colors duration-200 hover:text-ivory";

  return (
    <footer className="bg-ink text-ivory">
      {/* Filet de marque */}
      <div className="h-0.5 w-full rule-red opacity-90" aria-hidden="true" />

      <div className="mx-auto max-w-7xl px-4 pb-28 pt-12 sm:px-6 sm:pb-16 sm:pt-14 lg:px-8 lg:pt-16">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-4 lg:gap-x-12 lg:gap-y-12">
          {/* Marque */}
          <div className="col-span-2 min-w-0 md:col-span-1">
            <BrandLockup tone="ivory" name={name} />
            <p className="mt-4 text-[10px] font-semibold uppercase tracking-[0.2em] text-ivory/40">
              {t.common.locationPremium}
            </p>
            <p className="mt-4 max-w-xs text-[13px] leading-6 text-ivory/60">{t.hero.subtitle}</p>
            <div className="mt-6">
              <WhatsAppQr size={72} phone={phone} showHint={false} />
            </div>
          </div>

          {/* Flotte — liens profonds vers les catégories réelles */}
          <div className="min-w-0">
            <h2 className={colTitle}>{t.nav.fleet}</h2>
            <ul className="mt-3">
              {t.common.categories.map((c) => (
                <li key={c}>
                  <Link href={`/vehicules?categorie=${encodeURIComponent(c)}`} className={colLink}>
                    {c}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Société */}
          <div className="min-w-0">
            <h2 className={colTitle}>{t.common.company}</h2>
            <ul className="mt-3">
              {companyLinks.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className={colLink}>
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Coordonnées */}
          <div className="col-span-2 min-w-0 md:col-span-1">
            <h2 className={colTitle}>{t.contact.coordinates}</h2>
            <ul className="mt-3 space-y-2.5 text-[13px] text-ivory/65">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-1 h-3.5 w-3.5 shrink-0 text-ivory/35" strokeWidth={1.8} aria-hidden="true" />
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="leading-6 transition-colors duration-200 hover:text-ivory"
                >
                  {address}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-3.5 w-3.5 shrink-0 text-ivory/35" strokeWidth={1.8} aria-hidden="true" />
                <a href={`tel:${phone}`} dir="ltr" className="tabular-nums transition-colors duration-200 hover:text-ivory">
                  {phone}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-3.5 w-3.5 shrink-0 text-ivory/35" strokeWidth={1.8} aria-hidden="true" />
                <a href={`mailto:${email}`} className="min-w-0 break-all transition-colors duration-200 hover:text-ivory">
                  {email}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Clock className="h-3.5 w-3.5 shrink-0 text-ivory/35" strokeWidth={1.8} aria-hidden="true" />
                <span className="tabular-nums">8h – 20h</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bas de page — une ligne, deux hiérarchies. */}
        <div className="mt-12 flex flex-col gap-4 border-t border-white/[0.08] pt-6 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
          <p className="text-[11.5px] text-ivory/55">
            © {new Date().getFullYear()} {name}. {t.common.allRights}
          </p>
          {legal.length > 0 && (
            <p className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[10.5px] uppercase tracking-[0.06em] text-ivory/50">
              {legal.map((l) => (
                <span key={l.label} dir="ltr" className="tabular-nums">
                  <span className="text-ivory/40">{l.label}</span> {l.value}
                </span>
              ))}
            </p>
          )}
        </div>
      </div>
    </footer>
  );
}
