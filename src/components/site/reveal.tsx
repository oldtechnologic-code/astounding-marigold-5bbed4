"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Reveal — apparition contrôlée au défilement.
 *
 * UN SEUL GESTE POUR TOUT LE SITE : fondu + translation verticale
 * courte (9 à 16 px selon la variante). Jamais d'échelle, jamais de
 * translation latérale, jamais de flou — ce sont eux qui donnent
 * l'impression d'une page qui « bouge » au lieu d'une page qui
 * apparaît.
 *
 * Jouée UNE seule fois (l'observateur se déconnecte dès la première
 * intersection), jamais de mouvement permanent. Sous
 * `prefers-reduced-motion`, la règle globale de `globals.css`
 * neutralise la transition : le contenu est simplement présent —
 * l'information ne dépend jamais de l'animation.
 *
 * QUATRE VARIANTES, une seule intention : la course est proportionnée
 * à ce qu'elle révèle. Une carte glisse de 16 px, une ligne éditoriale
 * de 9 px (listes à filets), un chapeau de titre de 14 px, et le
 * réglage par défaut sert au reste.
 *
 * `delay` alimente `--d` : c'est ce qui produit les révélations
 * EN CASCADE (`staggered`) des grilles. La cascade est TOUJOURS bornée
 * (voir `stagger`) : sans plafond, la dernière carte d'une grille
 * arrive après que l'utilisateur a déjà commencé à lire.
 */
export type RevealVariant = "default" | "card" | "line" | "lead" | "none";

const VARIANT_CLASS: Record<RevealVariant, string> = {
  default: "",
  card: "reveal--card",
  line: "reveal--line",
  lead: "reveal--lead",
  none: "",
};

export function Reveal({
  children,
  delay = 0,
  variant = "default",
  className,
}: {
  children: ReactNode;
  delay?: number;
  variant?: RevealVariant;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Environnement sans IntersectionObserver : on affiche sans attendre.
    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
          }
        }
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.04 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      data-visible={visible ? "true" : "false"}
      className={cn("reveal", variant !== "none" && VARIANT_CLASS[variant], className)}
      style={{ "--d": `${delay}ms` } as CSSProperties}
    >
      {children}
    </div>
  );
}

/**
 * Délai de cascade : une seule formule pour tout le site.
 * `step` = écart entre deux voisins (60 ms — assez pour que l'œil lise
 * un ordre, assez court pour que la grille reste un seul événement),
 * `cap` = plafond : 5 × 60 = 300 ms. Au-delà, la dernière carte de la
 * grille arrive après que l'utilisateur a déjà commencé à lire — donc
 * trop tard pour être vue.
 */
export const STAGGER_STEP = 60;
export const STAGGER_CAP = 5;

export function stagger(index: number, step = STAGGER_STEP, cap = STAGGER_CAP): number {
  return Math.min(Math.max(index, 0), cap) * step;
}
