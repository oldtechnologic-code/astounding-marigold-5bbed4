"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useI18n } from "@/components/site/i18n-provider";
import { FooterBrand } from "@/components/site/footer-brand";
import { OFFICIAL_BRAND_NAME } from "@/lib/brand";
import type { Agency } from "@/lib/types";

const PHONE = process.env.NEXT_PUBLIC_CONTACT_PHONE || "+212 661 412759";

export function Footer({ agency }: { agency?: Agency | null }) {
  const { t } = useI18n();
  const footerRef = useRef<HTMLElement>(null);
  const [inView, setInView] = useState(false);

  const phone = agency?.phone?.trim() || PHONE;
  const digits = phone.replace(/[^0-9]/g, "");
  const waHref = `https://wa.me/${digits}?text=${encodeURIComponent(t.common.whatsappMsg)}`;
  const year = new Date().getFullYear();

  // La signature apparaît une seule fois à l'entrée du footer.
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
      links: [
        { label: t.nav.fleet, href: "/vehicules" },
        { label: t.nav.services, href: "/services" },
        { label: t.nav.pro, href: "/#pro" },
        { label: t.nav.about, href: "/a-propos" },
        { label: t.nav.contact, href: "/contact" },
      ],
    },
    {
      key: "services",
      title: t.footer.servicesTitle,
      links: [
        { label: t.footer.serviceAirport, href: "/services" },
        { label: t.footer.serviceAssistance, href: "/services" },
        { label: t.footer.serviceConcierge, href: waHref, external: true },
      ],
    },
    {
      key: "cities",
      title: t.footer.citiesTitle,
      links: [
        { label: "Casablanca", href: "/#reservation" },
        { label: "Rabat", href: "/#reservation" },
        { label: t.footer.cityAirports, href: "/#reservation" },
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
    <footer ref={footerRef} data-site-footer="" className={`arcf${inView ? " arcf--inview" : ""}`}>
      <div className="arcf__inner">
        <div className="arcf__layout">
          <div className="arcf__links">{groups.slice(0, 3).map(renderGroup)}</div>

          <div className="arcf__aside">
            {renderGroup(groups[3])}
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
              © {year} {OFFICIAL_BRAND_NAME}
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
