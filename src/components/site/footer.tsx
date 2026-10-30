"use client";

import Link from "next/link";
import { useI18n } from "@/components/site/i18n-provider";
import { CHAUFFEUR_SLUGS, chauffeurCopy } from "@/data/chauffeur";
import { airportTranslations } from "@/data/airports";
import { localizedPath } from "@/lib/i18n-routing";
import { configuredWhatsAppDigits } from "@/lib/contact-links";
import { BrandLockup } from "@/components/ui/brand-lockup";
import { OFFICIAL_BRAND_NAME } from "@/lib/brand";
import type { Agency } from "@/lib/types";

export function Footer({ agency }: { agency?: Agency | null }) {
  const { t, locale } = useI18n();

  const phone = agency?.phone?.trim()
    || process.env.NEXT_PUBLIC_CONTACT_PHONE?.trim()
    || process.env.NEXT_PUBLIC_WHATSAPP?.trim()
    || "";
  const digits = configuredWhatsAppDigits(process.env.NEXT_PUBLIC_WHATSAPP?.trim() || phone);
  const waHref = digits
    ? `https://wa.me/${digits}?text=${encodeURIComponent(t.common.whatsappMsg)}`
    : null;
  const year = new Date().getFullYear();

  const groups = [
    {
      key: "navigation",
      title: t.footer.navTitle,
      links: [
        { label: t.nav.fleet, href: "/vehicules" },
        { label: t.nav.services, href: "/services" },
        {
          label: chauffeurCopy[locale].nav,
          href: localizedPath(CHAUFFEUR_SLUGS[locale], locale),
        },
        { label: t.nav.pro, href: "/#pro" },
        { label: t.nav.about, href: "/a-propos" },
        { label: t.nav.contact, href: "/contact" },
      ],
    },
    {
      key: "services",
      title: t.footer.servicesTitle,
      links: [
        { label: airportTranslations[locale].nav, href: localizedPath("/aeroport", locale) },
        { label: chauffeurCopy[locale].nav, href: localizedPath(CHAUFFEUR_SLUGS[locale], locale) },
        { label: t.nav.pro, href: "/#pro" },
      ],
    },
    {
      key: "information",
      title: t.footer.informationTitle,
      links: [
        { label: t.faq.eyebrow, href: "/faq" },
        { label: t.nav.contact, href: "/contact" },
      ],
    },
    {
      key: "legal",
      title: t.footer.legalTitle,
      links: [
        { label: t.footer.legalNotice, href: "/mentions-legales" },
        { label: t.footer.legalPrivacy, href: "/mentions-legales#donnees" },
        { label: t.footer.legalCookies, href: "/mentions-legales#cookies" },
      ],
    },
  ];

  const renderGroup = (group: (typeof groups)[number]) => (
    <nav
      key={group.key}
      className={`arcf__group${group.key === "legal" ? " arcf__group--legal" : ""}`}
      aria-label={group.title}
    >
      <h2 className="arcf__title">{group.title}</h2>
      <ul className="arcf__list">
        {group.links.map((link) => (
          <li key={link.label}>
            {"external" in link && link.external ? (
              <a href={link.href} target="_blank" rel="noopener noreferrer" className="arcf__link">
                {link.label}
              </a>
            ) : (
              <Link href={link.href} className="arcf__link">
                {link.label}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );

  return (
    <footer data-site-footer="" className="arcf">
      <div className="arcf__inner">
        {/* Marque : LE logo de l'en-tête, à taille mesurée (≈ 190 px de
            large). Plus de signature géante en lettres creuses. */}
        <div className="arcf__layout">
          <div className="arcf__brand-col">
            <BrandLockup variant="bare" priority={false} className="arcf__brand" />
          </div>
          <div className="arcf__links">{groups.map(renderGroup)}</div>
        </div>

        {/* Une seule zone d'action : pilule blanche (action principale) +
            pilule à filet blanc (WhatsApp). Filet de séparation au-dessus. */}
        <div className="arcf__actions">
          <Link href="/#reservation" className="arcf__pill arcf__pill--solid">
            {t.footer.bookCta}
          </Link>
          {waHref ? (
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="arcf__pill arcf__pill--outline"
            >
              {t.footer.whatsappCta}
            </a>
          ) : null}
        </div>

        <p className="arcf__copy">
          © {year} {OFFICIAL_BRAND_NAME}
        </p>
      </div>
    </footer>
  );
}
