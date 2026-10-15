"use client";

import { usePathname } from "next/navigation";
import { stripLocale } from "@/lib/i18n-routing";
import { useEffect, useState } from "react";
import { useI18n } from "@/components/site/i18n-provider";
import { WhatsAppGlyph } from "@/components/site/whatsapp-glyph";
import { cn } from "@/lib/utils";
import type { Dictionary } from "@/lib/messages";

const PHONE = process.env.NEXT_PUBLIC_WHATSAPP || "+212661412759";

/**
 * Bouton flottant WhatsApp.
 *
 * Intégré au système : même vert que les autres points de contact, ombre
 * basse, aucune animation rebondissante. Il respecte la safe-area iOS et
 * s'efface là où il recouvrirait un champ de saisie ou l'action principale
 * (tunnel de réservation, console de réservation du hero) — un raccourci
 * ne doit jamais coûter un clic.
 *
 * GABARIT — 52 × 52 px (au-dessus de la cible tactile minimale de 44 px),
 * à 16 px du bord droit et à 96 px du bas (au-dessus de la barre fixe) :
 * il ne recouvre jamais le bouton principal d'une section. En bas de
 * page, un dégagement de 164 px (voir `app/layout.tsx`) garantit que la
 * dernière action peut être amenée au-dessus de lui.
 */
export function FloatingWhatsApp({ phone }: { phone?: string }) {
  const { t } = useI18n();
  // Chemin sans préfixe de langue (/en/vehicules → /vehicules).
  const pathname = stripLocale(usePathname());
  const number = (phone || PHONE).replace(/[^0-9]/g, "");
  const href = `https://wa.me/${number}?text=${encodeURIComponent(t.common.whatsappMsg)}`;

  // Écrans où le formulaire occupe le bas de l'écran : on s'efface.
  const isBookingFlow = pathname.startsWith("/reservation/") && !pathname.startsWith("/reservation/confirme");
  if (isBookingFlow) return null;

  return <FloatingWhatsAppButton href={href} pathname={pathname} t={t} />;
}

/**
 * Tant que la console de réservation (#reservation) traverse la bande basse
 * de l'écran — celle qu'occupe le bouton — le raccourci s'efface en douceur
 * puis revient. Il ne recouvre ainsi jamais un champ ni l'action principale.
 */
function FloatingWhatsAppButton({ href, pathname, t }: { href: string; pathname: string; t: Dictionary }) {
  const [yields, setYields] = useState(false);
  const isHome = pathname === "/";

  useEffect(() => {
    const evaluate = () => {
      const consoleEl = document.getElementById("reservation");
      if (!consoleEl) {
        setYields(false);
        return;
      }
      const rect = consoleEl.getBoundingClientRect();
      // Bande du bouton : bas de l'écran (96 px + bouton 52 px + air 16 px).
      const bandTop = window.innerHeight - 164;
      setYields(rect.top < window.innerHeight && rect.bottom > bandTop);
    };
    let raf = 0;
    const schedule = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(evaluate);
    };
    evaluate();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [pathname]);

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={t.common.a11yWhatsapp}
      aria-hidden={yields}
      tabIndex={yields ? -1 : 0}
      // z-40 : sous l'en-tête et son menu (z-50), jamais par-dessus la navigation.
      // 52 × 52 px, à 16 px du bord droit — la MÊME position sur mobile et
      // sur grand écran (plus de `sm:right-6` qui l'éloignait du bord).
      className={cn(
        "fixed right-4 z-40 inline-flex h-[52px] w-[52px] items-center justify-center rounded-full bg-[#1FA855] text-white shadow-[0_2px_4px_rgba(8,8,10,0.16),0_12px_28px_-14px_rgba(8,8,10,0.5)] ring-1 ring-black/10 ring-inset transition-[filter,box-shadow,transform,opacity] duration-300 ease-out hover:-translate-y-0.5 hover:brightness-[1.06] hover:shadow-[0_4px_8px_rgba(8,8,10,0.18),0_20px_40px_-16px_rgba(8,8,10,0.6)] active:scale-95 active:translate-y-0",
        // Accueil sur téléphone : le bouton passe AU-DESSUS de la barre
        // fixe « Réserver » (76 px + 16 px d'air). Ailleurs : 16 px du bas.
        // Le raccourci WhatsApp vit désormais dans la barre fixe mobile :
        // on masque le bouton flottant en doublon sur téléphone.
        isHome
          ? "bottom-[calc(96px_+_env(safe-area-inset-bottom,_0px))] max-sm:hidden"
          : "bottom-[calc(96px_+_env(safe-area-inset-bottom,_0px))]",
      )}
      style={yields ? { opacity: 0, pointerEvents: "none" } : undefined}
    >
      <WhatsAppGlyph className="h-6 w-6" />
    </a>
  );
}
