"use client";

import { useEffect, useState, type MouseEvent as ReactMouseEvent } from "react";
import { createPortal } from "react-dom";
import { ArrowRight, Phone } from "lucide-react";
import { useI18n } from "@/components/site/i18n-provider";
import { WhatsAppGlyph } from "@/components/site/whatsapp-glyph";

const FALLBACK_PHONE = process.env.NEXT_PUBLIC_WHATSAPP || "+212661412759";

/**
 * BARRE D'ACTIONS MOBILE — PILULE FLOTTANTE, TÉLÉPHONE UNIQUEMENT.
 * -------------------------------------------------------------
 * Sur l'accueil : Appeler, WhatsApp et « Réserver » vers #reservation.
 * Sur /aeroport : « Organiser mon arrivée » vers #arrivee et WhatsApp.
 * Même coque visuelle (voir premium.css, préfixe `mbp`) ; cachée à partir
 * de 640 px.
 *
 * UN SEUL BOUTON PRINCIPAL PAR ÉCRAN (brief, point 1). La barre reste en
 * place, mais son bouton « Réserver » s'efface tant que le héros ou la
 * carte de réservation est à l'écran (IntersectionObserver sur
 * `[data-reserve-primary]` et `#reservation`), ainsi que devant tout CTA
 * qui porte déjà un « Réserver » (carrousel, carte du recommandeur).
 * « Appeler » et « WhatsApp » restent disponibles. Le pied de page, lui,
 * efface la pilule entière : elle n'a plus rien à faire là.
 */
export function MobileBookingBar({
  phone,
  whatsappNumber,
  arrival,
}: {
  phone?: string;
  whatsappNumber?: string;
  /** Variante /aeroport : même pilule, avec l'action d'arrivée et WhatsApp. */
  arrival?: { label: string; whatsappHref: string };
}) {
  const { t } = useI18n();
  const isAirport = Boolean(arrival);
  const callLabel = t.a11y.callAgency;
  const [mounted, setMounted] = useState(false);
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
  /** Vrai quand le héros ou la carte de réservation occupe l'écran :
   *  leurs propres boutons dorés tiennent le rôle de CTA principal, le
   *  bouton « Réserver » de la pilule se retire (la pilule reste). */
  const [reserveZoneVisible, setReserveZoneVisible] = useState(false);
  useEffect(() => setMounted(true), []);

  // Le pied de page réserve la hauteur de la pilule : la classe est posée
  // sur <body> tant que la barre existe (accueil, téléphone uniquement).
  useEffect(() => {
    if (!mounted) return;
    document.body.classList.add("arc-has-mobile-bar");
    return () => document.body.classList.remove("arc-has-mobile-bar");
  }, [mounted]);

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

  // Même règle pour le bouton principal et les lignes de réassurance du
  // bloc de réservation (marqués `data-booking-cta`) : dès qu'ils entrent
  // dans l'écran, la pilule s'efface — un seul geste de réservation à la
  // fois, et jamais recouvert par la barre.
  useEffect(() => {
    if (!mounted || typeof IntersectionObserver === "undefined") return;
    const zones = Array.from(document.querySelectorAll<HTMLElement>(isAirport ? "[data-airport-cta]" : "[data-booking-cta]"));
    if (zones.length === 0) return;
    const visible = new Set<Element>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.add(entry.target);
          else visible.delete(entry.target);
        }
        setBookingCtaVisible(visible.size > 0);
      },
      { threshold: 0.25 },
    );
    zones.forEach((zone) => observer.observe(zone));
    return () => observer.disconnect();
  }, [mounted, isAirport]);

  // HÉROS + CARTE DE RÉSERVATION : ce sont les deux zones qui portent le
  // bouton doré « Réserver » en haut de page. Tant que l'une d'elles est
  // visible, la pilule masque SON bouton (elle ne disparaît pas : appeler
  // et WhatsApp restent à portée de pouce).
  useEffect(() => {
    if (!mounted || isAirport || typeof IntersectionObserver === "undefined") return;
    const zones = Array.from(document.querySelectorAll<HTMLElement>("[data-reserve-primary]"));
    const reservation = document.getElementById("reservation");
    if (reservation) zones.push(reservation);
    if (zones.length === 0) return;
    const visible = new Set<Element>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.add(entry.target);
          else visible.delete(entry.target);
        }
        setReserveZoneVisible(visible.size > 0);
      },
      { threshold: 0.12 },
    );
    zones.forEach((zone) => observer.observe(zone));
    return () => observer.disconnect();
  }, [mounted, isAirport]);

  const raw = phone || FALLBACK_PHONE;
  const digits = raw.replace(/[^0-9]/g, "");
  const telHref = `tel:+${digits.replace(/^\+/, "")}`;
  const waDigits = (whatsappNumber || raw).replace(/[^0-9]/g, "");
  const waHref = arrival?.whatsappHref || `https://wa.me/${waDigits}?text=${encodeURIComponent(t.common.whatsappMsg)}`;

  const scrollToAnchor = (event: ReactMouseEvent<HTMLAnchorElement>, id: string) => {
    const card = document.getElementById(id);
    if (!card) return;
    event.preventDefault();
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    card.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" });
    if (window.location.hash !== `#${id}`) {
      window.history.pushState(null, "", `#${id}`);
    }
  };

  if (!mounted) return null;

  /* Deux niveaux de retrait :
     · la PILULE entière s'efface devant le pied de page (`inert` retire
       alors ses liens de l'ordre de tabulation) ;
     · son bouton « Réserver » seul se retire quand un autre bouton
       principal est déjà à l'écran. Le bouton n'est pas rendu du tout :
       il quitte aussi l'ordre de tabulation, sans piège au clavier. */
  const hidden = footerVisible;
  const reserveHidden =
    !isAirport && (reserveZoneVisible || bookingCtaVisible || fleetCtaVisible || advisorCtaVisible);
  const whatsappAction = (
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
  );

  return createPortal(
    <div
      className={`mbp fixed z-40 sm:hidden${isAirport ? " mbp--airport" : ""}${hidden ? " mbp--is-hidden" : ""}${reserveHidden ? " mbp--reserve-hidden" : ""}`}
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
            <a href={telHref} aria-label={callLabel} className="mbp__seg">
              <Phone size={22} strokeWidth={1.8} className="mbp__seg-icon" aria-hidden="true" />
              <span className="mbp__seg-label">{t.common.callLabel}</span>
            </a>
            <span className="mbp__sep" aria-hidden="true" />
            {whatsappAction}
            {reserveHidden ? null : (
              <a href="#reservation" onClick={(event) => scrollToAnchor(event, "reservation")} className="mbp__cta">
                <span className="mbp__cta-text">
                  <span className="mbp__cta-price" dir="auto">{t.home.stickyPrice}</span>
                  <span className="mbp__cta-label">{t.common.reserve}</span>
                </span>
                <ArrowRight size={18} strokeWidth={1.5} className="mbp__cta-arrow rtl-flip" aria-hidden="true" />
              </a>
            )}
          </>
        )}
      </div>
    </div>,
    document.body,
  );
}
