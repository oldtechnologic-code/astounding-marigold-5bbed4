"use client";

import { usePathname } from "next/navigation";
import { useI18n } from "@/components/site/i18n-provider";
import { WhatsAppGlyph } from "@/components/site/whatsapp-glyph";

const PHONE = process.env.NEXT_PUBLIC_WHATSAPP || "+212661412759";

/**
 * Bouton flottant WhatsApp.
 *
 * Intégré au système : même vert que les autres points de contact, ombre
 * basse, aucune animation rebondissante. Il respecte la safe-area iOS et
 * s'efface là où il recouvrirait un champ de saisie ou l'action principale
 * (page de réservation) — un raccourci ne doit jamais coûter un clic.
 */
export function FloatingWhatsApp({ phone }: { phone?: string }) {
  const { t } = useI18n();
  const pathname = usePathname();
  const number = (phone || PHONE).replace(/[^0-9]/g, "");
  const href = `https://wa.me/${number}?text=${encodeURIComponent(t.common.whatsappMsg)}`;

  // Écrans où le formulaire occupe le bas de l'écran : on s'efface.
  const isBookingFlow = pathname.startsWith("/reservation/") && !pathname.startsWith("/reservation/confirme");
  if (isBookingFlow) return null;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={t.common.a11yWhatsapp}
      // z-40 : sous l'en-tête et son menu (z-50), jamais par-dessus la navigation.
      className="fixed right-4 z-40 inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#1FA855] text-white shadow-lift ring-1 ring-black/10 transition-[filter,box-shadow,transform] duration-200 hover:brightness-105 hover:shadow-deep active:scale-95 sm:right-6"
      style={{ bottom: "calc(1rem + env(safe-area-inset-bottom, 0px))" }}
    >
      <WhatsAppGlyph className="h-6 w-6" />
    </a>
  );
}
