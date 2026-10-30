"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Phone } from "lucide-react";
import { BrandLockup } from "@/components/ui/brand-lockup";
import { WhatsAppGlyph } from "@/components/site/whatsapp-glyph";
import { useI18n } from "@/components/site/i18n-provider";
import { configuredTelNumber, configuredWhatsAppDigits } from "@/lib/contact-links";
import { localizedPath, stripLocale, LOCALES } from "@/lib/i18n-routing";
import type { Locale } from "@/lib/messages";
import type { Agency } from "@/lib/types";
import "@/app/site-chrome.css";

/**
 * EN-TÊTE FIN + MENU PLEIN ÉCRAN
 *
 * Une seule barre, 60 px sur téléphone et 64 px sur ordinateur, posée sur
 * la photo : transparente tant que la page n'a pas défilé, encre pleine
 * ensuite. Rien d'autre ne se cache, ne se replie ni ne réapparaît.
 *
 * · Cinq entrées maximum dans le menu : Flotte · Tarifs · Services ·
 *   Agence · Contact. « Agence » ouvre la page contact sur ses
 *   coordonnées, « Contact » sur son formulaire — deux intentions
 *   distinctes pour une même page.
 * · WhatsApp et le téléphone restent atteignables en un geste : liens
 *   directs dans la barre sur ordinateur, icônes dans la barre sur
 *   téléphone, et dans le menu dans tous les cas.
 * · Langues en texte (FR · AR · EN), pas en drapeaux : un drapeau ne
 *   désigne pas une langue.
 *
 * Mouvement : ouverture en fondu, entrées décalées de 45 ms. Aucune
 * transformation pendant le défilement, aucun effet de verre.
 */
const MENU_ITEMS = [
  { href: "/vehicules", key: "fleet" },
  { href: "/tarifs", key: "pricing" },
  { href: "/services", key: "services" },
  { href: "/contact", key: "agency" },
  { href: "/contact#message", key: "contact" },
] as const;

const LOCALE_LABEL: Record<Locale, string> = { fr: "FR", ar: "AR", en: "EN" };

