"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Reveal — apparition contrôlée au défilement.
 *
 * Jouée UNE seule fois (l'observateur se déconnecte dès la première
 * intersection), jamais de mouvement permanent, jamais de translation
 * qui dépasserait 22 px. Sous `prefers-reduced-motion`, la règle
 * globale de `globals.css` neutralise la transition : le contenu est
 * simplement présent — l'information ne dépend jamais de l'animation.
 *
 * QUATRE VARIANTES, une seule intention : le mouvement est proportionné
 * à ce qu'il révèle. Une carte « se pose » (échelle + glissement), une
 * ligne éditoriale glisse à peine (9 px), un chapeau de titre monte
 * franchement, et le réglage par défaut sert au reste.
 *
 * `delay` alimente `--d` : c'est ce qui produit les révélations
 * EN CASCADE (`staggered`) des grilles — 40 à 80 ms entre deux voisins,
 * jamais plus, sinon la page paraît lente.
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
 * `step` = écart entre deux voisins, `cap` = plafond (au-delà, la
 * dernière carte de la grille arrive après que l'utilisateur a déjà
 * commencé à lire — donc trop tard pour être vue).
 */
export function stagger(index: number, step = 60, cap = 6): number {
  return Math.min(index, cap) * step;
}
