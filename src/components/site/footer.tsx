"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/components/site/i18n-provider";
import { FooterBrand } from "@/components/site/footer-brand";
import { OFFICIAL_BRAND_NAME, normalizeBrandName } from "@/lib/brand";
import type { Agency } from "@/lib/types";

const SITE_NAME = OFFICIAL_BRAND_NAME;
const PHONE = process.env.NEXT_PUBLIC_CONTACT_PHONE || "+212 661 412759";

/**
 * PIED DE PAGE — quatre colonnes de liens, deux pilules, une signature.
 *
 * Le pied de page ne répète plus les coordonnées (adresse, téléphone,
 * e-mail, horaires) : elles vivent dans la section « Coordonnées » qui
 * le précède. Il ne reste que ce qui sert à circuler : la navigation,
 * les services, les villes et le légal — puis les deux seules actions
 * utiles (« Réserver », « WhatsApp ») et le nom de marque, en très
 * grand, qui ferme la page.
 *
 * Tons : fond quasi noir (#141414), texte crème (#EEEEE4), titres de
 * colonnes gris (#8A8A85). Aucun ornement, aucune ombre.
 *
 * Le nom géant (voir `footer-brand.tsx`) apparaît une seule fois, quand
 * le pied de page entre à l'écran : chaque ligne monte de 24 px avec un
 * fondu (700 ms, décalage de 120 ms), désactivé si l'utilisateur demande
 * moins de mouvement.
 */
export function Footer({ agency }: { agency?: Agency | null }) {
  const { t } = useI18n();
  const footerRef = useRef<HTMLElement>(null);
  const [inView, setInView] = useState(false);

  const phone = agency?.phone?.trim() || PHONE;
  const digits = phone.replace(/[^0-9]/g, "");
  const name = normalizeBrandName(agency?.name || SITE_NAME);
  const waHref = `https://wa.me/${digits}?text=${encodeURIComponent(t.common.whatsappMsg)}`;
  const year = new Date().getFullYear();

  // Une seule apparition : l'observateur se débranche dès que le pied de
  // page a été vu. `prefers-reduced-motion` court-circuite l'attente — le
  // nom est affiché d'emblée (la CSS coupe aussi toute transition).
  useEffect(() => {
    const el = footerRef.current;
    if (!el) return;
    if (
      typeof IntersectionObserver === "undefined" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const groups = [
    {
      key: "navigation",
      title: t.footer.navTitle,
      legal: false,
      links: [
        { label: t.nav.home, href: "/" },
        { label: t.nav.fleet, href: "/vehicules" },
        { label: t.process.eyebrow, href: "/#comment-ca-marche" },
        { label: t.nav.contact, href: "/contact" },
      ],
    },
    {
      key: "services",
      title: t.footer.servicesTitle,
      legal: false,
      links: [
        { label: t.footer.serviceAirport, href: "/services" },
        { label: t.footer.serviceAssistance, href: "/services" },
        { label: t.footer.serviceConcierge, href: waHref, external: true },
      ],
    },
    {
      key: "cities",
      title: t.footer.citiesTitle,
      legal: false,
      links: [
        { label: "Casablanca", href: "/#reservation" },
        { label: "Rabat", href: "/#reservation" },
        { label: t.footer.cityAirports, href: "/#reservation" },
      ],
    },
    {
      key: "legal",
      title: t.footer.legalTitle,
      legal: true,
      links: [
        { label: t.footer.legalNotice, href: "/mentions-legales" },
        // Les deux ancres existent dans la page Mentions légales
        // (`LegalSection id="donnees"` / `id="cookies"`).
        { label: t.footer.legalPrivacy, href: "/mentions-legales#donnees" },
        { label: t.footer.legalCookies, href: "/mentions-legales#cookies" },
      ],
    },
  ];

  return (
    <footer
      ref={footerRef}
      data-site-footer=""
      className={`arcf${inView ? " arcf--inview" : ""}`}
    >
      <div className="arcf__inner">
        <div className="arcf__layout">
          <nav className="arcf__links" aria-label={t.footer.navAria}>
            {groups.map((group) => (
              <section
                key={group.key}
                className={`arcf__group${group.legal ? " arcf__group--legal" : ""}`}
                aria-labelledby={`arcf-title-${group.key}`}
              >
                <h2 id={`arcf-title-${group.key}`} className="arcf__title">
                  {group.title}
                </h2>
                <ul className="arcf__list">
                  {group.links.map((link) =>
                    link.external ? (
                      <li key={link.label}>
                        <a
                          href={link.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="arcf__link"
                        >
                          {link.label}
                        </a>
                      </li>
                    ) : (
                      <li key={link.label}>
                        <Link href={link.href} className="arcf__link">
                          {link.label}
                        </Link>
                      </li>
                    ),
                  )}
                </ul>
              </section>
            ))}
          </nav>

          <div className="arcf__aside">
            <div className="arcf__actions">
              <Link href="/#reservation" className="arcf__pill arcf__pill--solid">
                {t.footer.bookCta}
              </Link>
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="arcf__pill arcf__pill--outline"
              >
                {t.footer.whatsappCta}
              </a>
            </div>

            <p className="arcf__copy">
              © {year} {name}
            </p>
          </div>
        </div>

        <div className="arcf__brand-wrap">
          <FooterBrand />
        </div>
      </div>
    </footer>
  );
}
