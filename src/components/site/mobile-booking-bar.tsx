"use client";

import { useEffect, useState, type MouseEvent as ReactMouseEvent } from "react";
import { createPortal } from "react-dom";
import { Phone } from "lucide-react";
import { useI18n } from "@/components/site/i18n-provider";
import { WhatsAppGlyph } from "@/components/site/whatsapp-glyph";

const FALLBACK_PHONE = process.env.NEXT_PUBLIC_WHATSAPP || "+212661412759";

/**
 * BARRE D'ACTIONS FIXE — TÉLÉPHONE UNIQUEMENT, PAGE D'ACCUEIL.
 * ------------------------------------------------------------
 * Trois gestes toujours à portée de pouce : Appeler, WhatsApp et le bouton
 * principal « Réserver » (avec le prix d'appel). « Réserver » conduit au
 * formulaire existant (carte `#reservation`) par le même défilement que le
 * héros. Présentation uniquement : aucune logique de réservation ici.
 * Cachée à partir de 640 px (`sm:hidden`) : le bureau est inchangé.
 */
export function MobileBookingBar({ phone }: { phone?: string }) {
  const { t, locale } = useI18n();
  const callLabel = locale === "ar" ? "اتصل بالوكالة" : locale === "en" ? "Call the agency" : "Appeler l'agence";
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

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
      className="premium-sticky-bar fixed inset-x-0 bottom-0 z-30 sm:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
    >
      <div className="mx-auto flex h-[76px] max-w-md items-center gap-2.5 px-4">
        <a href={telHref} aria-label={callLabel} className="premium-sticky-bar__icon">
          <Phone className="h-5 w-5" aria-hidden="true" />
        </a>
        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t.common.a11yWhatsapp}
          className="premium-sticky-bar__icon premium-sticky-bar__icon--wa"
        >
          <WhatsAppGlyph className="h-5 w-5" />
        </a>
        <a href="#reservation" onClick={scrollToBooking} className="premium-sticky-bar__cta">
          <span className="premium-sticky-bar__price" dir="auto">
            {t.home.stickyPrice}
          </span>
          <span className="premium-sticky-bar__label">{t.common.reserve}</span>
        </a>
      </div>
    </div>,
    document.body,
  );
}
