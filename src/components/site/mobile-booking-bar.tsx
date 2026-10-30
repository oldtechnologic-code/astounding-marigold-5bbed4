"use client";

import { useEffect, useState, type MouseEvent as ReactMouseEvent } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { ArrowRight, Phone } from "lucide-react";
import { useI18n } from "@/components/site/i18n-provider";
import { WhatsAppGlyph } from "@/components/site/whatsapp-glyph";
import { stripLocale } from "@/lib/i18n-routing";
import { formatNumber } from "@/lib/format";
import { configuredTelNumber, configuredWhatsAppDigits } from "@/lib/contact-links";
import { fill } from "@/lib/messages";

/**
 * BARRE D'ACTIONS MOBILE — PILULE FLOTTANTE, TÉLÉPHONE UNIQUEMENT.
 * -------------------------------------------------------------
 * Sur l'accueil : Appeler, WhatsApp et « Réserver » vers #reservation.
 * Sur /aeroport : « Organiser mon arrivée » vers #arrivee et WhatsApp.
 * Même coque visuelle (voir premium.css, préfixe `mbp`) ; cachée à partir
 * de 640 px. Elle reste masquée tant que le bouton « Réserver » du Hero est
 * visible à l'écran (IntersectionObserver), puis apparaît en fondu.
 */
