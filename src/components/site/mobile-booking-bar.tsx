"use client";

import { useEffect, useState, type MouseEvent as ReactMouseEvent } from "react";
import { createPortal } from "react-dom";
import { ArrowRight, Phone } from "lucide-react";
import { useI18n } from "@/components/site/i18n-provider";
import { WhatsAppGlyph } from "@/components/site/whatsapp-glyph";

const FALLBACK_PHONE = process.env.NEXT_PUBLIC_WHATSAPP || "+212661412759";

/**
 * BARRE D'ACTIONS MOBILE — PILULE FLOTTANTE, TÉLÉPHONE UNIQUEMENT, ACCUEIL.
 * ------------------------------------------------------------
 * Trois gestes à portée de pouce : Appeler, WhatsApp et « Réserver »
 * (avec le prix d'appel). Même langue visuelle que la pilule de la
 * navbar (tokens `--mnav-*` : fond, zellige, liseré dégradé, ombre) —
 * voir premium.css (préfixe `mbp`). « Réserver » conduit au formulaire
 * existant (carte `#reservation`) par le même défilement que le héros.
 * Cachée à partir de 640 px (`sm:hidden`) : le bureau est inchangé.
 */
export function MobileBookingBar({ phone }: { phone?: string }) {
  const { t } = useI18n();
  const callLabel = t.a11y.callAgency;
  const [mounted, setMounted] = useState(false);
  /** Vrai dès que le pied de page entre à l'écran : la pilule s'efface. */
  const [footerVisible, setFooterVisible] = useState(false);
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

  const raw = phone || FALLBACK_PHONE;
  const digits = raw.replace(/[^0-9]/g, "");
  const telHref = `tel:+${digits.replace(/^\+/, "")}`;
  const waHref = `https://wa.me/${digits}?text=${encodeURIComponent(t.common.whatsappMsg)}`;

  const scrollToBooking = (event: ReactMouseEvent<HTMLAnchorElement>) => {
    const card = document.getElementById("reservation");
    if (!card) return;
    event.preventDefault();
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    card.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" });
    if (window.location.hash !== "#reservation") {
      window.history.pushState(null, "", "#reservation");
    }
  };

  if (!mounted) return null;

  return createPortal(
    <div
      className={`mbp fixed z-40 sm:hidden${footerVisible ? " mbp--is-hidden" : ""}`}
      aria-hidden={footerVisible ? true : undefined}
      inert={footerVisible || undefined}
    >
      <div className="mbp__pill">
        {/* Motif zellige : MÊME classe (et même tuile) que la pilule de la navbar. */}
        <i className="arc-nav__zellige" aria-hidden="true" />
        <a href={telHref} aria-label={callLabel} className="mbp__seg">
          <Phone size={22} strokeWidth={1.8} className="mbp__seg-icon" aria-hidden="true" />
          <span className="mbp__seg-label">{t.common.callLabel}</span>
        </a>
        <span className="mbp__sep" aria-hidden="true" />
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
        <a href="#reservation" onClick={scrollToBooking} className="mbp__cta">
          <span className="mbp__cta-text">
            <span className="mbp__cta-price" dir="auto">
              {t.home.stickyPrice}
            </span>
            <span className="mbp__cta-label">{t.common.reserve}</span>
          </span>
          <ArrowRight size={18} strokeWidth={1.5} className="mbp__cta-arrow rtl-flip" aria-hidden="true" />
        </a>
      </div>
    </div>,
    document.body,
  );
}
