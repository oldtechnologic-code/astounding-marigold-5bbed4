"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { localizedPath, stripLocale } from "@/lib/i18n-routing";
import { configuredTelNumber, configuredWhatsAppDigits } from "@/lib/contact-links";
import { airportTranslations } from "@/data/airports";
import { CHAUFFEUR_SLUGS, chauffeurCopy } from "@/data/chauffeur";
import { useState, useEffect, useLayoutEffect, useMemo, useRef, useCallback, type CSSProperties } from "react";
import { Phone, CalendarCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { useI18n } from "@/components/site/i18n-provider";
import { LangSwitcher } from "@/components/site/lang-switcher";
import { fill } from "@/lib/messages";
import { BrandLockup } from "@/components/ui/brand-lockup";
import { WhatsAppGlyph } from "@/components/site/whatsapp-glyph";
import { useHeaderBottom, HEADER_BOTTOM_EVENT } from "@/components/site/use-header-bottom";
import type { Agency } from "@/lib/types";

/** Seuil de défilement de l'en-tête mobile : transparent au-dessus, barre flottante au-delà. */
const SCROLL_THRESHOLD = 40;
/** Seuil de compacité : la pilule passe de 64 à 56 px. */
const COMPACT_THRESHOLD = 50;
/** Plage mobile — même seuil que `mobile-nav.css` (le menu desktop prend le relais à 1024 px). */
const MOBILE_MAX = 1023;

/**
 * Navbar — la barre de marque.
 *
 * MOBILE D'ABORD (≤ 1023 px). Une pilule flottante de verre dépoli :
 * liseré dégradé d'un pixel, motif zellige estompé côté fin de ligne,
 * reflet de carrosserie qui ne traverse qu'UNE fois. Transparente sur la
 * scène du hero, elle prend son encre et son flou dès que la page défile
 * (40 px) et se resserre à 56 px (50 px de défilement). Elle reste
 * TOUJOURS visible : aucun retrait au défilement, aucun seuil
 * d'apparition, aucun état caché au premier rendu.
 *
 * Le menu burger est un panneau plein écran --menu-panel qui se déploie en
 * cercle DEPUIS le burger : la pilule reste au-dessus (z-50 > z-45), le
 * burger se transforme en croix sur place. Le panneau reprend les liens
 * existants, numérotés, et les trois actions de contact (réservation,
 * WhatsApp, téléphone).
 *
 * Les liens existants, la bascule de langue et le verrouillage du défilement
 * sont conservés. Le menu aéroport s'ajoute aux deux navigations ; les
 * espacements desktop sont resserrés pour lui faire place.
 */
export function Navbar({ agency }: { agency?: Agency }) {
  const { t, locale } = useI18n();
  const phone = agency?.phone?.trim() || process.env.NEXT_PUBLIC_CONTACT_PHONE?.trim() || "";
  const telNumber = configuredTelNumber(phone);
  const phoneHref = telNumber ? `tel:${telNumber}` : null;
  const waDigits = configuredWhatsAppDigits(process.env.NEXT_PUBLIC_WHATSAPP?.trim() || phone);
  const whatsappHref = waDigits
    ? `https://wa.me/${waDigits}?text=${encodeURIComponent(t.common.whatsappMsg)}`
    : null;
  // Chemin sans préfixe de langue (/en/vehicules → /vehicules).
  const pathname = stripLocale(usePathname());
  const [open, setOpen] = useState(false);
  const [menuVisible, setMenuVisible] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [compact, setCompact] = useState(false);
  /**
   * « Le hero est encore à l'écran » — SEUL interrupteur du contenu de la
   * barre (fond, liseré, flou). Valeur rendue côté serveur : `true` sur
   * l'accueil, `false` ailleurs. Aucune pilule opaque au premier affichage,
   * donc aucun clignotement à l'hydratation.
   */
  const [heroInView, setHeroInView] = useState(pathname === "/");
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

  useHeaderBottom(headerRef);

  const NAV_LINKS = useMemo(
    () => [
      { href: "/vehicules", label: t.nav.fleet },
      { href: "/services", label: t.nav.services },
      { href: "/aeroport", label: airportTranslations[locale].nav },
      { href: CHAUFFEUR_SLUGS[locale], label: chauffeurCopy[locale].nav },
      // Lien B2B : ancre de la section « Solutions Mobilité Pro » de la
      // page d'accueil. Depuis une autre page, Next y ramène ; depuis
      // l'accueil, le navigateur défile en douceur (scroll-behavior).
      { href: "/#pro", label: t.nav.pro },
      { href: "/a-propos", label: t.nav.about },
      { href: "/contact", label: t.nav.contact },
    ],
    [t, locale],
  );
  const navHref = (href: string) =>
    href === "/aeroport" || href === CHAUFFEUR_SLUGS[locale]
      ? localizedPath(href, locale)
      : href;

  // Défilement : un seul écouteur passif, une seule lecture par frame
  // (requestAnimationFrame). Deux booléens seulement — pilule d'encre
  // (40 px) et pilule compacte (50 px) — et rien d'autre : la pilule ne
  // se retire jamais, quelle que soit la position de défilement.
  useEffect(() => {
    let frame = 0;

    const read = () => {
      frame = 0;
      const y = window.scrollY;
      const nextScrolled = y >= SCROLL_THRESHOLD;
      const nextCompact = y >= COMPACT_THRESHOLD;
      setScrolled((prev) => (prev === nextScrolled ? prev : nextScrolled));
      setCompact((prev) => (prev === nextCompact ? prev : nextCompact));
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

  // ÉTAT « AU-DESSUS DU HERO » — un IntersectionObserver sur la sentinelle
  // posée en bas du hero (`[data-hero-sentinel]`, voir `hero.tsx`),
  // jamais un seuil de défilement : tant que la photo est à l'écran, la
  // barre n'a aucun contenu ; elle ne reprend sa pilule de verre qu'au
  // moment où le bord bas du hero passe sous la barre.
  //
  // La marge haute du observateur vaut la hauteur occupée par la barre
  // (`--header-bottom` / `getBoundingClientRect().bottom`) : la sentinelle
  // « sort » donc exactement quand le hero quitte la barre, pas quand il
  // quitte le haut de la fenêtre.
  useEffect(() => {
    if (pathname !== "/") {
      setHeroInView(false);
      return;
    }
    if (typeof IntersectionObserver === "undefined") {
      setHeroInView(false);
      return;
    }

    let observer: IntersectionObserver | null = null;
    let frame = 0;
    let tries = 0;
    let cancelled = false;

    const teardown = () => {
      observer?.disconnect();
      observer = null;
    };

    const connect = () => {
      if (cancelled) return;
      frame = 0;
      const sentinel = document.querySelector<HTMLElement>("[data-hero-sentinel]");
      // Le hero n'est pas encore monté (navigation client) : on repasse à
      // la frame suivante, avec une garde anti-boucle.
      if (!sentinel) {
        if (tries++ > 30) {
          setHeroInView(false);
          return;
        }
        frame = window.requestAnimationFrame(connect);
        return;
      }
      teardown();
      tries = 0;
      const margin = Math.max(
        0,
        Math.round(headerRef.current?.getBoundingClientRect().bottom ?? 0),
      );
      observer = new IntersectionObserver(
        ([entry]) => setHeroInView(entry?.isIntersecting === true),
        { rootMargin: `-${margin}px 0px 0px 0px`, threshold: 0 },
      );
      observer.observe(sentinel);
    };

    const reconnect = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        connect();
      });
    };

    connect();
    window.addEventListener("resize", reconnect);
    window.addEventListener(HEADER_BOTTOM_EVENT, reconnect);
    return () => {
      cancelled = true;
      if (frame) window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", reconnect);
      window.removeEventListener(HEADER_BOTTOM_EVENT, reconnect);
      teardown();
    };
  }, [pathname]);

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
    // Origine du cercle : centre du burger en coordonnées de fenêtre ;
    // convertie ensuite en coordonnées locales du panneau pour clip-path.
    const rect = toggleRef.current?.getBoundingClientRect();
    if (rect) setMenuOrigin({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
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

  // The circular drawer expands from the burger's centre. `menuOrigin` is
  // stored in viewport coordinates; clip-path geometry is panel-local, so
  // translate it after the panel has entered the DOM and before the opening
  // animation's next animation frame.
  useLayoutEffect(() => {
    if (!menuVisible) return;
    const panel = menuRef.current;
    if (!panel) return;

    const applyOrigin = () => {
      const panelRect = panel.getBoundingClientRect();
      const triggerRect = toggleRef.current?.getBoundingClientRect();
      const viewportOrigin = triggerRect
        ? { x: triggerRect.left + triggerRect.width / 2, y: triggerRect.top + triggerRect.height / 2 }
        : menuOrigin;
      panel.style.setProperty("--menu-origin-x", `${viewportOrigin.x - panelRect.left}px`);
      panel.style.setProperty("--menu-origin-y", `${viewportOrigin.y - panelRect.top}px`);
    };

    applyOrigin();
    window.addEventListener("resize", applyOrigin, { passive: true });
    return () => window.removeEventListener("resize", applyOrigin);
  }, [menuVisible, menuOrigin]);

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

  // Seul l'accueil pose l'en-tête sur une photo plein écran, et seulement
  // tant que cette photo est à l'écran. Ailleurs (ou une fois le hero
  // dépassé), la barre mobile est sombre d'emblée (aucune icône blanche
  // sur fond clair). Le menu ouvert garde lui aussi sa pilule : le
  // panneau plein écran a son propre fond, la barre reste lisible par-dessus.
  const overHero = pathname === "/" && heroInView;
  const solid = !overHero || open || forceSolid;

  return (
    <>
    <header
      ref={headerRef}
      className={cn("arc-header fixed inset-x-0 top-0 z-50 pt-safe", scrolled && "is-scrolled")}
      data-bar={solid ? "dark" : "clear"}
      data-menu-visible={menuVisible ? "true" : undefined}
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
            ? "border-b border-white/10 bg-black/80 backdrop-blur-md"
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
            aria-label={t.a11y.mainNav}
          >
            {NAV_LINKS.map((l) => (
              <Link
                key={l.href}
                href={navHref(l.href)}
                className={cn(
                  "group relative rounded-lg px-2 py-2 text-[13.5px] font-medium transition-colors duration-200 xl:px-2.5 2xl:px-4",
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
                    <span className="h-full flex-1 bg-brand-fill" />
                    <span className="h-full w-1/3 bg-brand-text-on-dark/65" />
                  </span>
                </span>
              </Link>
            ))}
          </nav>

          {/* Actions desktop */}
          <div className="hidden items-center gap-3 lg:flex xl:gap-4">
            <LangSwitcher tone="dark" />
            {phoneHref ? (
              <a
                href={phoneHref}
                dir="ltr"
                className="hidden items-center gap-1.5 whitespace-nowrap text-[13px] font-medium tabular-nums text-on-night-soft transition-colors hover:text-ivory xl:inline-flex"
              >
                <Phone className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                {phone}
              </a>
            ) : null}
            <Link href="/vehicules" className="btn-primary btn-primary--on-dark h-10 px-5 text-[13px]">
              <CalendarCheck className="h-4 w-4" strokeWidth={2.2} />
              {t.nav.book}
            </Link>
          </div>

          {/* Barre mobile : sélecteur de langue segmenté, burger. À
              l'ouverture, cette barre reste visible AU-DESSUS du panneau :
              c'est le même bouton qui devient croix. */}
          <div className="arc-mnav lg:hidden">
            <LangSwitcher tone="dark" variant="segmented" />
            <LangSwitcher tone="dark" variant="compact" />
            {/* Burger 44 × 44 : deux traits de 2 px (22 px / 14 px),
                alignés sur le bord de fin de ligne, gouttière de 6 px.
                L'ouverture les transforme en croix (rotation ±45°). */}
            <button
              ref={toggleRef}
              type="button"
              className="arc-burger"
              onClick={() => (open ? closeMenu() : openMenu())}
              aria-label={open ? t.a11y.closeMenu : t.common.a11yMenu}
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

    {/* Voile d'assombrissement (clic = fermer) + carte flottante sous la pilule */}
    {menuVisible && (
      <>
        <div
          className={cn("arc-menu-backdrop lg:hidden", open && "is-open")}
          onClick={closeMenu}
          aria-hidden="true"
        />
        <div
          ref={menuRef}
          id="arc-mobile-menu"
          role="dialog"
          aria-modal="true"
          aria-label={t.common.a11yMenu}
          className={cn("arc-menu lg:hidden", open && "is-open")}
        >
          <span className="arc-menu__pattern" aria-hidden="true" />

          <nav className="arc-menu__nav" aria-label={t.common.a11yMenu}>
            {NAV_LINKS.map((l, i) => (
              <Link
                key={l.href}
                href={navHref(l.href)}
                onClick={() => {
                  const hashIndex = l.href.indexOf("#");
                  const hash = hashIndex >= 0 ? `#${l.href.slice(hashIndex + 1)}` : "";
                  setCurrentHash(hash);
                  setActiveSection(hash ? hash.slice(1) : null);
                  closeMenu();
                }}
                className={cn("arc-menu__link", isActive(l.href) && "is-active")}
                /* Cascade : 40 ms d'écart entre les liens. */
                style={{ "--d": `${i * 40}ms` } as CSSProperties}
                aria-current={isActive(l.href) ? (l.href.includes("#") ? "location" : "page") : undefined}
              >
                {/* Index éditorial — décoratif, masqué aux lecteurs d'écran. */}
                <span className="arc-menu__num" aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
                <span className="arc-menu__label">{l.label}</span>
              </Link>
            ))}
          </nav>

          <div className="arc-menu__foot">
            <div className="arc-menu__row">
              <Link href="/vehicules" onClick={closeMenu} className="arc-menu__cta">
                <CalendarCheck className="h-[18px] w-[18px]" strokeWidth={2.2} aria-hidden="true" />
                {t.nav.book}
              </Link>

              {whatsappHref ? (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="WhatsApp"
                  className="arc-menu__icon arc-menu__icon--wa"
                >
                  <WhatsAppGlyph className="h-[22px] w-[22px]" />
                </a>
              ) : null}

              {phoneHref ? (
                <a
                  href={phoneHref}
                  aria-label={fill(t.a11y.callNumber, { phone })}
                  className="arc-menu__icon"
                >
                  <Phone className="h-[22px] w-[22px]" strokeWidth={2} aria-hidden="true" />
                </a>
              ) : null}
            </div>
          </div>
        </div>
      </>
    )}
    </>
  );
}
