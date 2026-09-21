"use client";

import Link from "next/link";
import {
  MapPin,
  Phone,
  Mail,
  Clock,
  ArrowUpRight,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
} from "lucide-react";
import { useI18n } from "@/components/site/i18n-provider";
import { WhatsAppQr } from "@/components/site/whatsapp-qr";
import { WhatsAppGlyph } from "@/components/site/whatsapp-glyph";
import { BrandLockup } from "@/components/ui/brand-lockup";
import type { Agency } from "@/lib/types";

const SITE_NAME = "AHMED-RED-CARS";
const PHONE = process.env.NEXT_PUBLIC_CONTACT_PHONE || "+212 661 412759";
const EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL || "contact@ahmed-red-cars.ma";
const ADDRESS = "12 Bd Mohammed V, Casablanca";

/**
 * FOOTER — conclusion de l'expérience de marque.
 *
 * Espace équilibré, typographie professionnelle, accents or champagne
 * et micro-animations fluides. Suppression de la colonne redondante
 * « Nos véhicules » et des types/genres.
 */
export function Footer({ agency }: { agency?: Agency | null }) {
  const { t, locale, dir } = useI18n();
  const phone = agency?.phone?.trim() || PHONE;
  const email = agency?.email?.trim() || EMAIL;
  const address = agency?.address?.trim()
    ? `${agency.address}${agency.city ? `, ${agency.city}` : ""}`
    : ADDRESS;
  const name = agency?.name || SITE_NAME;
  const waClean = phone.replace(/[^0-9]/g, "");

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

  const isAr = locale === "ar";

  return (
    <footer className="relative bg-background text-foreground overflow-hidden">
      {/* Filet de sortie : un trait d'or rompu reprend la transition entre les sections */}
      <div className="rule-gold h-px w-full" aria-hidden="true" />

      <div className="mx-auto max-w-7xl px-4 pb-28 pt-12 sm:px-6 sm:pb-16 sm:pt-14 lg:px-8 lg:pt-16">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12 lg:gap-12">
          {/* ——— COLONNE 1 : MARQUE & PRÉSENTATION LUXE (5 colonnes) ——— */}
          <div className="min-w-0 md:col-span-2 lg:col-span-5">
            <BrandLockup name={name} variant="plaque" priority={false} />

            {/* Badge de titre avec animation et éclat or champagne */}
            <div className="mt-4.5 inline-flex items-center gap-2 rounded-full border border-gold/45 bg-gradient-to-r from-gold-soft via-warm-white to-gold-soft/60 px-3.5 py-1.5 shadow-[0_2px_10px_-3px_rgba(201,164,76,0.25)] transition-transform duration-300 hover:scale-[1.02]">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-gold opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-gold-deep" />
              </span>
              <span className="font-display text-[11.5px] font-bold uppercase tracking-[0.16em] text-gold-deep">
                {isAr ? "تأجير سيارات فاخرة بالمغرب" : "Location de voitures premium au Maroc"}
              </span>
            </div>

            {/* Texte professionnel avec hiérarchie en gras et nuances travaillées */}
            <p className="mt-4 max-w-lg text-[13.5px] font-normal leading-relaxed text-foreground-soft sm:text-[14px]">
              {isAr ? (
                <>
                  <strong className="font-bold text-foreground">AHMED-RED-CARS</strong> خياركم الأول للتميز في تأجير السيارات الفاخرة في <strong className="font-bold text-foreground">المغرب</strong>. تجربة حصرية تجمع بين <span className="font-semibold text-red-deep">الأسطول الحديث</span> والخدمة الراقية، مع تسليم فوري في الدار البيضاء والرباط ومطارات المملكة.
                </>
              ) : (
                <>
                  <strong className="font-bold text-foreground">AHMED-RED-CARS</strong> vous garantit l&apos;excellence de la location automobile au <strong className="font-bold text-foreground">Maroc</strong>. Profitez d&apos;une <span className="font-semibold text-red-deep">flotte récente et soignée</span>, d&apos;une réservation instantanée sans intermédiaire, d&apos;une <strong className="font-semibold text-foreground">transparence tarifaire absolue</strong> et d&apos;un accueil personnalisé à Casablanca, Rabat et dans les principaux aéroports du Royaume.
                </>
              )}
            </p>

            {/* Points d'engagement avec touches or champagne */}
            <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className="flex items-center gap-2 text-[12px] font-semibold text-foreground">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gold-soft text-gold-deep ring-1 ring-gold/30">
                  <ShieldCheck className="h-3 w-3" strokeWidth={2.2} />
                </span>
                {isAr ? "تأمين شامل وعقود واضحة" : "Assurance tous risques incluse"}
              </div>
              <div className="flex items-center gap-2 text-[12px] font-semibold text-foreground">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gold-soft text-gold-deep ring-1 ring-gold/30">
                  <Sparkles className="h-3 w-3" strokeWidth={2.2} />
                </span>
                {isAr ? "تسليم VIP للمطار والفنادق" : "Livraison VIP aéroport & hôtel"}
              </div>
              <div className="flex items-center gap-2 text-[12px] font-semibold text-foreground">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gold-soft text-gold-deep ring-1 ring-gold/30">
                  <CheckCircle2 className="h-3 w-3" strokeWidth={2.2} />
                </span>
                {isAr ? "أسعار واضحة بدون رسوم خفية" : "0 frais cachés · TVA 20% détaillée"}
              </div>
              <div className="flex items-center gap-2 text-[12px] font-semibold text-foreground">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gold-soft text-gold-deep ring-1 ring-gold/30">
                  <Clock className="h-3 w-3" strokeWidth={2.2} />
                </span>
                {isAr ? "خدمة ومساعدة 7/7 أيام" : "Assistance & conciergerie 7j/7"}
              </div>
            </div>

            {/* Carte interactive Conciergerie WhatsApp */}
            <div className="mt-6 flex flex-wrap items-center gap-4 rounded-2xl border border-border/80 bg-surface-muted/30 p-3.5 transition-all duration-300 hover:border-gold/50 hover:bg-white hover:shadow-[0_10px_28px_-12px_rgba(201,164,76,0.3)]">
              <div className="shrink-0 rounded-xl bg-white p-1.5 shadow-xs ring-1 ring-border">
                <WhatsAppQr size={64} phone={phone} showHint={false} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[12.5px] font-bold text-foreground">
                  {isAr ? "خدمة العملاء والكونسيرج" : "Conciergerie WhatsApp"}
                </p>
                <p className="mt-0.5 text-[11px] font-medium text-foreground-faint">
                  {isAr ? "مسح الرمز أو محادثة مباشرة عبر واتساب" : "Scannez le QR code ou écrivez-nous directement"}
                </p>
                <a
                  href={`https://wa.me/${waClean}?text=${encodeURIComponent(t.common.whatsappMsg)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex items-center gap-1.5 text-[12px] font-bold text-ok transition-all duration-200 hover:translate-x-0.5 hover:text-ok/80"
                >
                  <WhatsAppGlyph className="h-3.5 w-3.5" />
                  {isAr ? "بدء المحادثة على واتساب ←" : "Discuter sur WhatsApp →"}
                </a>
              </div>
            </div>
          </div>

          {/* ——— COLONNE 2 : SOCIÉTÉ & NAVIGATION (3 colonnes) ——— */}
          <div className="min-w-0 lg:col-span-3">
            <h3 className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-foreground">
              <span className="h-1.5 w-1.5 rounded-full bg-gold" aria-hidden="true" />
              {t.common.company}
            </h3>

            <ul className="mt-4 space-y-1">
              {companyLinks.map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    className="group flex items-center justify-between rounded-lg px-2.5 py-2 text-[13.5px] font-semibold text-foreground-soft transition-all duration-200 hover:bg-gold-soft/40 hover:text-red-deep hover:translate-x-1"
                  >
                    <span>{l.label}</span>
                    <ArrowUpRight
                      className="h-3.5 w-3.5 text-gold opacity-0 transition-all duration-200 group-hover:opacity-100 group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* ——— COLONNE 3 : COORDONNÉES & HORAIRES (4 colonnes) ——— */}
          <div className="min-w-0 lg:col-span-4">
            <h3 className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-foreground">
              <span className="h-1.5 w-1.5 rounded-full bg-red-true" aria-hidden="true" />
              {t.contact.coordinates}
            </h3>

            <ul className="mt-4 space-y-2.5 text-[13px]">
              {/* Adresse */}
              <li>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-start gap-3 rounded-xl border border-border/70 bg-surface-muted/20 p-2.5 transition-all duration-200 hover:border-gold/50 hover:bg-white hover:shadow-xs"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gold/30 bg-gold-soft/70 text-gold-deep transition-transform duration-200 group-hover:scale-105">
                    <MapPin className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-foreground-faint">
                      {isAr ? "المقر الرئيسي" : "Agence principale"}
                    </p>
                    <p className="font-semibold leading-snug text-foreground transition-colors duration-200 group-hover:text-red-deep">
                      {address}
                    </p>
                  </div>
                </a>
              </li>

              {/* Téléphone */}
              <li>
                <a
                  href={`tel:${phone}`}
                  className="group flex items-start gap-3 rounded-xl border border-border/70 bg-surface-muted/20 p-2.5 transition-all duration-200 hover:border-gold/50 hover:bg-white hover:shadow-xs"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gold/30 bg-gold-soft/70 text-gold-deep transition-transform duration-200 group-hover:scale-105">
                    <Phone className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-foreground-faint">
                      {isAr ? "الهاتف والحجوزات" : "Réservations directes"}
                    </p>
                    <p dir="ltr" className="font-bold tabular-nums text-foreground transition-colors duration-200 group-hover:text-red-deep">
                      {phone}
                    </p>
                  </div>
                </a>
              </li>

              {/* E-mail */}
              <li>
                <a
                  href={`mailto:${email}`}
                  className="group flex items-start gap-3 rounded-xl border border-border/70 bg-surface-muted/20 p-2.5 transition-all duration-200 hover:border-gold/50 hover:bg-white hover:shadow-xs"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gold/30 bg-gold-soft/70 text-gold-deep transition-transform duration-200 group-hover:scale-105">
                    <Mail className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-foreground-faint">
                      {isAr ? "البريد الإلكتروني" : "Courriel"}
                    </p>
                    <p className="break-all font-semibold text-foreground transition-colors duration-200 group-hover:text-red-deep">
                      {email}
                    </p>
                  </div>
                </a>
              </li>

              {/* Horaires avec statut live */}
              <li>
                <div className="flex items-start gap-3 rounded-xl border border-border/70 bg-surface-muted/20 p-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gold/30 bg-gold-soft/70 text-gold-deep">
                    <Clock className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-ok animate-pulse" aria-hidden="true" />
                      <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ok">
                        {isAr ? "خدمة نشطة 7/7" : "Service actif 7j/7"}
                      </p>
                    </div>
                    <p className="font-semibold tabular-nums text-foreground">
                      8h00 – 20h00
                    </p>
                  </div>
                </div>
              </li>
            </ul>
          </div>
        </div>

        {/* ——— BAS DE PAGE ——— */}
        <div className="mt-12 flex flex-col gap-4 border-t border-border pt-6 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
          <p className="text-[12px] font-medium text-foreground-faint">
            © {new Date().getFullYear()} <strong className="font-semibold text-foreground">{name}</strong>. {t.common.allRights}
          </p>
          {legal.length > 0 && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] font-semibold text-foreground-faint">
              {legal.map((l) => (
                <span
                  key={l.label}
                  dir="ltr"
                  className="inline-flex items-center gap-1 rounded-md border border-border bg-surface px-2 py-0.5 tabular-nums transition-colors duration-200 hover:border-gold/50"
                >
                  <span className="font-bold text-foreground-soft">{l.label} :</span>
                  <span>{l.value}</span>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </footer>
  );
}