export function MobileBookingBar({
  phone,
  whatsappNumber,
  arrival,
  startingPrice,
}: {
  phone?: string;
  whatsappNumber?: string;
  /** Variant /aeroport: same pill, with the arrival action and WhatsApp. */
  arrival?: { label: string; whatsappHref: string };
  /** Minimum daily rate from currently bookable vehicles; null means no price label. */
  startingPrice?: number | null;
}) {
  const { t, locale } = useI18n();
  const startingPriceLabel =
    typeof startingPrice === "number" && Number.isFinite(startingPrice) && startingPrice > 0
      ? fill(t.homeExtra.fromPricePerDay, { price: formatNumber(startingPrice, locale) })
      : null;
  const pathname = stripLocale(usePathname());
  const isReservationPage = pathname.startsWith("/reservation");
  const isAirport = Boolean(arrival);
  const callLabel = t.a11y.callAgency;
  const [mounted, setMounted] = useState(false);
  /** Vrai tant que le bouton « Réserver » du Hero est visible à l'écran :
   *  initialisé à `!isAirport` pour éviter tout flash au premier rendu en haut de page. */
  const [heroCtaVisible, setHeroCtaVisible] = useState(() => !isAirport);
  /** Vrai dès que le pied de page entre à l'écran : la pilule s'efface. */
  const [footerVisible, setFooterVisible] = useState(false);
  /** Vrai quand le bloc prix + « Réserver » du carrousel est à l'écran :
   *  la pilule s'efface pour ne pas doubler l'action. */
  const [fleetCtaVisible, setFleetCtaVisible] = useState(false);
  /** Vrai quand la carte du véhicule recommandé (« Trouvez votre voiture
   *  idéale ») est à l'écran : elle porte son propre « Réserver », la
   *  pilule s'efface donc aussi. La carte n'existe qu'après le clic sur
   *  « Voir ma recommandation » : un MutationObserver la rattache. */
  const [advisorCtaVisible, setAdvisorCtaVisible] = useState(false);
  /** Vrai quand le bouton principal ou les lignes de réassurance du bloc
   *  de réservation sont à l'écran : la pilule les recouvrirait (elle est
   *  fixée en bas), elle s'efface selon la règle déjà en place. */
  const [bookingCtaVisible, setBookingCtaVisible] = useState(false);
  useEffect(() => setMounted(true), []);

  // Le pied de page réserve la hauteur de la pilule : la classe est posée
  // sur <body> tant que la barre existe (accueil, téléphone uniquement).
  useEffect(() => {
    if (!mounted || isReservationPage) return;
    document.body.classList.add("arc-has-mobile-bar");
    return () => document.body.classList.remove("arc-has-mobile-bar");
  }, [mounted, isReservationPage]);

  // Masque la barre fixe du bas tant que le CTA de réservation du Hero
  // est visible, puis la révèle dès qu'il sort du viewport.
  useEffect(() => {
    if (!mounted) return;
    if (isAirport || typeof IntersectionObserver === "undefined") {
      setHeroCtaVisible(false);
      return;
    }

    let observer: IntersectionObserver | null = null;
    let currentTarget: HTMLElement | null = null;

    const attach = () => {
      const target =
        document.querySelector<HTMLElement>("[data-hero-root]") ??
        document.querySelector<HTMLElement>(
          '[data-hero-root] [data-active="true"] [data-hero-cta]',
        ) ??
        document.querySelector<HTMLElement>("[data-hero-root] [data-hero-cta]");
      if (!target) {
        currentTarget = null;
        observer?.disconnect();
        setHeroCtaVisible(false);
        return;
      }
      if (target === currentTarget) return;
      currentTarget = target;
      observer?.disconnect();
      observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (entry) setHeroCtaVisible(entry.isIntersecting);
        },
        { threshold: 0.01 },
      );
      observer.observe(target);
    };

    attach();
    const heroRoot = document.querySelector("[data-hero-root]") ?? document.body;
    const mutations = new MutationObserver(attach);
    mutations.observe(heroRoot, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["data-active"],
    });

    return () => {
      mutations.disconnect();
      observer?.disconnect();
    };
  }, [mounted, isAirport]);

  // Masquage doux quand le pied de page est visible, réaffichage dès
  // qu'il sort de l'écran — un seul observateur, aucun écouteur de
  // défilement.
  useEffect(() => {
    if (!mounted || typeof IntersectionObserver === "undefined") return;
    const footer = document.querySelector<HTMLElement>("[data-site-footer]");
    if (!footer) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setFooterVisible(entry.isIntersecting);
      },
      { threshold: 0.08 },
    );
    observer.observe(footer);
    return () => observer.disconnect();
  }, [mounted]);

  // Même principe pour le bloc prix + « Réserver » de « Notre flotte » :
  // c'est LUI qu'on observe (et non la section entière) — il est stable,
  // sous la piste du carrousel, donc jamais déplacé par le défilement
  // horizontal des cartes. Seuil bas : la pilule s'efface dès que la
  // rangée entre dans l'écran, et revient dès qu'elle en sort.
  useEffect(() => {
    if (!mounted || isAirport || typeof IntersectionObserver === "undefined") return;
    const block = document.querySelector<HTMLElement>(".fleet-focus .fleet-slide__info");
    if (!block) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setFleetCtaVisible(entry.isIntersecting);
      },
      { threshold: 0.25 },
    );
    observer.observe(block);
    return () => observer.disconnect();
  }, [mounted, isAirport]);

  // Le même principe pour la carte recommandée : elle apparaît APRÈS un
  // clic, donc on (re)branche l'observateur dès que l'ancre entre dans le
  // DOM — aucun écouteur de défilement.
  useEffect(() => {
    if (!mounted || isAirport || typeof IntersectionObserver === "undefined") return;
    let observer: IntersectionObserver | null = null;
    let target: HTMLElement | null = null;
    const attach = () => {
      const el = document.querySelector<HTMLElement>("[data-advisor-reserve-anchor]");
      if (!el || el === target) return;
      target = el;
      observer?.disconnect();
      observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (entry) setAdvisorCtaVisible(entry.isIntersecting);
        },
        { threshold: 0.25 },
      );
      observer.observe(el);
    };
    attach();
    const mutations = new MutationObserver(attach);
    mutations.observe(document.body, { childList: true, subtree: true });
    return () => {
      mutations.disconnect();
      observer?.disconnect();
    };
  }, [mounted, isAirport]);

  // Masque la barre fixe du bas pendant que la carte de réservation
  // (`#reservation` / `[data-booking-card]`), son panneau plein écran de lieu
  // ou ses actions sont visibles dans l'écran.
  useEffect(() => {
    if (!mounted || typeof IntersectionObserver === "undefined") return;
    const selector = isAirport
      ? "[data-airport-cta]"
      : '#reservation, [data-booking-card], [data-booking-cta], .booking-onboarding[data-booking-active="true"]';
    const visible = new Set<Element>();
    const observed = new Set<Element>();
    const sync = () => {
      const sheetOpen = Boolean(
        document.querySelector(".booking-location-layer, .hbb-layer"),
      );
      const anyVisible = Array.from(visible).some(
        (el) => el instanceof HTMLElement && el.offsetHeight > 0,
      );
      setBookingCtaVisible(sheetOpen || anyVisible);
    };
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.add(entry.target);
          else visible.delete(entry.target);
        }
        sync();
      },
      { threshold: 0.01 },
    );
    const attach = () => {
      const next = new Set<Element>(document.querySelectorAll(selector));
      for (const el of observed) {
        if (!next.has(el)) {
          observer.unobserve(el);
          observed.delete(el);
          visible.delete(el);
        }
      }
      for (const el of next) {
        if (!observed.has(el)) {
          observer.observe(el);
          observed.add(el);
        }
      }
      sync();
    };
    attach();
    const mutations = new MutationObserver(attach);
    mutations.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["data-booking-active"],
    });
    return () => {
      mutations.disconnect();
      observer?.disconnect();
    };
  }, [mounted, isAirport]);

  const raw = phone?.trim() || process.env.NEXT_PUBLIC_CONTACT_PHONE?.trim() || "";
  const telNumber = configuredTelNumber(raw);
  const telHref = telNumber ? `tel:${telNumber}` : null;
  const waDigits = configuredWhatsAppDigits(
    whatsappNumber?.trim() || process.env.NEXT_PUBLIC_WHATSAPP?.trim() || raw,
  );
  const arrivalWaDigits = arrival?.whatsappHref.match(/wa\.me\/([0-9]+)/)?.[1] || "";
  const hasWhatsApp = arrival ? Boolean(configuredWhatsAppDigits(arrivalWaDigits)) : Boolean(waDigits);
  const waHref = arrival?.whatsappHref
    || (waDigits
      ? `https://wa.me/${waDigits}?text=${encodeURIComponent(t.common.whatsappMsg)}`
      : null);

  const scrollToAnchor = (event: ReactMouseEvent<HTMLAnchorElement>, id: string) => {
    const card = document.getElementById(id);
    if (!card || card.offsetHeight === 0) return;
    event.preventDefault();
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    card.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" });
    if (window.location.hash !== `#${id}`) {
      window.history.pushState(null, "", `#${id}`);
    }
  };

  if (!mounted || isReservationPage) return null;

  /* Un seul « Réserver » à l'écran : la pilule reste masquée tant que le
     bouton « Réserver » du Hero est visible, ainsi que devant les autres CTA
     de réservation et le pied de page. `inert` retire ses liens de la tabulation. */
  const hidden =
    heroCtaVisible ||
    footerVisible ||
    bookingCtaVisible ||
    (!isAirport && (fleetCtaVisible || advisorCtaVisible));

  const whatsappAction = hasWhatsApp && waHref ? (
    <a
      href={waHref}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={t.common.a11yWhatsapp}
      className="mbp__seg mbp__seg--wa"
    >
      <span className="mbp__wa-ico">
        <WhatsAppGlyph className="mbp__wa-glyph" />
        <i className="mbp__dot" aria-hidden="true" />
      </span>
      <span className="mbp__seg-label">{t.common.whatsappLabel}</span>
    </a>
  ) : null;

  return createPortal(
    <div
      className={`mbp fixed z-40 sm:hidden${isAirport ? " mbp--airport" : ""}${hidden ? " mbp--is-hidden" : ""}`}
      aria-hidden={hidden ? true : undefined}
      inert={hidden || undefined}
    >
      <div className="mbp__pill">
        {/* Même coque, même doré et même glyphe WhatsApp que la barre d'accueil. */}
        <i className="arc-nav__zellige" aria-hidden="true" />
        {arrival ? (
          <>
            <a href="#arrivee" onClick={(event) => scrollToAnchor(event, "arrivee")} className="mbp__cta">
              <span className="mbp__cta-text"><span className="mbp__cta-label">{arrival.label}</span></span>
              <ArrowRight size={18} strokeWidth={1.5} className="mbp__cta-arrow rtl-flip" aria-hidden="true" />
            </a>
            {whatsappAction}
          </>
        ) : (
          <>
            {telHref ? (
              <a href={telHref} aria-label={callLabel} className="mbp__seg">
                <Phone size={22} strokeWidth={1.8} className="mbp__seg-icon" aria-hidden="true" />
                <span className="mbp__seg-label">{t.common.callLabel}</span>
              </a>
            ) : null}
            {telHref && whatsappAction ? <span className="mbp__sep" aria-hidden="true" /> : null}
            {whatsappAction}
            <a href="#reservation" onClick={(event) => scrollToAnchor(event, "reservation")} className="mbp__cta">
              <span className="mbp__cta-text">
                {startingPriceLabel ? (
                  <span className="mbp__cta-price" dir="auto">{startingPriceLabel}</span>
                ) : null}
                <span className="mbp__cta-label">{t.common.reserve}</span>
              </span>
              <ArrowRight size={18} strokeWidth={1.5} className="mbp__cta-arrow rtl-flip" aria-hidden="true" />
            </a>
          </>
        )}
      </div>
    </div>,
    document.body,
  );
}
