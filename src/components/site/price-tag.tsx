"use client";

import { cn } from "@/lib/utils";
import { useI18n } from "@/components/site/i18n-provider";
import { formatMAD } from "@/lib/format";

/**
 * PRIX « MAD / JOUR » — une seule étiquette partagée.
 *
 * Même rendu que les cartes de la page résultats : le montant en police
 * display, noir, gras (« 300 MAD ») et l'unité en petit gris (« / jour »).
 * Les classes sont celles de la page flotte (`.fleet-card__price` /
 * `__amount` / `__per`) : un seul point de vérité visuel, jamais de
 * valeur en dur.
 *
 * Aucune donnée n'est calculée ici : `amount` est le tarif journalier
 * déjà lu dans les données. Montant absent, nul ou non fini → aucune
 * étiquette (plutôt pas de prix qu'un prix faux).
 */
export function PriceTag({
  amount,
  className,
}: {
  amount: number | null | undefined;
  className?: string;
}) {
  const { t, locale } = useI18n();
  if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0) return null;
  return (
    <p className={cn("fleet-card__price fleet-price-tag", className)}>
      <strong className="fleet-card__amount fleet-price-tag__amount tnum">
        {formatMAD(amount, locale)}
      </strong>
      <span className="fleet-card__per fleet-price-tag__per">{t.home.fleetCardPerDay}</span>
    </p>
  );
}
