"use client";

import { useEffect, useState, type MouseEvent as ReactMouseEvent } from "react";
import { createPortal } from "react-dom";
import { useI18n } from "@/components/site/i18n-provider";

/**
 * BARRE DE RÉSERVATION FIXE — TÉLÉPHONE UNIQUEMENT, PAGE D'ACCUEIL.
 * ------------------------------------------------------------
 * Un seul geste visible en permanence : le bouton rouge « Réserver »
 * (52 px) accompagné du prix d'appel. Il conduit au formulaire existant
 * (carte `#reservation`) par le même défilement que le héros.
 * Cachée à partir de 640 px (`sm:hidden`) : le bureau est inchangé.
 */
export function MobileBookingBar() {
  const { t } = useI18n();
  /* Rendu dans <body> (portail) : un ancêtre de la page peut créer un bloc
     englobant pour les éléments `fixed` et ancrer la barre au bas du
     document au lieu de l'écran. Montée côté client uniquement. */
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  /* Même logique que le bouton du héros : ancre conservée (sans JS ou si
     le formulaire est absent, le navigateur fait le travail), défilement
     en douceur avec JS, et réécriture de l'URL pour que chaque clic
     refasse le geste. */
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
      className="fixed inset-x-0 bottom-0 z-30 border-t border-black/[0.06] bg-white/[0.97] shadow-[0_-8px_24px_-12px_rgba(8,8,10,0.18)] backdrop-blur-md sm:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
    >
      <div className="mx-auto flex h-[76px] max-w-md items-center justify-between gap-4 px-5">
        <p className="min-w-0 text-[14px] leading-tight text-ink" dir="auto">
          {t.home.stickyPrice}
        </p>
        <a
          href="#reservation"
          onClick={scrollToBooking}
          className="inline-flex h-[52px] shrink-0 items-center justify-center rounded-xl bg-red px-8 text-[15px] font-semibold tracking-[-0.01em] text-white transition-colors duration-200 active:bg-red-deep focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-red/35 focus-visible:ring-offset-2"
        >
          {t.common.reserve}
        </a>
      </div>
    </div>,
    document.body,
  );
}
