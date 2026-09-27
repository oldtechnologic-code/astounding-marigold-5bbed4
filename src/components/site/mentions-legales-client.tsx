"use client";

import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Mail,
  MapPin,
  Phone,
  type LucideIcon,
} from "lucide-react";
import { useI18n } from "@/components/site/i18n-provider";
import { PageHeader } from "@/components/site/page-header";
import { normalizeBrandName } from "@/lib/brand";
import type { Agency } from "@/lib/types";

/* Mêmes replis que le pied de page (footer.tsx) : la page légale
   n'affiche jamais une coordonnée différente de celle du reste du site. */
const PHONE = process.env.NEXT_PUBLIC_CONTACT_PHONE || "+212 661 412759";
const EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL || "contact@ahmed-red-cars.ma";
const ADDRESS = "12 Bd Mohammed V, Casablanca";

/** Une ligne d'information légale. `value: null` → marqueur « [À compléter] » :
 *  AUCUNE donnée juridique n'est inventée, tout se renseigne dans
 *  `legal` (lib/messages.ts) ou dans les paramètres de l'agence. */
interface LegalField {
  label: string;
  value: string | null;
  href?: string;
  ltr?: boolean;
}

/** Marqueur d'information non confirmée — pastille bordeaux en pointillés,
 *  clairement identifiable, jamais confondue avec une valeur publiée. */
function ToComplete({ label }: { label: string }) {
  return (
    <span className="inline-flex max-w-full items-center rounded-md border border-dashed border-red/40 bg-red-soft/70 px-2 py-[3px] text-[12px] font-semibold leading-5 text-red-deep">
      {label}
    </span>
  );
}

/** Liste d'informations : une carte « document » à filets, libellé au-dessus
 *  de la valeur sur téléphone, libellé en colonne à partir de la tablette. */
