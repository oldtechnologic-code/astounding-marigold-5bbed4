"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import { Menu, X, Phone } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Agency } from "@/lib/types";

const PHONE = process.env.NEXT_PUBLIC_CONTACT_PHONE || "+212 661 412759";

const NAV_LINKS = [
  { href: "/", label: "Accueil" },
  { href: "/vehicules", label: "Nos véhicules" },
  { href: "/services", label: "Services" },
  { href: "/a-propos", label: "À propos" },
  { href: "/contact", label: "Contact" },
];

export function Navbar({ agency }: { agency?: Agency }) {
  const phone = agency?.phone || PHONE;
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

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

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-all duration-300",
        scrolled ? "bg-black/75 backdrop-blur-xl border-b border-border shadow-lg shadow-black/40" : "bg-transparent"
      )}
    >
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/arc-logo.png" alt="AHMED-RED-CARS" className="h-12 w-12 rounded-xl object-cover shadow-lg shadow-black/40" />
          <div className="flex flex-col leading-none">
            <span
              className={cn(
                "font-display text-lg font-extrabold tracking-tight",
                scrolled ? "text-navy" : "text-white"
              )}
            >
              AHMED-RED-CARS
            </span>
            <span
              className={cn(
                "text-[10px] font-medium uppercase tracking-[0.2em]",
                scrolled ? "text-muted-foreground" : "text-white/60"
              )}
            >
              Location premium · Maroc
            </span>
          </div>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={cn(
                "rounded-full px-4 py-2 text-sm font-medium transition-colors",
                isActive(l.href)
                  ? scrolled
                    ? "text-navy"
                    : "text-white"
                  : scrolled
                    ? "text-muted-foreground hover:text-navy"
                    : "text-white/70 hover:text-white"
              )}
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          <a
            href={`tel:${phone}`}
            className="flex items-center gap-2 text-sm font-semibold text-muted-foreground transition-colors hover:text-navy"
          >
            <Phone className="h-4 w-4" />
            {phone}
          </a>
          <Link
            href="/vehicules"
            className="inline-flex h-9 items-center justify-center gap-2 rounded-full bg-gradient-red px-5 text-sm font-semibold text-white shadow-lg shadow-red-600/20 transition-all hover:opacity-95"
          >
            Réserver
          </Link>
        </div>

        {/* Mobile toggle */}
        <button
          className={cn(
            "rounded-lg p-2 lg:hidden",
            scrolled ? "text-navy" : "text-white"
          )}
          onClick={() => setOpen((v) => !v)}
          aria-label="Menu"
        >
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {/* Mobile menu */}
      {open && (
        <div className="border-t border-border bg-[#0a0a0d] shadow-xl lg:hidden">
          <nav className="flex flex-col gap-1 p-4">
            {NAV_LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={cn(
                  "rounded-xl px-4 py-3 text-base font-medium transition-colors",
                  isActive(l.href) ? "bg-muted text-navy" : "text-muted-foreground hover:bg-muted"
                )}
              >
                {l.label}
              </Link>
            ))}
            <Link
              href="/vehicules"
              className="mt-2 inline-flex h-14 w-full items-center justify-center rounded-full bg-gradient-red text-base font-semibold text-white transition-all hover:opacity-95"
            >
              Réserver un véhicule
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
