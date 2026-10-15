"use client";

import {
  MapPin,
  Phone,
  Mail,
  Clock,
  ShieldCheck,
  Sparkles,
  CheckCircle2,
} from "lucide-react";
import Link from "next/link";
import { useI18n } from "@/components/site/i18n-provider";
import { WhatsAppQr } from "@/components/site/whatsapp-qr";
import { WhatsAppGlyph } from "@/components/site/whatsapp-glyph";
import { BrandLockup } from "@/components/ui/brand-lockup";
import { BrandSignatureLine } from "@/components/ui/brand-signature";
import { BrandNameText } from "@/components/ui/brand-name";
import { OFFICIAL_BRAND_NAME, normalizeBrandName } from "@/lib/brand";
import type { Agency } from "@/lib/types";

const SITE_NAME = OFFICIAL_BRAND_NAME;
const PHONE = process.env.NEXT_PUBLIC_CONTACT_PHONE || "+212 661 412759";
const EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL || "contact@ahmed-red-cars.ma";
const ADDRESS = "12 Bd Mohammed V, Casablanca";

/**
 * FOOTER — conclusion de l'expérience de marque.
 *
 * Espace équilibré, typographie professionnelle, accents or champagne
 * et micro-animations fluides.
 *
 * DEUX COLONNES SEULEMENT : la marque et les coordonnées. La colonne
 * « Entreprise » (six liens de navigation) a été retirée — elle
 * doublonnait l'en-tête et alourdissait le pied de page sans rien
 * apprendre au visiteur. Les pages qu'elle desservait restent
 * publiées et référencées dans `sitemap.ts`.
 */
