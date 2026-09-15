"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect, useMemo } from "react";
import { Menu, X, Phone, CalendarCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { useI18n } from "@/components/site/i18n-provider";
import { LangSwitcher } from "@/components/site/lang-switcher";
import { Button } from "@/components/ui/button";
import type { Agency } from "@/lib/types";

const PHONE = process.env.NEXT_PUBLIC_CONTACT_PHONE || "+212 661 412759";

/**
 * Navbar — en-tête de navigation.
 *
 * Transparente sur les bandeaux sombres (hero, bandeaux de pages), elle se
 * pose en ivoire translucide au défilement. Une seule action d'ancrage :
 * le CTA « Réserver » en rouge. Le téléphone reste l'action secondaire.
 * Aucun logo n'est affiché ici : la marque est portée par le hero et le
 * pied de page. Sous 1024 px, le sélecteur de langue reste dans la barre,
 * posé à côté de la bascule de menu.
 */
export function Navbar({ agency }: { agency?: Agency }) {
  const { t } = useI18n();
  const phone = agency?.phone || PHONE;
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  // L'accueil est porté par le hero : la navigation ne le répète pas.
  const NAV_LINKS = useMemo(
    () => [
      { href: "/vehicules", label: t.nav.fleet },
      { href: "/services", label: t.nav.services },
      { href: "/a-propos", label: t.nav.about },
      { href: "/contact", label: t.nav.contact },
    ],
    [t]
  );

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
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

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  // Pages claires (confirmation, portail de signature) : navbar opaque d'emblée
  const forceSolid =
    pathname.startsWith("/reservation/confirme") || pathname.startsWith("/signature");

  const solid = scrolled || open || forceSolid;

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 pt-safe transition-colors duration-300",
        solid
          ? "border-b border-border/70 bg-warm-white/90 shadow-[0_1px_0_rgba(28,26,22,0.02)] backdrop-blur-xl"
          : "border-b border-transparent bg-transparent"
      )}
    >
      <div className="mx-auto flex h-[var(--header-h)] max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        {/* Navigation desktop */}
        <nav className="hidden items-center lg:flex" aria-label="Navigation principale">
          {NAV_LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={cn(
                "relative rounded-full px-3.5 py-2 text-[13.5px] font-medium transition-colors duration-200",
                solid
                  ? isActive(l.href)
                    ? "text-foreground"
                    : "text-foreground-soft hover:text-foreground"
                  : isActive(l.href)
                    ? "text-white"
                    : "text-white/65 hover:text-white"
              )}
              aria-current={isActive(l.href) ? "page" : undefined}
            >
              {l.label}
              <span
                className={cn(
                  "absolute inset-x-3.5 -bottom-0.5 h-px origin-center bg-red transition-transform duration-200",
                  isActive(l.href) ? "scale-x-100" : "scale-x-0"
                )}
                aria-hidden="true"
              />
            </Link>
          ))}
        </nav>

        {/* Actions desktop */}
        <div className="hidden items-center gap-2.5 lg:flex xl:gap-3">
          <LangSwitcher tone={solid ? "light" : "dark"} />
          <a
            href={`tel:${phone}`}
            dir="ltr"
            className={cn(
              "hidden items-center gap-1.5 text-[13px] font-medium tabular-nums transition-colors xl:inline-flex",
              solid ? "text-foreground-soft hover:text-foreground" : "text-white/70 hover:text-white"
            )}
          >
            <Phone className="h-3.5 w-3.5" strokeWidth={2} />
            {phone}
          </a>
          <Link href="/vehicules">
            <Button variant="primary" size="sm" className="px-4.5">
              <CalendarCheck className="h-4 w-4" strokeWidth={2.2} />
              {t.nav.book}
            </Button>
          </Link>
        </div>

        {/* Contrôles mobiles — le sélecteur de langue vit dans la barre,
            à côté de la bascule de menu (jamais dans le panneau). */}
        <div className="ms-auto flex items-center gap-1 lg:hidden">
          <LangSwitcher tone={solid ? "light" : "dark"} />
          {/* Bascule mobile — zone tactile ≥ 44px, jamais collée au bord */}
          <button
            type="button"
            className={cn(
              "me-0.5 inline-flex h-11 w-11 items-center justify-center rounded-xl transition-colors",
              solid ? "text-foreground hover:bg-ink/[0.05]" : "text-white hover:bg-white/10"
            )}
            onClick={() => setOpen((v) => !v)}
            aria-label={t.common.a11yMenu}
            aria-expanded={open}
            aria-controls="arc-mobile-menu"
          >
            {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {/* Menu mobile */}
      {open && (
        <div
          id="arc-mobile-menu"
          className="fade-up max-h-[calc(100dvh-var(--header-h))] overflow-y-auto overscroll-contain border-t border-border bg-warm-white shadow-lift lg:hidden"
        >
          <nav className="flex flex-col gap-1 px-4 pb-1 pt-3" aria-label="Navigation mobile">
            {NAV_LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={cn(
                  "flex min-h-12 items-center justify-between rounded-xl px-4 text-[15px] font-medium transition-colors",
                  isActive(l.href)
                    ? "bg-ivory text-foreground"
                    : "text-foreground-soft hover:bg-ivory/70 hover:text-foreground"
                )}
                aria-current={isActive(l.href) ? "page" : undefined}
              >
                {l.label}
                {isActive(l.href) && <span className="h-1.5 w-1.5 rounded-full bg-red" aria-hidden="true" />}
              </Link>
            ))}
          </nav>
          <div className="mt-3 flex flex-col gap-3 border-t border-border px-4 pb-safe pt-4">
            <Link href="/vehicules" className="block">
              <Button variant="primary" size="md" className="w-full">
                <CalendarCheck className="h-4 w-4" strokeWidth={2.2} />
                {t.nav.book}
              </Button>
            </Link>
            <div className="flex items-center justify-between gap-3">
              <a
                href={`tel:${phone}`}
                dir="ltr"
                className="inline-flex min-h-10 items-center gap-1.5 text-[13px] font-medium text-foreground-soft"
              >
                <Phone className="h-3.5 w-3.5" />
                {phone}
              </a>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
