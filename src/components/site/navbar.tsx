"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect, useMemo, useRef, useCallback, type CSSProperties } from "react";
import { Phone, CalendarCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { useI18n } from "@/components/site/i18n-provider";
import { LangSwitcher } from "@/components/site/lang-switcher";
import { BrandLockup } from "@/components/ui/brand-lockup";
import { WhatsAppGlyph } from "@/components/site/whatsapp-glyph";
import type { Agency } from "@/lib/types";

const PHONE = process.env.NEXT_PUBLIC_CONTACT_PHONE || "+212 661 412759";

/** Seuil de défilement de l'en-tête mobile : transparent au-dessus, barre flottante au-delà. */
const SCROLL_THRESHOLD = 40;
/** Seuil de compacité : la pilule passe de 64 à 56 px. */
const COMPACT_THRESHOLD = 50;
/** Aucun masquage dans le premier écran (évite tout clignotement au chargement). */
const HIDE_AFTER = 96;
/** Amplitude minimale du geste (px) avant de décider de masquer/révéler. */
const HIDE_DELTA = 8;
/** Plage mobile — même seuil que `mobile-nav.css` (le menu desktop prend le relais à 1024 px). */
const MOBILE_MAX = 1023;

/**
 * Navbar — la barre de marque.
 *
 * MOBILE D'ABORD (≤ 1023 px). Une pilule flottante de verre dépoli :
 * liseré dégradé d'un pixel, motif zellige estompé côté fin de ligne,
 * reflet de carrosserie qui ne traverse qu'UNE fois. Transparente sur la
 * scène du hero, elle prend son encre et son flou dès que la page défile
 * (40 px), se resserre à 56 px (50 px de défilement), se retire en
 * descendant et revient en remontant — jamais pendant que le menu est
 * ouvert.
 *
 * Le menu burger est un panneau plein écran #0b0b0f qui se déploie en
 * cercle DEPUIS le burger : la pilule reste au-dessus (z-50 > z-45), le
 * burger se transforme en croix sur place. Le panneau reprend les liens
 * existants, numérotés, et les trois actions de contact (réservation,
 * WhatsApp, téléphone).
 *
 * Fonctionnalités inchangées : mêmes liens, mêmes libellés et mêmes
 * traductions, même bascule de langue, même verrouillage du défilement à
 * l'ouverture, même fermeture au changement de route. Desktop (≥ 1024 px) :
 * strictement rien de changé.
 */
export function Navbar({ agency }: { agency?: Agency }) {
  const { t, locale, setLocale } = useI18n();
  const phone = agency?.phone || PHONE;
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [menuVisible, setMenuVisible] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [compact, setCompact] = useState(false);
  const [hidden, setHidden] = useState(false);
  /** Origine du déploiement circulaire (centre du burger, en coordonnées de fenêtre). */
  const [menuOrigin, setMenuOrigin] = useState({ x: 0, y: 0 });
  /** Le reflet de carrosserie n'est joué qu'une fois par visite. */
  const [shine, setShine] = useState(false);
  const [currentHash, setCurrentHash] = useState("");
  const [activeSection, setActiveSection] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const wasOpenRef = useRef(false);
  const closeTimerRef = useRef<number | null>(null);
  const openingFrameRef = useRef<number | null>(null);
  const shinePlayedRef = useRef(false);
  const shineTimerRef = useRef<number | null>(null);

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

  // Défilement : un seul écouteur passif, une seule lecture par frame
  // (requestAnimationFrame). Trois booléens seulement — pilule d'encre
  // (40 px), pilule compacte (50 px), barre masquée (descente après 96 px).
  useEffect(() => {
    let lastY = window.scrollY;
    let frame = 0;

    const read = () => {
      frame = 0;
      const y = window.scrollY;
      const nextScrolled = y >= SCROLL_THRESHOLD;
      const nextCompact = y >= COMPACT_THRESHOLD;
      setScrolled((prev) => (prev === nextScrolled ? prev : nextScrolled));
      setCompact((prev) => (prev === nextCompact ? prev : nextCompact));

      // Le retrait n'existe que sur la plage mobile ; au-delà, la barre
      // de bureau reste en place (comportement d'origine).
      if (window.innerWidth > MOBILE_MAX) {
        setHidden((prev) => (prev ? false : prev));
        lastY = y;
        return;
      }
      const delta = y - lastY;
      if (y <= 16) {
        // Tout en haut, la pilule est toujours là.
        setHidden((prev) => (prev ? false : prev));
        lastY = y;
        return;
      }
      if (Math.abs(delta) < HIDE_DELTA) return;
      // On descend : la barre s'efface. On remonte : elle revient.
      setHidden(delta > 0 && y > HIDE_AFTER);
      lastY = y;
    };

    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(read);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    onScroll();
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  // Le reflet de carrosserie part une seule fois : au chargement si la
  // page s'ouvre déjà défilée, sinon à la première apparition de la
  // pilule. Jamais en boucle, jamais rejoué.
  useEffect(() => {
    if (!scrolled || shinePlayedRef.current) return;
    shinePlayedRef.current = true;
    setShine(true);
    shineTimerRef.current = window.setTimeout(() => {
      shineTimerRef.current = null;
      setShine(false);
    }, 2600);
  }, [scrolled]);

  const openMenu = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (openingFrameRef.current !== null) {
      window.cancelAnimationFrame(openingFrameRef.current);
    }
    // Origine du cercle : le centre du burger, en coordonnées de fenêtre
    // (le panneau est `position: fixed` — les repères coïncident).
    const rect = toggleRef.current?.getBoundingClientRect();
    if (rect) setMenuOrigin({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
    setHidden(false);
    wasOpenRef.current = true;
    setMenuVisible(true);
    setOpen(false);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setOpen(true);
      return;
    }
    // Flush the initial style (opacity 0 / cercle de rayon nul) before
    // starting the 450 ms deployment.
    openingFrameRef.current = window.requestAnimationFrame(() => {
      openingFrameRef.current = null;
      void menuRef.current?.offsetWidth;
      setOpen(true);
    });
  }, []);

  const closeMenu = useCallback(() => {
    if (!wasOpenRef.current) return;
    wasOpenRef.current = false;
    if (openingFrameRef.current !== null) {
      window.cancelAnimationFrame(openingFrameRef.current);
      openingFrameRef.current = null;
    }
    setOpen(false);
    setHidden(false);
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
    }
    const fadeMs = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 260;
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      setMenuVisible(false);
      window.requestAnimationFrame(() => {
        toggleRef.current?.focus({ preventScroll: true });
      });
    }, fadeMs);
  }, []);

  useEffect(() => {
    if (wasOpenRef.current) closeMenu();
  }, [pathname, closeMenu]);

  // Le menu n'existe pas sur la plage desktop : s'il était ouvert quand la
  // fenêtre s'élargit, il se ferme (et le défilement est rendu au document).
  useEffect(() => {
    const mq = window.matchMedia(`(min-width: ${MOBILE_MAX + 1}px)`);
    const onChange = (e: MediaQueryListEvent) => {
      if (e.matches) closeMenu();
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [closeMenu]);

  useEffect(() => {
    const syncHash = () => setCurrentHash(window.location.hash);
    syncHash();
    window.addEventListener("hashchange", syncHash);
    return () => window.removeEventListener("hashchange", syncHash);
  }, []);

  useEffect(() => {
    setCurrentHash(window.location.hash);
  }, [pathname]);

  // L'ancre #pro est aussi courante quand on y arrive par défilement,
  // pas uniquement quand le hash est présent dans l'URL.
  useEffect(() => {
    if (pathname !== "/") {
      setActiveSection(null);
      return;
    }
    const target = document.getElementById("pro");
    if (!target || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(
      ([entry]) => setActiveSection(entry?.isIntersecting ? "pro" : null),
      { rootMargin: "-30% 0px -60% 0px", threshold: 0 },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [pathname]);

  // Le verrou reste en place pendant le repli du panneau ; ni le document
  // ni le panneau lui-même ne peuvent faire défiler la page en arrière-plan.
  // La position de défilement est rendue intacte à la fermeture (aucun
  // `position: fixed` sur le corps : le navigateur la conserve).
  useEffect(() => {
    if (!menuVisible) return;
    const body = document.body;
    const root = document.documentElement;
    const previousBodyOverflow = body.style.overflow;
    const previousRootOverflow = root.style.overflow;
    const previousBodyOverscroll = body.style.overscrollBehavior;
    const previousRootOverscroll = root.style.overscrollBehavior;
    body.style.overflow = "hidden";
    root.style.overflow = "hidden";
    body.style.overscrollBehavior = "none";
    root.style.overscrollBehavior = "none";
    return () => {
      body.style.overflow = previousBodyOverflow;
      root.style.overflow = previousRootOverflow;
      body.style.overscrollBehavior = previousBodyOverscroll;
      root.style.overscrollBehavior = previousRootOverscroll;
    };
  }, [menuVisible]);

  // Échap ferme le menu ; Tab reste piégé dans le dialogue plein écran.
  // La pilule fait partie du dialogue (elle reste au-dessus du panneau) :
  // le sélecteur de langue et le burger sont donc dans la boucle de focus,
  // dans l'ordre du document (en-tête, puis panneau).
  useEffect(() => {
    if (!menuVisible) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeMenu();
        return;
      }
      if (e.key !== "Tab") return;
      const roots = [headerRef.current, menuRef.current].filter(
        (el): el is HTMLElement => el !== null,
      );
      const focusables = roots
        .flatMap((root) =>
          Array.from(root.querySelectorAll<HTMLElement>("a[href], button:not([disabled])")),
        )
        .filter((el) => el.getClientRects().length > 0);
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
  }, [menuVisible, closeMenu]);

  // À l'ouverture, le focus entre dans le premier lien ; après le repli du
  // panneau, closeMenu le rend au burger d'origine.
  useEffect(() => {
    if (!open || !menuVisible) return;
    const frame = window.requestAnimationFrame(() => {
      menuRef.current?.querySelector<HTMLElement>(".arc-menu__link")?.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [open, menuVisible]);

  useEffect(
    () => () => {
      if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
      if (openingFrameRef.current !== null) window.cancelAnimationFrame(openingFrameRef.current);
      if (shineTimerRef.current !== null) window.clearTimeout(shineTimerRef.current);
    },
    [],
  );

  const isActive = (href: string) => {
    const hashIndex = href.indexOf("#");
    if (hashIndex >= 0) {
      const path = href.slice(0, hashIndex) || "/";
      const section = href.slice(hashIndex + 1);
      return pathname === path && (currentHash === `#${section}` || activeSection === section);
    }
    return href === "/" ? pathname === "/" : pathname.startsWith(href);
  };

  // Pages claires (confirmation, portail de signature) : pilule opaque d'emblée.
  const forceSolid =
    pathname.startsWith("/reservation/confirme") || pathname.startsWith("/signature");

  const solid = scrolled || open || forceSolid;

  // Seul l'accueil pose l'en-tête sur une photo plein écran. Ailleurs, la
  // barre mobile est sombre d'emblée (aucune icône blanche sur fond clair).
  const overHero = pathname === "/";

  // La barre ne se retire JAMAIS quand le menu est ouvert : c'est elle qui
  // porte la croix de fermeture.
  const barHidden = hidden && !menuVisible;

  return (
    <>
    <header
      ref={headerRef}
      className={cn("arc-header fixed inset-x-0 top-0 z-50 pt-safe", scrolled && "is-scrolled")}
      data-bar={solid || !overHero ? "dark" : "clear"}
      data-menu-visible={menuVisible ? "true" : undefined}
      data-hidden={barHidden ? "true" : undefined}
      data-shine={shine ? "true" : undefined}
      /* Au premier écran, la barre offre au logo toute sa place. Dès que
         la page défile, elle se resserre (56 px) : la pilule reste une
         pilule, jamais un bloc. Purement visuel — l'en-tête est `fixed`,
         donc aucun contenu ne se déplace. */
      data-compact={compact && !forceSolid ? "true" : undefined}
    >
      {/* Filet de marque (desktop) : UNE seule ligne rouge, la signature ARC. */}
      <div className="arc-header__rule h-[2px] w-full rule-brand-night opacity-90" aria-hidden="true" />

      {/* Dégradé d'assise (desktop) : la barre reste lisible quelle que
          soit la scène qui passe dessous, sans jamais devenir un aplat. */}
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
        {/* Motif zellige de la pilule — tuile SVG en ligne, estompée côté
            début de ligne, jamais posée sur la lecture (sous le contenu). */}
        <span className="arc-nav__zellige" aria-hidden="true" />
        {/* Reflet de carrosserie : une seule traversée, au chargement. */}
        <span className="arc-nav__shine" aria-hidden="true" />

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

          {/* Barre mobile : sélecteur de langue segmenté, burger. À
              l'ouverture, cette barre reste visible AU-DESSUS du panneau :
              c'est le même bouton qui devient croix. */}
          <div className="arc-mnav lg:hidden">
            <LangSwitcher tone="dark" variant="segmented" />
            {/* Burger 44 × 44 : deux traits de 2 px (22 px / 14 px),
                alignés sur le bord de fin de ligne, gouttière de 6 px.
                L'ouverture les transforme en croix (rotation ±45°). */}
            <button
              ref={toggleRef}
              type="button"
              className="arc-burger"
              onClick={() => (open ? closeMenu() : openMenu())}
              aria-label={open ? (locale === "ar" ? "إغلاق القائمة" : "Fermer le menu") : t.common.a11yMenu}
              aria-expanded={open}
              aria-controls="arc-mobile-menu"
            >
              <span className="arc-burger__box" aria-hidden="true">
                <span className="arc-burger__bar arc-burger__bar--top" />
                <span className="arc-burger__bar arc-burger__bar--bottom" />
              </span>
            </button>
          </div>
        </div>
      </div>

    </header>

    {/* Panneau plein écran, SOUS la pilule (z-45 < z-50) : le logo et la
        croix gardent exactement leurs coordonnées fermées, et le panneau
        se déploie en cercle depuis le burger. */}
    {menuVisible && (
      <div
        ref={menuRef}
        id="arc-mobile-menu"
        role="dialog"
        aria-modal="true"
        aria-label={t.common.a11yMenu}
        className={cn("arc-menu lg:hidden", open && "is-open")}
        style={
          {
            "--menu-x": `${menuOrigin.x}px`,
            "--menu-y": `${menuOrigin.y}px`,
          } as CSSProperties
        }
      >
        <span className="arc-menu__pattern" aria-hidden="true" />
        <span className="arc-menu__halo" aria-hidden="true" />

        <nav className="arc-menu__nav" aria-label={t.common.a11yMenu}>
          {NAV_LINKS.map((l, i) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={() => {
                const hashIndex = l.href.indexOf("#");
                const hash = hashIndex >= 0 ? `#${l.href.slice(hashIndex + 1)}` : "";
                setCurrentHash(hash);
                setActiveSection(hash ? hash.slice(1) : null);
                closeMenu();
              }}
              className={cn("arc-menu__link", isActive(l.href) && "is-active")}
              /* Cascade : 60 ms d'écart entre les liens. */
              style={{ "--d": `${i * 60}ms` } as CSSProperties}
              aria-current={isActive(l.href) ? (l.href.includes("#") ? "location" : "page") : undefined}
            >
              <span className="arc-menu__index" aria-hidden="true">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="arc-menu__label">{l.label}</span>
            </Link>
          ))}
        </nav>

        <div className="arc-menu__foot">
          <p className="arc-menu__price">{t.home.stickyPrice}</p>

          <div className="arc-menu__row">
            <Link href="/vehicules" onClick={closeMenu} className="arc-menu__cta">
              <CalendarCheck className="h-[18px] w-[18px]" strokeWidth={2.2} aria-hidden="true" />
              {t.nav.book}
            </Link>

            <a
              href={`https://wa.me/${phone.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(
                t.common.whatsappMsg,
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="WhatsApp"
              className="arc-menu__icon arc-menu__icon--wa"
            >
              <WhatsAppGlyph className="h-[22px] w-[22px]" />
            </a>

            <a
              href={`tel:${phone}`}
              aria-label={`Appeler ${phone}`}
              className="arc-menu__icon"
            >
              <Phone className="h-[22px] w-[22px]" strokeWidth={2} aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    )}
    </>
  );
}