export function Footer({ agency }: { agency?: Agency | null }) {
  const { t, locale } = useI18n();
  const phone = agency?.phone?.trim() || PHONE;
  const email = agency?.email?.trim() || EMAIL;
  const address = agency?.address?.trim()
    ? `${agency.address}${agency.city ? `, ${agency.city}` : ""}`
    : ADDRESS;
  const name = normalizeBrandName(agency?.name || SITE_NAME);
  const waClean = phone.replace(/[^0-9]/g, "");

  const isAr = locale === "ar";
  const isEn = locale === "en";

  return (
    <footer className="relative bg-background text-foreground overflow-hidden">
      {/* Filet de sortie : un trait d'or rompu reprend la transition entre les sections */}
      <div className="rule-gold h-px w-full" aria-hidden="true" />

      <div className="mx-auto max-w-7xl px-4 pt-10 pb-28 sm:px-6 sm:pt-12 sm:pb-16 lg:px-8 lg:pt-13 xl:px-10 2xl:max-w-[90rem] 2xl:px-12">
        <div className="grid grid-cols-1 gap-9 md:grid-cols-2 lg:grid-cols-12 lg:gap-10">
          {/* ——— COLONNE 1 : MARQUE & PRÉSENTATION LUXE (7 colonnes) ——— */}
          <div className="min-w-0 md:col-span-2 lg:col-span-7">
            <BrandLockup name={name} variant="plaque" priority={false} />

            {/* Badge de titre sobre : un filet et un point fixes, sans
                effet décoratif concurrent avec la signature de marque. */}
            <div className="mt-4.5 inline-flex items-center gap-2 rounded-full border border-gold/45 bg-background px-3.5 py-1.5 transition-colors duration-300 hover:border-gold/70">
              <span className="h-2 w-2 shrink-0 rounded-full bg-gold-deep" />
              <span className="font-sans text-[11.5px] font-bold uppercase tracking-[0.16em] text-ink">
                {isAr ? "تأجير سيارات فاخرة بالمغرب" : isEn ? "Premium car rental in Morocco" : "Location de voitures premium au Maroc"}
              </span>
            </div>

            {/* Texte professionnel avec hiérarchie en gras et nuances travaillées */}
            <p className="mt-4 max-w-lg text-[13.5px] font-normal leading-relaxed text-foreground-soft sm:text-[14px]">
              {isAr ? (
                <>
                  <strong className="font-bold text-foreground"><BrandNameText name="Ahmed Red Cars" /></strong> خياركم الأول للتميز في تأجير السيارات الفاخرة في <strong className="font-bold text-foreground">المغرب</strong>. تجربة حصرية تجمع بين <span className="font-semibold text-ink">الأسطول الحديث</span> والخدمة الراقية، مع تسليم فوري في الدار البيضاء والرباط ومطارات المملكة.
                </>
              ) : isEn ? (
                <>
                  <strong className="font-bold text-foreground"><BrandNameText name="Ahmed Red Cars" /></strong> brings you the very best of car rental in <strong className="font-bold text-foreground">Morocco</strong>. Enjoy a <span className="font-semibold text-ink">recent, well-kept fleet</span>, instant booking with no middleman, <strong className="font-semibold text-foreground">complete price transparency</strong> and a personal welcome in Casablanca, Rabat and the Kingdom&apos;s main airports.
                </>
              ) : (
                <>
                  <strong className="font-bold text-foreground"><BrandNameText name="Ahmed Red Cars" /></strong> vous garantit l&apos;excellence de la location automobile au <strong className="font-bold text-foreground">Maroc</strong>. Profitez d&apos;une <span className="font-semibold text-ink">flotte récente et soignée</span>, d&apos;une réservation instantanée sans intermédiaire, d&apos;une <strong className="font-semibold text-foreground">transparence tarifaire absolue</strong> et d&apos;un accueil personnalisé à Casablanca, Rabat et dans les principaux aéroports du Royaume.
                </>
              )}
            </p>

            {/* Points d'engagement avec touches or champagne */}
            <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className="flex items-center gap-2 text-[12px] font-semibold text-foreground">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gold-soft text-ink ring-1 ring-gold/30">
                  <ShieldCheck className="h-3 w-3" strokeWidth={2.2} />
                </span>
                {isAr ? "عقود واضحة وضمان محدد مسبقًا" : isEn ? "Clear contract, deposit stated upfront" : "Contrat clair, caution indiquée à l'avance"}
              </div>
              <div className="flex items-center gap-2 text-[12px] font-semibold text-foreground">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gold-soft text-ink ring-1 ring-gold/30">
                  <Sparkles className="h-3 w-3" strokeWidth={2.2} />
                </span>
                {isAr ? "تسليم VIP للمطار والفنادق" : isEn ? "VIP airport & hotel delivery" : "Livraison VIP aéroport & hôtel"}
              </div>
              <div className="flex items-center gap-2 text-[12px] font-semibold text-foreground">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gold-soft text-ink ring-1 ring-gold/30">
                  <CheckCircle2 className="h-3 w-3" strokeWidth={2.2} />
                </span>
                {isAr ? "الأسعار شاملة الضريبة (TVA 20%)" : isEn ? "Prices incl. VAT (20% VAT included)" : "Prix TTC (TVA 20 % incluse)"}
              </div>
              <div className="flex items-center gap-2 text-[12px] font-semibold text-foreground">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gold-soft text-ink ring-1 ring-gold/30">
                  <Clock className="h-3 w-3" strokeWidth={2.2} />
                </span>
                {isAr ? "خدمة ومساعدة 7/7 أيام" : isEn ? "Assistance & concierge 7 days a week" : "Assistance & conciergerie 7j/7"}
              </div>
            </div>

            {/* Carte interactive Conciergerie WhatsApp */}
            <div className="mt-6 flex flex-wrap items-center gap-4 rounded-2xl border border-border/80 bg-surface-muted/30 p-3.5 transition-all duration-300 hover:border-gold/50 hover:bg-white hover:shadow-[0_10px_28px_-12px_rgba(201,164,76,0.3)]">
              <div className="shrink-0 rounded-xl bg-white p-1.5 shadow-xs ring-1 ring-border">
                <WhatsAppQr size={64} phone={phone} showHint={false} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[12.5px] font-bold text-foreground">
                  {isAr ? "خدمة العملاء والكونسيرج" : isEn ? "WhatsApp concierge" : "Conciergerie WhatsApp"}
                </p>
                <p className="mt-0.5 text-[11px] font-medium text-foreground-faint">
                  {isAr ? "مسح الرمز أو محادثة مباشرة عبر واتساب" : isEn ? "Scan the QR code or message us directly" : "Scannez le QR code ou écrivez-nous directement"}
                </p>
                <a
                  href={`https://wa.me/${waClean}?text=${encodeURIComponent(t.common.whatsappMsg)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex items-center gap-1.5 text-[12px] font-bold text-ok transition-all duration-200 hover:translate-x-0.5 hover:text-ok/80"
                >
                  <WhatsAppGlyph className="h-3.5 w-3.5" />
                  {isAr ? "بدء المحادثة على واتساب ←" : isEn ? "Chat on WhatsApp →" : "Discuter sur WhatsApp →"}
                </a>
              </div>
            </div>
          </div>

          {/* ——— COLONNE 2 : COORDONNÉES & HORAIRES (5 colonnes) ———
              Deux rangs de deux cartes sur tablette, une seule file sur
              grand écran : la colonne reste courte, jamais un vide. */}
          <div className="min-w-0 md:col-span-2 lg:col-span-5">
            <h3 className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-foreground">
              <span className="h-1.5 w-1.5 rounded-full bg-ink" aria-hidden="true" />
              {t.contact.coordinates}
            </h3>

            <ul className="mt-4 grid grid-cols-1 gap-2.5 text-[13px] md:grid-cols-2 lg:grid-cols-1">
              {/* Adresse */}
              <li>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-start gap-3 rounded-xl border border-border/70 bg-surface-muted/20 p-2.5 transition-all duration-200 hover:border-gold/50 hover:bg-white hover:shadow-xs"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gold/30 bg-gold-soft/70 text-ink transition-transform duration-200 group-hover:scale-105">
                    <MapPin className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-foreground-faint">
                      {isAr ? "المقر الرئيسي" : isEn ? "Main agency" : "Agence principale"}
                    </p>
                    <p className="font-semibold leading-snug text-foreground transition-colors duration-200 group-hover:text-ink">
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
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gold/30 bg-gold-soft/70 text-ink transition-transform duration-200 group-hover:scale-105">
                    <Phone className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-foreground-faint">
                      {isAr ? "الهاتف والحجوزات" : isEn ? "Direct bookings" : "Réservations directes"}
                    </p>
                    <p dir="ltr" className="font-bold tabular-nums text-foreground transition-colors duration-200 group-hover:text-ink">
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
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gold/30 bg-gold-soft/70 text-ink transition-transform duration-200 group-hover:scale-105">
                    <Mail className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-foreground-faint">
                      {isAr ? "البريد الإلكتروني" : isEn ? "Email" : "Courriel"}
                    </p>
                    <p className="break-all font-semibold text-foreground transition-colors duration-200 group-hover:text-ink">
                      {email}
                    </p>
                  </div>
                </a>
              </li>

              {/* Horaires avec statut live */}
              <li>
                <div className="flex items-start gap-3 rounded-xl border border-border/70 bg-surface-muted/20 p-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gold/30 bg-gold-soft/70 text-ink">
                    <Clock className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-ok animate-pulse" aria-hidden="true" />
                      <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-ok">
                        {isAr ? "خدمة نشطة 7/7" : isEn ? "Service open 7 days a week" : "Service actif 7j/7"}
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

        {/* ——— BAS DE PAGE ———
            Deux mentions, une seule ligne sur grand écran : la mention de
            droits à gauche, la SIGNATURE DE MARQUE à droite — exactement la
            ligne qui signe le titre de la section « Signature » sur la page
            d'accueil : le nom au rouge de la charte (`--color-red`), la
            devise, dans l'encre de la ligne. C'est elle qui ferme la page,
            comme une signature ferme un document.

            Sous la mention de droits : le lien discret « Mentions légales »
            (page /mentions-legales), accessible sur mobile, tablette et
            desktop — visible mais jamais dominant. Les identifiants légaux
            (ICE, IF, RC, patente) ne sont pas imprimés ici ; ils restent
            disponibles dans les paramètres de l'agence et sur les documents
            contractuels. */}
        <div className="mt-10 flex flex-col gap-3 border-t border-border pt-6 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
          <div className="min-w-0">
            <p className="text-[12px] font-medium text-foreground-faint">
              © {new Date().getFullYear()} <strong className="font-semibold text-foreground"><BrandNameText name={name} /></strong>. {t.common.allRights}
            </p>
            <Link
              href="/mentions-legales"
              className="mt-1.5 inline-flex items-center text-[11.5px] font-semibold text-foreground-faint underline decoration-border-strong underline-offset-4 transition-colors duration-200 hover:text-ink hover:decoration-ink/45"
            >
              {isAr ? "الإشعارات القانونية" : isEn ? "Legal notice" : "Mentions légales"}
            </Link>
          </div>
          <p className="text-[12.5px] font-medium tracking-[0.005em] text-foreground-soft">
            <BrandSignatureLine />
          </p>
        </div>
      </div>
    </footer>
  );
}
