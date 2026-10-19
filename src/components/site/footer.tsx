"use client";

import {
  MapPin,
  Phone,
  Mail,
  Clock,
  FileCheck,
  KeyRound,
  BadgePercent,
  Headset,
  ArrowUpRight,
  CalendarCheck,
} from "lucide-react";
import Link from "next/link";
import { WhatsAppQr } from "@/components/site/whatsapp-qr";
import { WhatsAppGlyph } from "@/components/site/whatsapp-glyph";
import { BrandSignatureLine } from "@/components/ui/brand-signature";
import { BrandNameText } from "@/components/ui/brand-name";
import { OFFICIAL_BRAND_NAME, normalizeBrandName } from "@/lib/brand";
import type { Agency } from "@/lib/types";

// ---------- Données exactes demandées par la mission ----------
const SITE_NAME = OFFICIAL_BRAND_NAME;
const BRAND_RED = "#c8102e";
const INK = "#1a1a1a";

const CONTACT = {
  address: "20 RUE GHANA APP N2 1ER ETAGE, DIOUR JAMAA RABAT. RP 10000., Rabat-salé",
  phone: "+212 661-412759",
  email: "ahmed.redcars@gmail.com",
  hours: "8h00 – 20h00 / Service actif 7/7",
};

const BENEFITS = [
  {
    Icon: FileCheck,
    title: "Contrat clair",
    desc: "Caution indiquée à l'avance",
  },
  {
    Icon: KeyRound,
    title: "Livraison VIP",
    desc: "Aéroport & hôtel",
  },
  {
    Icon: BadgePercent,
    title: "Prix TTC",
    desc: "TVA 20 % incluse",
  },
  {
    Icon: Headset,
    title: "Assistance",
    desc: "Conciergerie 7j/7",
  },
] as const;

/**
 * Pet pastille d'icône outline : trait fin, carré souple,
 * encre noire sur fond très clair, avec un point d'accent
 * rouge au survol. Cohérente sur les 4 avantages et les 4
 * coordonnées.
 */
function IconBubble({
  Icon,
  color,
}: {
  Icon: React.ComponentType<{ className?: string; strokeWidth?: number; "aria-hidden"?: boolean }>;
  color?: string;
}) {
  return (
    <span
      className="arc-icon-bubble inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#1a1a1a]/10 bg-[#fafafa] transition-all duration-300 group-hover:border-[#c8102e]/30 group-hover:bg-[#c8102e]/5"
      data-icon-color={color || INK}
      aria-hidden="true"
    >
      <Icon
        className="arc-icon-bubble__icon h-[22px] w-[22px] text-[#1a1a1a] transition-colors duration-300 group-hover:text-[#c8102e]"
        strokeWidth={1.75}
        aria-hidden
      />
    </span>
  );
}

