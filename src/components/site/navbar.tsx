"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect, useMemo, Fragment } from "react";
import { Menu, X, Phone, CalendarCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { useI18n } from "@/components/site/i18n-provider";
import { LangSwitcher } from "@/components/site/lang-switcher";
import { Button } from "@/components/ui/button";
import type { Agency } from "@/lib/types";

const PHONE = process.env.NEXT_PUBLIC_CONTACT_PHONE || "+212 661 412759";

/**
 * Navbar — fond transparent sur les bandeaux sombres, ivoiré flouté au scroll.
 * Le CTA « Réserver » (rouge) reste l'élément d'action unique de l'en-tête.
 */
export function Navbar({ agency }: { agency?: Agency }) {
  const { t } = useI18n();
  const phone = agency?.phone || PHONE;
  const name = agency?.name || "AHMED-RED-CARS";
  // Wordmark : tokens sans tirets — « AHMED RED CARS »
  const brandTokens = useMemo(
    () => name.split(/[-\s]+/).filter(Boolean),
    [name]
  );
  const displayName = brandTokens.join(" ");
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const NAV_LINKS = useMemo(
    () => [
      { href: "/", label: t.nav.home },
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

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  // Pages claires (confirmation, portail de signature) : navbar opaque d'emblée
  const forceSolid =
    pathname.startsWith("/reservation/confirme") || pathname.startsWith("/signature");

  const solid = scrolled || open || forceSolid;

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 pt-safe transition-all duration-300",
        solid
          ? "border-b border-border/70 bg-warm-white/88 shadow-[0_1px_0_rgba(28,26,22,0.02)] backdrop-blur-xl"
          : "border-b border-transparent bg-transparent"
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:h-18 lg:px-8">
        {/* Marque */}
        <Link href="/" className="group flex min-w-0 items-center gap-3" aria-label={displayName}>
          {/* Logo AHMED RED CARS — fond transparent, toujours posé sur un badge encre */}
          <span className="flex h-11 w-[7.5rem] shrink-0 items-center justify-center overflow-hidden rounded-xl border border-black/10 bg-ink px-2 py-1.5 shadow-soft transition-transform duration-300 group-hover:scale-[1.03]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/arc-logo.png" alt="" className="h-full w-full object-contain" />
          </span>
          {/* Wordmark — signature typographique (capitales approchées, sans tirets) */}
          <span className="flex min-w-0 flex-col leading-none">
            <span
              className={cn(
                "arc-wordmark truncate transition-colors",
                solid ? "text-foreground" : "text-ivory"
              )}
            >
              {brandTokens.map((tok, i) => (
                <Fragment key={`${tok}-${i}`}>
                  {i > 0 ? " " : null}
                  <span
                    className={cn(
                      tok.toUpperCase() === "RED" &&
                        cn("font-semibold", solid ? "text-red" : "text-red-lift")
                    )}
                  >
                    {tok}
                  </span>
                </Fragment>
              ))}
            </span>
            <span
              className={cn(
                "mt-1.5 hidden text-[9px] font-semibold uppercase tracking-[0.18em] transition-colors sm:block",
                solid ? "text-foreground-faint" : "text-ivory/60"
              )}
            >
              {t.common.locationPremium}
            </span>
          </span>
        </Link>

        {/* Navigation desktop */}
        <nav className="hidden items-center gap-0.5 lg:flex" aria-label="Navigation principale">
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
        <div className="hidden items-center gap-3 lg:flex">
          <LangSwitcher tone={solid ? "light" : "dark"} />
          <a
            href={`tel:${phone}`}
            dir="ltr"
            className={cn(
              "inline-flex items-center gap-1.5 text-[13px] font-medium tabular-nums transition-colors",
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

        {/* Bascule mobile — zone tactile ≥ 44px */}
        <button
          type="button"
          className={cn(
            "inline-flex h-11 w-11 items-center justify-center rounded-xl transition-colors lg:hidden",
            solid ? "text-foreground hover:bg-ink/[0.05]" : "text-white hover:bg-white/10"
          )}
          onClick={() => setOpen((v) => !v)}
          aria-label={t.common.a11yMenu}
          aria-expanded={open}
        >
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {/* Menu mobile */}
      {open && (
        <div className="fade-up border-t border-border bg-warm-white shadow-lift lg:hidden">
          <nav className="flex flex-col gap-1 px-4 py-4" aria-label="Navigation mobile">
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
          <div className="flex flex-col gap-3 border-t border-border px-4 py-4 pb-safe sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center justify-between gap-3 sm:justify-start">
              <LangSwitcher tone="light" />
              <a
                href={`tel:${phone}`}
                dir="ltr"
                className="inline-flex items-center gap-1.5 text-[13px] font-medium text-foreground-soft"
              >
                <Phone className="h-3.5 w-3.5" />
                {phone}
              </a>
            </div>
            <Link href="/vehicules" className="block sm:w-auto">
              <Button variant="primary" size="md" className="w-full sm:w-auto">
                <CalendarCheck className="h-4 w-4" strokeWidth={2.2} />
                {t.nav.book}
              </Button>
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
