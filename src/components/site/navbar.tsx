"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect, useMemo, type CSSProperties } from "react";
import { Phone, CalendarCheck, ArrowUpRight } from "lucide-react";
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
  const { t } = useI18n();
  const phone = agency?.phone || PHONE;
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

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

  // Échap referme le panneau (clavier / lecteurs d'écran).
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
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
          PANNEAU MOBILE — une interface automobile, pas un menu de
          site : index numéroté, filets clairs, typographie de
          display, actions groupées en pied à portée du pouce.
          ------------------------------------------------------------ */}
      {open && (
        <div
          id="arc-mobile-menu"
          className="fixed inset-x-0 bottom-0 top-[calc(var(--header-bar-h)+env(safe-area-inset-top,0px)+2px)] z-40 overflow-y-auto overscroll-contain bg-ink lg:hidden"
        >
          <div className="h-[2px] w-full rule-red opacity-90" aria-hidden="true" />

          <div className="flex min-h-full flex-col px-5 pb-safe pt-2">
            <nav className="flex-1" aria-label="Navigation mobile">
              {NAV_LINKS.map((l, i) => (
                <Link
                  key={l.href}
                  href={l.href}
                  /* Sur l'accueil, un lien d'ancre (#pro) ne change pas de
                     route : le panneau doit donc se refermer au clic. */
                  onClick={() => setOpen(false)}
                  className="fade-up group flex min-h-[62px] items-center justify-between gap-4 border-b border-white/[0.07]"
                  style={{ "--d": `${i * 45}ms` } as CSSProperties}
                  aria-current={isActive(l.href) ? "page" : undefined}
                >
                  <span className="flex min-w-0 items-baseline gap-3.5">
                    <span className="font-sans text-[10.5px] font-bold tabular-nums text-gold/70">
                      0{i + 1}
                    </span>
                    <span
                      className={cn(
                        "truncate font-sans text-[21px] font-bold tracking-[-0.02em]",
                        isActive(l.href) ? "text-ivory" : "text-ivory/85",
                      )}
                    >
                      {l.label}
                    </span>
                  </span>
                  <ArrowUpRight
                    className="h-5 w-5 shrink-0 text-white/25 transition-transform duration-300 group-hover:translate-x-0.5 rtl-flip"
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />
                </Link>
              ))}
            </nav>

            {/* Pied du panneau : l'action d'abord, les coordonnées ensuite. */}
            <div className="mt-7">
              <p className="arc-kicker mb-3 text-[10.5px] font-semibold uppercase tracking-[0.22em] text-on-night-faint">
                {t.hero.geo}
              </p>
              <Link href="/vehicules" className="inline-flex select-none items-center justify-center gap-2 rounded-xl font-semibold tracking-[-0.01em] transition-all duration-200 ease-out active:scale-[0.985] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-45 btn-satin btn-main btn-main--on-dark text-white px-7 text-[15px] w-full">
                <CalendarCheck className="h-4 w-4" strokeWidth={2.2} />
                {t.nav.book}
              </Link>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <a
                  href={`tel:${phone}`}
                  dir="ltr"
                  className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/[0.09] bg-white/[0.04] px-3 text-[13px] font-semibold tabular-nums text-ivory/85 transition-colors hover:border-white/20 hover:text-ivory"
                >
                  <Phone className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                  {phone}
                </a>
                <a
                  href={`https://wa.me/${phone.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(
                    t.common.whatsappMsg,
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/[0.09] bg-white/[0.04] px-3 text-[13px] font-semibold text-ivory/85 transition-colors hover:border-white/20 hover:text-ivory"
                >
                  <WhatsAppGlyph className="h-3.5 w-3.5 shrink-0" />
                  WhatsApp
                </a>
              </div>
              <p className="mt-6 text-center text-[11px] text-on-night-faint">
                {t.hero.eyebrow}
              </p>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