function FieldList({ rows, placeholder }: { rows: LegalField[]; placeholder: string }) {
  return (
    <dl className="panel mt-5 divide-y divide-border">
      {rows.map((row) => (
        <div
          key={row.label}
          className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-baseline sm:gap-6 sm:px-5 sm:py-3.5"
        >
          <dt className="shrink-0 pt-0.5 text-[10.5px] font-bold uppercase tracking-[0.13em] text-foreground-faint sm:w-56 sm:pt-1">
            {row.label}
          </dt>
          <dd className="min-w-0 flex-1 text-[13.5px] font-medium leading-6 text-foreground">
            {row.value === null ? (
              <ToComplete label={placeholder} />
            ) : row.href ? (
              <a
                href={row.href}
                dir={row.ltr ? "ltr" : undefined}
                className="break-words transition-colors duration-200 hover:text-red-deep"
              >
                {row.value}
              </a>
            ) : (
              row.value
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** Une section du document : filet supérieur, short fil signature
 *  bordeaux → champagne, numéro tabulaire au rouge profond, titre sobre.
 *  (Même grammaire que les étapes « Nos engagements » de la page À propos.) */
function LegalSection({
  id,
  number,
  title,
  children,
}: {
  id: string;
  number: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-titre`} className="relative border-t border-border pt-5 sm:pt-6">
      <span
        className="rule-duo absolute -top-px start-0 h-[2px] w-12 rounded-full"
        aria-hidden="true"
      />
      <h2
        id={`${id}-titre`}
        className="arc-block-title flex items-baseline gap-3 text-[17px] text-foreground sm:text-[18px]"
      >
        <span
          className="font-display text-[12.5px] font-extrabold tabular-nums text-red-deep"
          aria-hidden="true"
        >
          {number}
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
}

/** Paragraphe courant : mesure bornée (~65 caractères), interligne
 *  aéré, encre adoucie — le confort de lecture d'un document, la
 *  typographie du site. */
const proseCls =
  "mt-4 max-w-[65ch] text-[13.5px] leading-7 text-foreground-soft sm:text-[14px]";

export function MentionsLegalesClient({ agency }: { agency?: Agency | null }) {
  const { t } = useI18n();

  const phone = agency?.phone?.trim() || PHONE;
  const email = agency?.email?.trim() || EMAIL;
  const address = agency?.address?.trim()
    ? `${agency.address}${agency.city ? `, ${agency.city}` : ""}`
    : ADDRESS;
  const brandName = normalizeBrandName(agency?.name);

  const editorRows: LegalField[] = [
    { label: t.legal.fRaisonSociale, value: null },
    { label: t.legal.fNomCommercial, value: brandName },
    { label: t.legal.fFormeJuridique, value: null },
    { label: t.legal.fAdresseSiege, value: null },
    { label: t.legal.fVille, value: null },
    { label: t.legal.fPays, value: t.legal.country },
    { label: t.legal.fTelephone, value: phone, href: `tel:${phone}`, ltr: true },
    { label: t.legal.fEmail, value: email, href: `mailto:${email}` },
    { label: t.legal.fIf, value: null },
    { label: t.legal.fIce, value: null },
    { label: t.legal.fRc, value: null },
    { label: t.legal.fCnss, value: null },
  ];

  const hostRows: LegalField[] = [
    { label: t.legal.fHost, value: null },
    { label: t.legal.fHostAddress, value: null },
    { label: t.legal.fHostSite, value: null },
  ];

  const contactLinks: {
    key: string;
    icon: LucideIcon;
    label: string;
    href: string;
    ltr?: boolean;
    external?: boolean;
  }[] = [
    { key: "phone", icon: Phone, label: phone, href: `tel:${phone}`, ltr: true },
    { key: "email", icon: Mail, label: email, href: `mailto:${email}` },
    {
      key: "address",
      icon: MapPin,
      label: address,
      href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`,
      external: true,
    },
  ];

  return (
    <>
      {/* En-tête compact de page intérieure — le même bandeau d'encre que
          toutes les pages (flotte, contact, à propos, FAQ) : jamais un hero. */}
      <PageHeader eyebrow={t.legal.eyebrow} title={t.legal.title} description={t.legal.desc} />

      <section className="legal-wash section-y">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          {/* Fil d'Ariane discret — retour à l'accueil sans seconde navigation */}
          <nav
            aria-label={t.legal.breadcrumbA11y}
            className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[12px] font-medium text-foreground-faint"
          >
            <Link href="/" className="transition-colors duration-200 hover:text-red-deep">
              {t.common.home}
            </Link>
            <ChevronRight
              className="rtl-flip h-3.5 w-3.5 shrink-0 opacity-60"
              strokeWidth={2}
              aria-hidden="true"
            />
            <span className="font-semibold text-foreground" aria-current="page">
              {t.legal.title}
            </span>
          </nav>

          <div className="mt-8 space-y-10 sm:mt-10 sm:space-y-12">
            {/* ——— 01 · ÉDITEUR DU SITE ——— */}
            <LegalSection id="editeur" number="01" title={t.legal.editorTitle}>
              <p className={proseCls}>{t.legal.editorDesc}</p>
              <FieldList rows={editorRows} placeholder={t.legal.placeholder} />
            </LegalSection>

            {/* ——— 02 · ACTIVITÉ ——— */}
            <LegalSection id="activite" number="02" title={t.legal.activityTitle}>
              <p className={proseCls}>{t.legal.activityText}</p>
            </LegalSection>

            {/* ——— 03 · DIRECTEUR DE PUBLICATION ——— */}
            <LegalSection id="directeur" number="03" title={t.legal.directorTitle}>
              <p className={proseCls}>
                <strong className="font-semibold text-foreground">{t.legal.directorNameLabel}</strong>{" "}
                <ToComplete label={t.legal.placeholder} />
              </p>
            </LegalSection>

            {/* ——— 04 · HÉBERGEMENT ——— */}
            <LegalSection id="hebergement" number="04" title={t.legal.hostingTitle}>
              <p className={proseCls}>{t.legal.hostingDesc}</p>
              <FieldList rows={hostRows} placeholder={t.legal.placeholder} />
            </LegalSection>

            {/* ——— 05 · PROPRIÉTÉ INTELLECTUELLE ——— */}
            <LegalSection id="propriete" number="05" title={t.legal.ipTitle}>
              <p className={proseCls}>{t.legal.ipText}</p>
            </LegalSection>

            {/* ——— 06 · DONNÉES PERSONNELLES ——— */}
            <LegalSection id="donnees" number="06" title={t.legal.dataTitle}>
              <p className={proseCls}>{t.legal.dataText}</p>
              <ul className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {t.legal.dataPurposes.map((purpose) => (
                  <li
                    key={purpose}
                    className="flex items-start gap-2.5 rounded-xl border border-border/70 bg-surface-muted/30 px-3.5 py-2.5 text-[13px] font-medium leading-6 text-foreground-soft"
                  >
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-red"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                    {purpose}
                  </li>
                ))}
              </ul>
              {/* Lien discret vers la politique de confidentialité — page
                  non publiée à ce jour : marqueur « en préparation »,
                  jamais un lien mort, jamais une politique inventée. */}
              <p className={proseCls}>
                {t.legal.dataOutro}{" "}
                <span className="font-semibold text-foreground-faint underline decoration-border-strong decoration-dashed underline-offset-4">
                  {t.legal.privacyLabel}
                </span>{" "}
                <span className="text-foreground-faint">({t.legal.privacySoon})</span>.
              </p>
            </LegalSection>

            {/* ——— 07 · COOKIES ——— */}
            <LegalSection id="cookies" number="07" title={t.legal.cookiesTitle}>
              <p className={proseCls}>{t.legal.cookiesText}</p>
            </LegalSection>

            {/* ——— 08 · RESPONSABILITÉ ——— */}
            <LegalSection id="responsabilite" number="08" title={t.legal.liabilityTitle}>
              <p className={proseCls}>{t.legal.liabilityText1}</p>
              <p className={proseCls}>{t.legal.liabilityText2}</p>
            </LegalSection>

            {/* ——— 09 · CONTACT ——— */}
            <LegalSection id="contact" number="09" title={t.legal.contactTitle}>
              <div className="panel mt-5 p-4 sm:p-6">
                <p className="arc-block-title text-[16px] text-foreground sm:text-[16.5px]">
                  {t.legal.contactQuestion}
                </p>
                <p className="mt-2 max-w-[60ch] text-[13.5px] leading-7 text-foreground-soft">
                  {t.legal.contactText}
                </p>

                {/* Coordonnées réelles du site — mêmes sources que le pied de page */}
                <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:gap-3">
                  {contactLinks.map((c) => (
                    <a
                      key={c.key}
                      href={c.href}
                      dir={c.ltr ? "ltr" : undefined}
                      {...(c.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                      className="group inline-flex min-h-11 items-center gap-2.5 rounded-xl border border-border/80 bg-surface-muted/40 px-4 py-2.5 text-[13px] font-semibold text-foreground transition-all duration-200 hover:border-gold/50 hover:bg-white hover:shadow-xs"
                    >
                      <c.icon
                        className="h-4 w-4 shrink-0 text-foreground-faint transition-colors duration-200 group-hover:text-gold-deep"
                        strokeWidth={1.9}
                        aria-hidden="true"
                      />
                      <span className="min-w-0 break-words">{c.label}</span>
                    </a>
                  ))}
                </div>

                <div className="mt-6">
                  <Link
                    href="/contact"
                    className="btn-satin inline-flex h-11 select-none items-center justify-center gap-2 rounded-full px-6 text-[13.5px] font-semibold tracking-[-0.01em] text-white ring-1 ring-gold/40 transition-all duration-200 ease-out hover:ring-gold/70 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-red/35 focus-visible:ring-offset-2 focus-visible:ring-offset-background active:scale-[0.985]"
                  >
                    {t.legal.contactCta}
                    <ArrowRight className="rtl-flip h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </LegalSection>
          </div>
        </div>
      </section>
    </>
  );
}