export function SiteHeader({ agency }: { agency?: Agency | null }) {
  const { t, locale, setLocale } = useI18n();
  const pathname = stripLocale(usePathname());
  const [open, setOpen] = useState(false);
  const [solid, setSolid] = useState(false);

  const panelRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const firstLinkRef = useRef<HTMLAnchorElement>(null);

  const phone =
    agency?.phone?.trim() || process.env.NEXT_PUBLIC_CONTACT_PHONE?.trim() || "";
  const telNumber = configuredTelNumber(phone);
  const phoneHref = telNumber ? `tel:${telNumber}` : null;
  const waDigits = configuredWhatsAppDigits(
    process.env.NEXT_PUBLIC_WHATSAPP?.trim() || phone,
  );
  const whatsappHref = waDigits
    ? `https://wa.me/${waDigits}?text=${encodeURIComponent(t.common.whatsappMsg)}`
    : null;

  /* La barre prend son encre dès 8 px de défilement ; avant, elle laisse
     la photo du hero respirer. Sur les pages sans hero, elle est solide. */
  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  /* Fermeture à la navigation. */
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  /* Ouverture : verrou de défilement, focus sur la première entrée,
     fermeture par Échap, focus rendu au bouton. */
  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const id = window.setTimeout(() => firstLinkRef.current?.focus(), 120);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        toggleRef.current?.focus();
        return;
      }
      if (event.key !== "Tab" || !panelRef.current) return;
      const focusable = panelRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled])',
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(id);
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  const changeLocale = useCallback(
    (next: Locale) => {
      if (next !== locale) setLocale(next);
    },
    [locale, setLocale],
  );

  const isActive = (href: string) =>
    href !== "/" && pathname.startsWith(stripLocale(href.split("#")[0]));

  const langButtons = (
    <div className="ahd__lang" role="group" aria-label={t.chrome.language}>
      {LOCALES.map((code) => (
        <button
          key={code}
          type="button"
          className="ahd__lang-btn"
          aria-current={code === locale}
          aria-label={t.chrome.languageNames[code]}
          onClick={() => changeLocale(code)}
        >
          {LOCALE_LABEL[code]}
        </button>
      ))}
    </div>
  );

  return (
    <>
      <header className="ahd" data-solid={solid || pathname !== "/"}>
        <div className="ahd__bar">
          <BrandLockup variant="bare" priority labelAsText={false} className="ahd__brand" />

          <nav className="ahd__nav" aria-label={t.chrome.navLabel}>
            {MENU_ITEMS.slice(0, 4).map((item) => (
              <Link
                key={item.key}
                href={localizedPath(item.href, locale)}
                className="ahd__nav-link"
                aria-current={isActive(item.href) ? "page" : undefined}
              >
                {t.chrome.nav[item.key]}
              </Link>
            ))}
          </nav>

          <div className="ahd__tools">
            {langButtons}

            {phoneHref ? (
              <a
                className="ahd__action ahd__action--label"
                href={phoneHref}
                aria-label={t.chrome.call}
              >
                <Phone size={16} strokeWidth={1.8} aria-hidden="true" />
                <span className="ahd-menu__phone">{phone}</span>
              </a>
            ) : null}

            {phoneHref ? (
              <a
                className="ahd__action ahd__action--icon"
                href={phoneHref}
                aria-label={t.chrome.call}
              >
                <Phone size={17} strokeWidth={1.8} aria-hidden="true" />
              </a>
            ) : null}

            {whatsappHref ? (
              <a
                className="ahd__action ahd__action--icon"
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={t.chrome.whatsapp}
              >
                <WhatsAppGlyph className="size-[17px]" />
              </a>
            ) : null}

            <Link href={localizedPath("/vehicules", locale)} className="ahd__book">
              {t.chrome.book}
            </Link>

            <button
              ref={toggleRef}
              type="button"
              className="ahd__menu-btn"
              aria-expanded={open}
              aria-controls="ahd-menu"
              onClick={() => setOpen((value) => !value)}
            >
              <span>{open ? t.chrome.close : t.chrome.menu}</span>
              <span className="ahd__bars" aria-hidden="true">
                <i />
                <i />
              </span>
            </button>
          </div>
        </div>
      </header>

      <div
        id="ahd-menu"
        ref={panelRef}
        className="ahd-menu"
        data-open={open}
        role="dialog"
        aria-modal={open || undefined}
        aria-label={t.chrome.navLabel}
        aria-hidden={!open}
      >
        <div className="ahd-menu__inner">
          <nav>
            <ul className="ahd-menu__list">
              {MENU_ITEMS.map((item, index) => (
                <li key={item.key}>
                  <Link
                    ref={index === 0 ? firstLinkRef : undefined}
                    href={localizedPath(item.href, locale)}
                    className="ahd-menu__link"
                    style={{ "--i": index } as React.CSSProperties}
                    tabIndex={open ? 0 : -1}
                    onClick={() => setOpen(false)}
                  >
                    {t.chrome.nav[item.key]}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="ahd-menu__aside">
            <p className="ahd-menu__label">{t.chrome.contactUs}</p>

            <div className="ahd-menu__contact">
              {phoneHref ? (
                <a href={phoneHref}>
                  <Phone size={16} strokeWidth={1.8} aria-hidden="true" />
                  <span className="ahd-menu__phone">{phone}</span>
                </a>
              ) : null}
              {whatsappHref ? (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  tabIndex={open ? 0 : -1}
                >
                  <WhatsAppGlyph className="size-4" />
                  <span>{t.chrome.whatsapp}</span>
                </a>
              ) : null}
            </div>

            {agency?.address ? (
              <p className="ahd-menu__address">
                {agency.address}
                {agency.city ? `, ${agency.city}` : ""}
              </p>
            ) : null}

            <div className="ahd-menu__langs" role="group" aria-label={t.chrome.language}>
              {LOCALES.map((code) => (
                <button
                  key={code}
                  type="button"
                  className="aft__lang-btn"
                  aria-current={code === locale}
                  aria-label={t.chrome.languageNames[code]}
                  tabIndex={open ? 0 : -1}
                  onClick={() => changeLocale(code)}
                >
                  {LOCALE_LABEL[code]}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