export function Footer({ agency: _agency }: { agency?: Agency | null }) {
  // Coordonnées exactes demandées par la mission.
  const address = CONTACT.address;
  const phone = CONTACT.phone;
  const email = CONTACT.email;
  const hours = CONTACT.hours;
  const name = normalizeBrandName(SITE_NAME);
  const waClean = phone.replace(/[^0-9]/g, "");
  const waHref = `https://wa.me/${waClean}?text=${encodeURIComponent("Bonjour Ahmed Red Cars, je souhaite réserver un véhicule.")}`;
  const mapsHref = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;

  return (
    <footer className="relative bg-white text-[#1a1a1a]">
      {/* Filet supérieur fin — rouge de la marque */}
      <div className="h-px w-full" style={{ backgroundColor: BRAND_RED }} aria-hidden="true" />

      <div className="mx-auto max-w-7xl px-5 py-14 sm:px-8 sm:py-16 lg:px-10 lg:py-20 xl:px-12 2xl:max-w-[90rem]">
        {/* =====================================================
            BLOC DU HAUT — logo + accroche + QR WhatsApp
            ===================================================== */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Colonne gauche : identité de marque */}
          <div className="min-w-0 lg:col-span-5">
            <a href="/" className="inline-flex items-baseline gap-2">
              <span
                className="text-[22px] font-bold tracking-tight"
                style={{ color: INK }}
              >
                AHMED
              </span>
              <span
                className="text-[22px] font-bold tracking-tight"
                style={{ color: BRAND_RED }}
              >
                Red Cars
              </span>
            </a>

            {/* Petit tag premium */}
            <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-[#1a1a1a]/10 bg-[#fafafa] px-3 py-1.5">
              <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: BRAND_RED }} aria-hidden="true" />
              <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#1a1a1a]/80">
                Location de voitures premium · Rabat
              </span>
            </div>

            <p className="mt-5 max-w-md text-[14px] leading-[1.7] text-[#1a1a1a]/70">
              <strong className="font-semibold text-[#1a1a1a]">
                <BrandNameText name={name} />
              </strong>{" "}
              vous accompagne pour tous vos déplacements au Maroc avec une flotte
              récente, des tarifs transparents et un service personnalisé 7j/7.
            </p>

            {/* QR WhatsApp — carte premium */}
            <div className="mt-7 inline-flex items-center gap-4 rounded-2xl border border-[#1a1a1a]/8 bg-white p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03),0_8px_24px_-12px_rgba(26,26,26,0.12)] transition-all duration-300 hover:border-[#c8102e]/20 hover:shadow-[0_1px_2px_rgba(0,0,0,0.03),0_14px_32px_-12px_rgba(200,16,46,0.18)]">
              <div className="shrink-0 rounded-xl bg-white p-2 ring-1 ring-[#1a1a1a]/8">
                <WhatsAppQr size={88} phone={phone} showHint={false} />
              </div>
              <div className="min-w-0">
                <p className="text-[13px] font-semibold uppercase tracking-[0.14em] text-[#1a1a1a]/60">
                  Conciergerie
                </p>
                <p className="mt-1 text-[15px] font-semibold text-[#1a1a1a]">
                  WhatsApp en un scan
                </p>
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex items-center gap-1 text-[13px] font-semibold transition-colors duration-200 hover:opacity-80"
                  style={{ color: BRAND_RED }}
                >
                  <WhatsAppGlyph className="h-3.5 w-3.5" />
                  Discuter maintenant
                  <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={2} />
                </a>
              </div>
            </div>
          </div>

          {/* Colonne droite : 4 avantages */}
          <div className="min-w-0 lg:col-span-7">
            <div className="flex items-center gap-3">
              <span className="h-px w-8" style={{ backgroundColor: BRAND_RED }} aria-hidden="true" />
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#1a1a1a]/60">
                Nos engagements
              </h2>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {BENEFITS.map(({ Icon, title, desc }) => (
                <div
                  key={title}
                  className="group rounded-2xl border border-[#1a1a1a]/8 bg-white p-5 transition-all duration-300 hover:border-[#c8102e]/25 hover:shadow-[0_1px_2px_rgba(0,0,0,0.03),0_10px_30px_-12px_rgba(200,16,46,0.15)]"
                >
                  <IconBubble Icon={Icon} />
                  <h3 className="mt-4 text-[15px] font-semibold tracking-tight text-[#1a1a1a]">
                    {title}
                  </h3>
                  <p className="mt-1 text-[13.5px] leading-[1.55] text-[#1a1a1a]/65">
                    {desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* =====================================================
            COORDONNÉES — 4 cartes
            ===================================================== */}
        <div className="mt-14 sm:mt-16">
          <div className="flex items-center gap-3">
            <span className="h-px w-8" style={{ backgroundColor: BRAND_RED }} aria-hidden="true" />
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#1a1a1a]/60">
              Coordonnées
            </h2>
          </div>

          <ul className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {/* Adresse */}
            <li>
              <a
                href={mapsHref}
                target="_blank"
                rel="noopener noreferrer"
                className="group block h-full rounded-2xl border border-[#1a1a1a]/8 bg-white p-5 transition-all duration-300 hover:border-[#c8102e]/25 hover:shadow-[0_1px_2px_rgba(0,0,0,0.03),0_10px_30px_-12px_rgba(200,16,46,0.15)]"
              >
                <IconBubble Icon={MapPin} />
                <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#1a1a1a]/55">
                  Adresse
                </p>
                <p
                  className="mt-1.5 text-[13.5px] font-medium leading-[1.55] text-[#1a1a1a] transition-colors duration-200 group-hover:text-[#c8102e]"
                  style={{ wordBreak: "break-word" }}
                >
                  {address}
                </p>
              </a>
            </li>

            {/* Téléphone */}
            <li>
              <a
                href={`tel:${phone.replace(/\s/g, "")}`}
                className="group block h-full rounded-2xl border border-[#1a1a1a]/8 bg-white p-5 transition-all duration-300 hover:border-[#c8102e]/25 hover:shadow-[0_1px_2px_rgba(0,0,0,0.03),0_10px_30px_-12px_rgba(200,16,46,0.15)]"
              >
                <IconBubble Icon={Phone} />
                <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#1a1a1a]/55">
                  Téléphone
                </p>
                <p
                  dir="ltr"
                  className="mt-1.5 text-[14.5px] font-semibold tabular-nums text-[#1a1a1a] transition-colors duration-200 group-hover:text-[#c8102e]"
                >
                  {phone}
                </p>
              </a>
            </li>

            {/* Email */}
            <li>
              <a
                href={`mailto:${email}`}
                className="group block h-full rounded-2xl border border-[#1a1a1a]/8 bg-white p-5 transition-all duration-300 hover:border-[#c8102e]/25 hover:shadow-[0_1px_2px_rgba(0,0,0,0.03),0_10px_30px_-12px_rgba(200,16,46,0.15)]"
              >
                <IconBubble Icon={Mail} />
                <p className="mt-4 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#1a1a1a]/55">
                  Email
                </p>
                <p
                  className="mt-1.5 break-all text-[13.5px] font-medium leading-[1.55] text-[#1a1a1a] transition-colors duration-200 group-hover:text-[#c8102e]"
                >
                  {email}
                </p>
              </a>
            </li>

            {/* Horaires */}
            <li>
              <div className="h-full rounded-2xl border border-[#1a1a1a]/8 bg-white p-5">
                <IconBubble Icon={Clock} />
                <div className="mt-4 flex items-center gap-1.5">
                  <span
                    className="inline-block h-1.5 w-1.5 animate-pulse rounded-full"
                    style={{ backgroundColor: "#16a34a" }}
                    aria-hidden="true"
                  />
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: "#16a34a" }}>
                    Ouvert
                  </p>
                </div>
                <p
                  dir="ltr"
                  className="mt-1.5 text-[13.5px] font-medium leading-[1.55] text-[#1a1a1a] tabular-nums"
                >
                  {hours}
                </p>
              </div>
            </li>
          </ul>
        </div>

        {/* =====================================================
            BOUTONS D'ACTION — Appeler / WhatsApp / Réserver
            ===================================================== */}
        <div className="mt-8 flex flex-col gap-3 rounded-2xl border border-[#1a1a1a]/8 bg-[#fafafa] p-4 sm:flex-row sm:items-center sm:gap-4 sm:p-5">
          {/* Appeler */}
          <a
            href={`tel:${phone.replace(/\s/g, "")}`}
            className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl border border-[#1a1a1a]/15 bg-white px-5 text-[14px] font-semibold text-[#1a1a1a] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#1a1a1a]/30 hover:shadow-[0_8px_20px_-10px_rgba(26,26,26,0.25)] active:translate-y-0"
          >
            <Phone className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            <span dir="ltr" className="tabular-nums">Appeler</span>
          </a>

          {/* WhatsApp */}
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl px-5 text-[14px] font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:brightness-105 hover:shadow-[0_10px_24px_-10px_rgba(31,168,85,0.5)] active:translate-y-0"
            style={{ backgroundColor: "#1FA855" }}
          >
            <WhatsAppGlyph className="h-4 w-4" />
            WhatsApp
          </a>

          {/* Réserver */}
          <a
            href="#reservation"
            className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl px-5 text-[14px] font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:brightness-105 hover:shadow-[0_10px_24px_-10px_rgba(200,16,46,0.45)] active:translate-y-0"
            style={{ backgroundColor: BRAND_RED }}
          >
            <CalendarCheck className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            Réserver
          </a>
        </div>

        {/* =====================================================
            BAS DE PAGE — copyright + signature de marque
            ===================================================== */}
        <div className="mt-12 flex flex-col gap-3 border-t border-[#1a1a1a]/10 pt-6 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
          <div className="min-w-0">
            <p className="text-[13px] font-medium text-[#1a1a1a]/55">
              © {new Date().getFullYear()}{" "}
              <strong className="font-semibold text-[#1a1a1a]">
                <BrandNameText name={name} />
              </strong>
              . Tous droits réservés.
            </p>
            <Link
              href="/mentions-legales"
              className="mt-1.5 inline-flex items-center text-[13px] font-medium text-[#1a1a1a]/55 underline decoration-[#1a1a1a]/20 underline-offset-4 transition-colors duration-200 hover:text-[#1a1a1a] hover:decoration-[#1a1a1a]/50"
            >
              Mentions légales
            </Link>
          </div>
          <p className="text-[13px] font-medium tracking-[0.005em] text-[#1a1a1a]/60">
            <BrandSignatureLine />
          </p>
        </div>
      </div>
    </footer>
  );
}
