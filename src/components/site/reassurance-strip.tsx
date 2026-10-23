"use client";

import { useI18n } from "@/components/site/i18n-provider";

/**
 * RÉASSURANCES — VERSION DISCRÈTE.
 *
 * Les quatre engagements du site existent en TROIS poids (brief) :
 *   · complet (icône + texte) → héros et carte de réservation ;
 *   · discret → ici : petits textes muted, sans icône, sans encadré,
 *     sans pastille. Une seule ligne de lecture sous la carte de
 *     réservation.
 *
 * Les libellés sont ceux de `t.reassurance.items` : aucune phrase n'est
 * réécrite, aucune n'est retirée. Le bandeau n'est plus une section
 * sombre (il ne crée donc ni rupture de surface ni respiration
 * concurrente) : c'est un filet de texte rattaché à la réservation.
 */
export function ReassuranceStrip() {
  const { t } = useI18n();
  return (
    <div className="reassurance-strip" role="note" aria-label={t.reassurance.label}>
      <ul className="reassurance-strip__list mx-auto flex max-w-7xl px-4 sm:px-6 lg:px-8">
        {t.reassurance.items.map((label) => (
          <li key={label} className="reassurance-strip__item">
            {label}
          </li>
        ))}
      </ul>
    </div>
  );
}
