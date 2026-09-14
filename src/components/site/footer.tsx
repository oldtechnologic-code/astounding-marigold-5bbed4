"use client";

import Link from "next/link";
import { MapPin, Phone, Mail, Clock } from "lucide-react";
import { useI18n } from "@/components/site/i18n-provider";
import { WhatsAppQr } from "@/components/site/whatsapp-qr";
import type { Agency } from "@/lib/types";

const SITE_NAME = "AHMED-RED-CARS";
const PHONE = process.env.NEXT_PUBLIC_CONTACT_PHONE || "+212 661 412759";
const EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL || "contact@ahmed-red-cars.ma";
const ADDRESS = "12 Bd Mohammed V, Casablanca";

/**
 * Footer — encre profonde, filet rouge de marque (ligne unique),
 * identité légale affichée avec discrétion depuis AgencySettings.
 */
export function Footer({ agency }: { agency?: Agency | null }) {
  const { t } = useI18n();
  const phone = agency?.phone || PHONE;
  const email = agency?.email || EMAIL;
  const address = agency ? `${agency.address}, ${agency.city}` : ADDRESS;
  const name = agency?.name || SITE_NAME;

  const vehicleLinks = t.common.categories.map((c) => ({ href: "/vehicules", label: c }));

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

  return (
    <footer className="bg-ink text-ivory">
      {/* Filet de marque */}
      <div className="h-0.5 w-full rule-red opacity-90" aria-hidden="true" />

      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid grid-cols-2 gap-x-8 gap-y-12 md:grid-cols-4 lg:gap-12">
          {/* Marque */}
          <div className="col-span-2 md:col-span-1">
            <Link href="/" className="flex flex-col items-start gap-3.5" aria-label={name}>
              {/* Logo AHMED RED CARS — le pied de page est déjà sur fond encre */}
              <span className="flex h-11 w-[7.5rem] items-center justify-center overflow-hidden rounded-xl px-2 py-1.5 ring-1 ring-white/15">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/arc-logo.png" alt={name} className="h-full w-full object-contain" />
              </span>
              <span className="flex flex-col leading-none">
                <span className="font-display text-[15px] font-extrabold tracking-[-0.02em]">{name}</span>
                <span className="mt-1.5 text-[9px] font-semibold uppercase tracking-[0.24em] text-ivory/45">
                  {t.common.locationPremium}
                </span>
              </span>
            </Link>
            <p className="mt-4 max-w-xs text-[13px] leading-6 text-ivory/55">
              {t.hero.subtitle}
            </p>
            <div className="mt-6">
              <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-ivory/45">
                {t.contact.whatsappQr}
              </p>
              <WhatsAppQr size={88} className="mt-3" />
            </div>
          </div>

          {/* Flotte */}
          <div>
            <h4 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ivory/80">
              {t.nav.fleet}
            </h4>
            <ul className="mt-4 space-y-2.5">
              {vehicleLinks.map((l, i) => (
                <li key={i}>
                  <Link
                    href={l.href}
                    className="text-[13px] text-ivory/55 transition-colors duration-150 hover:text-ivory"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Société */}
          <div>
            <h4 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ivory/80">
              {t.common.company}
            </h4>
            <ul className="mt-4 space-y-2.5">
              {companyLinks.map((l, i) => (
                <li key={i}>
                  <Link
                    href={l.href}
                    className="text-[13px] text-ivory/55 transition-colors duration-150 hover:text-ivory"
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Coordonnées */}
          <div>
            <h4 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-ivory/80">
              {t.contact.coordinates}
            </h4>
            <ul className="mt-4 space-y-3 text-[13px] text-ivory/55">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-ivory/35" />
                <span>{address}</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-ivory/35" />
                <a href={`tel:${phone}`} dir="ltr" className="tabular-nums transition-colors duration-150 hover:text-ivory">
                  {phone}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-ivory/35" />
                <a href={`mailto:${email}`} className="transition-colors duration-150 hover:text-ivory">
                  {email}
                </a>
              </li>
              <li className="flex items-center gap-2.5">
                <Clock className="h-4 w-4 shrink-0 text-ivory/35" />
                <span>8h – 20h</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bas de page */}
        <div className="mt-12 flex flex-col gap-4 border-t border-white/[0.08] pt-8 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[11px] text-ivory/45">
            © {new Date().getFullYear()} {name}. {t.common.allRights}
          </p>
          {legal.length > 0 && (
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] uppercase tracking-[0.08em] text-ivory/40">
              {legal.map((l) => (
                <span key={l.label} dir="ltr" className="tabular-nums">
                  <span className="text-ivory/45">{l.label}</span> {l.value}
                </span>
              ))}
            </p>
          )}
          <div className="flex items-center gap-5 text-[11px] text-ivory/40">
            <Link href="/conditions" className="transition-colors hover:text-ivory">
              {t.common.cgv}
            </Link>
            <Link href="/confidentialite" className="transition-colors hover:text-ivory">
              {t.common.privacy}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
