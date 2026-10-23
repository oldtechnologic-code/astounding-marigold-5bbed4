"use client";

import { CreditCard, MessageCircle, Receipt, CalendarCheck } from "lucide-react";
import { useI18n } from "@/components/site/i18n-provider";
import { Reveal } from "@/components/site/reveal";

/**
 * BANDE DE RÉASSURANCE UNIQUE — quatre engagements, une seule ligne sur
 * desktop (4 colonnes), grille 2×2 sur mobile. Remplace « Plus qu'une
 * location », « Pourquoi nous choisir » et la rangée de chiffres.
 * Fond clair, filets fins ; icônes dans un cercle de 48 px à contour fin
 * (1 px, navy 14 %), fond transparent, trait fin 1,5 px en --neutral-4.
 * Marges logiques (RTL natif).
 */
const ICONS = [Receipt, CalendarCheck, MessageCircle, CreditCard];

export function ReassuranceStrip() {
  const { t } = useI18n();
  return (
    <section aria-label={t.reassurance.label} className="reassurance-strip" data-surface="dark">
      <div className="mx-auto max-w-6xl px-4 py-6 md:px-6 md:py-8">
        <Reveal variant="line">
          {/* Carte blanche sur la surface « warm » : le filet et l'ombre
              viennent de `--surface-warm-border` (warm-surface.css). */}
          <ul className="on-warm-card grid grid-cols-2 gap-3 rounded-2xl p-4 md:grid-cols-4 md:gap-4 md:p-5">
            {t.reassurance.items.map((label, i) => {
              const Icon = ICONS[i] ?? Receipt;
              return (
                <li key={label} className="flex items-center gap-3">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[hsl(var(--navy)/0.14)] bg-transparent text-ink">
                    <Icon className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
                  </span>
                  <span className="text-[13px] font-medium leading-snug text-foreground md:text-[14px]">{label}</span>
                </li>
              );
            })}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}
