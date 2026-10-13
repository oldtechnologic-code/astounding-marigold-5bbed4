"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect, useMemo, useRef, type CSSProperties } from "react";
import { Phone, CalendarCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { useI18n } from "@/components/site/i18n-provider";
import { LangSwitcher } from "@/components/site/lang-switcher";
import { Button } from "@/components/ui/button";
import { BrandLockup } from "@/components/ui/brand-lockup";
import { WhatsAppGlyph } from "@/components/site/whatsapp-glyph";
import type { Agency } from "@/lib/types";

const PHONE = process.env.NEXT_PUBLIC_CONTACT_PHONE || "+212 661 412759";

/** Seuil de défilement de l'en-tête mobile : transparent au-dessus, barre flottante au-delà. */
const SCROLL_THRESHOLD = 40;

/**
 * Navbar — la barre de marque.
 *
 * MOBILE D'ABORD. L'en-tête est une lame d'encre permanente : le logo
 * officiel (qui porte du blanc, du rouge et du noir) ne se lit
 * entièrement que sur fond sombre — la barre lui offre donc toujours
 * l'encre, au premier écran comme au défilement. Transparente sur la
 * scène du hero, elle devient une lame d'encre translucide dès que la
 * page défile, avec un filet clair de 1 px en pied.
 *
 * Fonctionnalités inchangées : mêmes liens, même bascule de langue,
 * même verrouillage du défilement à l'ouverture, même fermeture au
 * changement de route. Seule la présentation est réinventée.
 */
export function Navbar({ agency }: { agency?: Agency }) {
  const { t, locale, setLocale } = useI18n();
  const phone = agency?.phone || PHONE;
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const wasOpenRef = useRef(false);

  const NAV_LINKS = useMemo(
    () => [
      { href: "/vehicules", label: t.nav.fleet },
      { href: "/services", label: t.nav.services },
      // Lien B2B : ancre de la section « Solutions Mobilité Pro » de la
      // page d'accueil. Depuis une autre page, Next y ramène ; depuis
      // l'accueil, le navigateur défile en douceur (scroll-behavior).
      { href: "/#pro", label: t.nav.pro },
      { href: "/a-propos", label: t.nav.about },
      { href: "/contact", label: t.nav.contact },
    ],
    [t],
  );

  // Seuil unique (40 px) : un booléen, mis à jour seulement quand il
  // change. Calculé au montage (rechargement en milieu de page), écouteur
  // passif retiré au démontage.
  useEffect(() => {
    const onScroll = () => {
      const next = window.scrollY >= SCROLL_THRESHOLD;
      setScrolled((prev) => (prev === next ? prev : next));
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // Menu ouvert : le contenu derrière ne défile plus.
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  // Échap referme le panneau ; Tab reste piégé dans l'en-tête (barre +
  // panneau, donc bouton fermer inclus) tant que le menu est ouvert.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        return;
      }
      if (e.key !== "Tab" || !headerRef.current) return;
      const focusables = Array.from(
        headerRef.current.querySelectorAll<HTMLElement>("a[href], button:not([disabled])"),
      ).filter((el) => el.getClientRects().length > 0);
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement as HTMLElement | null;
      if (!active || !focusables.includes(active)) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      } else if (e.shiftKey && active === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // Ouverture : le focus entre dans le panneau (premier lien).
  // Fermeture : il revient au bouton hamburger.
  useEffect(() => {
    if (open) {
      wasOpenRef.current = true;
      const raf = requestAnimationFrame(() => {
        headerRef.current
          ?.querySelector<HTMLElement>("#arc-mobile-menu a[href], #arc-mobile-menu button")
          ?.focus();
      });
      return () => cancelAnimationFrame(raf);
    }
    if (wasOpenRef.current) {
      wasOpenRef.current = false;
      toggleRef.current?.focus({ preventScroll: true });
    }
  }, [open]);

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  // Pages claires (confirmation, portail de signature) : lame opaque d'emblée.
  const forceSolid =
    pathname.startsWith("/reservation/confirme") || pathname.startsWith("/signature");

  const solid = scrolled || open || forceSolid;

  // Seul l'accueil pose l'en-tête sur une photo plein écran. Ailleurs, la
  // barre mobile est sombre d'emblée (aucune icône blanche sur fond clair).
  const overHero = pathname === "/";

  return (
    <header
      ref={headerRef}
      className={cn("arc-header fixed inset-x-0 top-0 z-50 pt-safe", scrolled && "is-scrolled")}
      data-bar={solid || !overHero ? "dark" : "clear"}
      /* Au premier écran, la barre offre au logo toute sa place (80 px
         sur téléphone). Dès que la page défile, elle se resserre : la
         lame d'encre reste une lame, jamais un bloc. Purement visuel —
         l'en-tête est `fixed`, donc aucun contenu ne se déplace. */
      data-compact={scrolled && !forceSolid ? "true" : undefined}
    >
      {/* Filet de marque : UNE seule ligne rouge, la signature ARC,
          visible en permanence en haut de l'écran — à l'état transparent
          comme au défilement (l'opacité n'est jamais conditionnée à
          `solid`). L'or reste sur les autres filets du site (pied de
          page, bannières intérieures, panneau mobile) : seul celui-ci,
          collé sous la barre, porte le rouge de signature. */}
      <div className="arc-header__rule h-[2px] w-full rule-brand-night opacity-90" aria-hidden="true" />

      {/* Dégradé d'assise : la barre reste lisible quelle que soit la
          scène qui passe dessous, sans jamais devenir un aplat. */}
      <div
        aria-hidden="true"
        className={cn(
          "arc-header__veil absolute inset-x-0 top-0 -z-10 transition-opacity duration-300",
          solid ? "opacity-0" : "opacity-100",
        )}
      />
      <div
        className={cn(
          "arc-header__shell transition-colors duration-300",
          solid
            ? "border-b border-white/[0.07] bg-ink/[0.94] backdrop-blur-xl"
            : "border-b border-transparent bg-transparent",
        )}
      >
        {/* Gouttière mobile portée à 20 px (au lieu de 16) : le logo se
            décolle franchement du bord, et l'écart avec FR/AR + ☰ reste
            lisible comme une SÉPARATION, pas comme un tassement.
            Au-delà de 640 px, les gouttières d'origine reprennent. */}
        <div className="arc-header__bar mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 sm:gap-3 sm:px-6 lg:px-8 xl:px-10 2xl:max-w-[90rem] 2xl:px-12">
          {/* — Marque : le lockup officiel, posé à même la scène. Aucun
              texte de marque à côté : le logo EST l'identité. — */}
          <BrandLockup variant="bare" name={agency?.name} />

          {/* Navigation desktop */}
          <nav
            className="hidden items-center gap-1 lg:flex"
            aria-label="Navigation principale"
          >
            {NAV_LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={cn(
                  "group relative rounded-lg px-4 py-2 text-[13.5px] font-medium transition-colors duration-200",
                  isActive(l.href)
                    ? "text-ivory"
                    : "text-on-night-soft hover:text-ivory",
                )}
                aria-current={isActive(l.href) ? "page" : undefined}
              >
                {l.label}
                {/* Filet de page active : bordeaux prolongé d'un or
                    discret. Il se déploie aussi au survol. */}
                <span
                  className={cn(
                    "absolute inset-x-4 -bottom-px h-[1.5px] origin-center overflow-hidden rounded-full transition-transform duration-300 group-hover:scale-x-100",
                    isActive(l.href) ? "scale-x-100" : "scale-x-0",
                  )}
                  aria-hidden="true"
                >
                  <span className="flex h-full w-full">
                    <span className="h-full flex-1 bg-ink" />
                    <span className="h-full w-1/3 bg-gold/80" />
                  </span>
                </span>
              </Link>
            ))}
          </nav>

          {/* Actions desktop */}
          <div className="hidden items-center gap-3 lg:flex xl:gap-4">
            <LangSwitcher tone="dark" />
            <a
              href={`tel:${phone}`}
              dir="ltr"
              className="hidden items-center gap-1.5 text-[13px] font-medium tabular-nums text-on-night-soft transition-colors hover:text-ivory xl:inline-flex"
            >
              <Phone className="h-3.5 w-3.5" strokeWidth={2} />
              {phone}
            </a>
            <Link href="/vehicules" className="inline-flex select-none items-center justify-center gap-2 rounded-xl font-semibold tracking-[-0.01em] transition-all duration-200 ease-out active:scale-[0.985] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-45 btn-satin text-white focus-visible:ring-gold h-10 px-5 text-[13px] ring-1 ring-gold/40 hover:ring-gold/70 hover:shadow-[0_4px_16px_-4px_rgba(201,164,76,0.35)]">
              <CalendarCheck className="h-4 w-4" strokeWidth={2.2} />
              {t.nav.book}
            </Link>
          </div>

          {/* Contrôles mobiles — le sélecteur de langue vit dans la barre,
              à côté de la bascule de menu (jamais dans le panneau). */}
          <div className="flex items-center gap-1 lg:hidden">
            <LangSwitcher tone="dark" />
            {/* Bascule mobile : deux filets de 22 px qui se croisent en X.
                Zone tactile 44 × 44, jamais collée au bord. */}
            <button
              ref={toggleRef}
              type="button"
              className="inline-flex h-11 w-11 items-center justify-center text-ivory transition-opacity hover:opacity-70"
              onClick={() => setOpen((v) => !v)}
              aria-label={t.common.a11yMenu}
              aria-expanded={open}
              aria-controls="arc-mobile-menu"
            >
              <span className="relative block h-[9px] w-[22px]">
                <span
                  className="absolute inset-x-0 top-0 h-[1.5px] rounded-full bg-current transition-transform duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)]"
                  style={
                    open
                      ? { transform: "translateY(3.75px) rotate(45deg)" }
                      : undefined
                  }
                />
                <span
                  className="absolute inset-x-0 bottom-0 h-[1.5px] rounded-full bg-current transition-transform duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)]"
                  style={
                    open
                      ? { transform: "translateY(-3.75px) rotate(-45deg)" }
                      : undefined
                  }
                />
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* ------------------------------------------------------------
          PANNEAU MOBILE — menu plein écran épuré, esprit automobile
          haut de gamme : liens légers sans séparateurs ni numéros,
          pied ancré (ville, filet d'or, « Réserver », contacts ronds,
          langue en texte). Habillage : `.arc-mobile-menu*` dans
          premium-v2.css (filigrane zellige inclus).
          ------------------------------------------------------------ */}
      {open && (
        <div
          id="arc-mobile-menu"
          role="dialog"
          aria-modal="true"
          aria-label={t.common.a11yMenu}
          className="arc-mobile-menu fixed inset-x-0 bottom-0 top-[calc(var(--header-bar-h)+env(safe-area-inset-top,0px)+2px)] z-40 lg:hidden"
        >
          <div className="arc-mobile-menu__inner">
            <div className="h-[2px] w-full rule-red opacity-90" aria-hidden="true" />

            <nav className="arc-mobile-menu__nav" aria-label="Navigation mobile">
              {NAV_LINKS.map((l, i) => (
                <Link
                  key={l.href}
                  href={l.href}
                  /* Sur l'accueil, un lien d'ancre (#pro) ne change pas de
                     route : le panneau doit donc se refermer au clic. */
                  onClick={() => setOpen(false)}
                  className={cn("arc-mobile-menu__link", isActive(l.href) && "is-active")}
                  style={{ "--d": `${i * 40}ms` } as CSSProperties}
                  aria-current={isActive(l.href) ? "page" : undefined}
                >
                  {/* Trait d'état actif (12 × 1 px) : l'espace est réservé
                      sur TOUS les liens, actif ou non — aucun saut. En RTL,
                      le flux le place à droite automatiquement. */}
                  <span className="arc-mobile-menu__tick" aria-hidden="true" />
                  <span className="arc-mobile-menu__label">{l.label}</span>
                </Link>
              ))}
            </nav>

            {/* Pied du panneau : ancrage géographique, action, contacts. */}
            <div className="arc-mobile-menu__foot">
              <p className="arc-mobile-menu__geo">{t.hero.geo}</p>
              <div className="arc-mobile-menu__rule" aria-hidden="true" />
              <Link
                href="/vehicules"
                onClick={() => setOpen(false)}
                className="arc-mobile-menu__cta"
              >
                <CalendarCheck className="h-[18px] w-[18px]" strokeWidth={2.2} aria-hidden="true" />
                {t.nav.book}
              </Link>

              <div className="arc-mobile-menu__row">
                <div className="arc-mobile-menu__actions">
                  <a
                    href={`tel:${phone}`}
                    aria-label={`Appeler ${phone}`}
                    className="arc-mobile-menu__icon-btn"
                  >
                    <Phone className="h-[18px] w-[18px]" strokeWidth={2} aria-hidden="true" />
                  </a>
                  <a
                    href={`https://wa.me/${phone.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(
                      t.common.whatsappMsg,
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="WhatsApp"
                    className="arc-mobile-menu__icon-btn"
                  >
                    <WhatsAppGlyph className="h-[18px] w-[18px]" />
                  </a>
                </div>

                {/* Langue en texte, à l'opposé des contacts (à gauche en RTL
                    par inversion du flux). Même logique que les drapeaux de
                    la barre, qui restent inchangés. */}
                <div className="arc-mobile-menu__langs" role="group" aria-label="Language switcher FR / AR">
                  {(["fr", "ar"] as const).map((code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => setLocale(code)}
                      aria-current={locale === code ? "true" : undefined}
                      className={cn("arc-mobile-menu__lang", locale === code && "is-active")}
                    >
                      {code.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
