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
 * Même fond clair que le reste du site : l'encre est réservée à
 * l'en-tête et aux bannières. Le logo passe donc sur sa pastille
 * (`variant="plaque"`), seul traitement prévu pour un fond clair.
 * Quatre colonnes denses, un bas de page qui ne répète pas les liens
 * déjà présents. Aucun vide décoratif.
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
    "text-[10.5px] font-semibold uppercase tracking-[0.18em] text-foreground-faint";
  const colLink =
    "inline-flex py-1 text-[13px] leading-6 text-foreground-soft transition-colors duration-200 hover:text-red-deep";

  return (
    <footer className="bg-background text-foreground">
      {/* Filet de sortie : un trait d'or rompu reprend celui qui referme
          la lame d'encre du contact — c'est lui qui fait la couture entre
          les deux matières, pas une arête franche. */}
      <div className="rule-gold h-px w-full" aria-hidden="true" />

      <div className="mx-auto max-w-7xl px-4 pb-28 pt-11 sm:px-6 sm:pb-14 sm:pt-12 lg:px-8 lg:pt-14">
        <div className="grid grid-cols-2 gap-x-6 gap-y-9 md:grid-cols-4 lg:gap-x-12 lg:gap-y-10">
          {/* Marque */}
          <div className="col-span-2 min-w-0 md:col-span-1">
            <BrandLockup name={name} variant="plaque" priority={false} />
            <p className="mt-3.5 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-foreground-faint">
              <span className="flex h-[2px] w-5 shrink-0 overflow-hidden rounded-full" aria-hidden="true">
                <span className="h-full flex-1 bg-red-true" />
                <span className="h-full w-[30%] bg-gold/80" />
              </span>
              {t.common.locationPremium}
            </p>
            <p className="mt-4 max-w-xs text-[13px] leading-6 text-foreground-soft">{t.hero.subtitle}</p>
            <div className="mt-6">
              <WhatsAppQr size={72} phone={phone} showHint={false} />
            </div>
          </div>

          {/* Flotte — liens profonds vers les catégories réelles */}
          <div className="min-w-0">
            <h2 className={colTitle}>{t.nav.fleet}</h2>
            <ul className="mt-2.5">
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
            <ul className="mt-2.5">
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
            <ul className="mt-2.5 space-y-2 text-[13px] text-foreground-soft">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-1 h-3.5 w-3.5 shrink-0 text-foreground-faint" strokeWidth={1.8} aria-hidden="true" />
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="leading-6 transition-colors duration-200 hover:text-red-deep"
                >
                  {address}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-3.5 w-3.5 shrink-0 text-foreground-faint" strokeWidth={1.8} aria-hidden="true" />
                <a href={`tel:${phone}`} dir="ltr" className="tabular-nums transition-colors duration-200 hover:text-red-deep">
                  {phone}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-3.5 w-3.5 shrink-0 text-foreground-faint" strokeWidth={1.8} aria-hidden="true" />
                <a href={`mailto:${email}`} className="min-w-0 break-all transition-colors duration-200 hover:text-red-deep">
                  {email}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Clock className="h-3.5 w-3.5 shrink-0 text-foreground-faint" strokeWidth={1.8} aria-hidden="true" />
                <span className="tabular-nums">8h – 20h</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bas de page — une ligne, deux hiérarchies. */}
        <div className="mt-10 flex flex-col gap-3.5 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
          <p className="text-[11.5px] text-foreground-faint">
            © {new Date().getFullYear()} {name}. {t.common.allRights}
          </p>
          {legal.length > 0 && (
            <p className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[10.5px] uppercase tracking-[0.06em] text-foreground-faint">
              {legal.map((l) => (
                <span key={l.label} dir="ltr" className="tabular-nums">
                  <span className="text-foreground-faint">{l.label}</span> {l.value}
                </span>
              ))}
            </p>
          )}
        </div>
      </div>
    </footer>
  );
}
