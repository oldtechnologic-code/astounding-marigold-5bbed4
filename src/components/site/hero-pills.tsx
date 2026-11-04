"use client";

import { fill } from "@/lib/messages";
import { useI18n } from "./i18n-provider";

/**
 * Indicateur du carrousel du héros : trois pastilles, sous le texte du
 * visuel 01, en retrait dans le visuel aéroport et en bas du visuel 03.
 *
 *   · inactive — point de 6 px, blanc 40 % ;
 *   · active   — pilule de 32 × 6 px, fond blanc 25 %, remplissage rouge
 *                (--brand-fill) qui progresse au rythme exact de l'autoplay
 *                (piloté par requestAnimationFrame dans le hook du
 *                carrousel, jamais par setInterval) ;
 *   · largeur animée sur 300 ms, ombre portée très légère ;
 *   · zone tactile 44 × 24 px, `aria-current` sur la pastille active,
 *     `aria-label` traduit (« Visuel 1 sur 3 »).
 *
 * Le composant ne calcule rien : il affiche l'index courant et laisse le
 * remplissage se faire via la variable `--hero-pill-progress` (0 → 1)
 * posée sur la section par la boucle rAF.
 */
export function HeroPills({
  index,
  count,
  select,
}: {
  index: number;
  count: number;
  select: (index: number) => void;
}) {
  const { t } = useI18n();
  return (
    <div className="hero-pills" role="group" aria-label={t.a11y.heroImages}>
      {Array.from({ length: count }, (_, i) => (
        <button
          key={i}
          type="button"
          className="hero-pill"
          data-active={i === index ? "true" : "false"}
          aria-current={i === index ? "true" : undefined}
          aria-label={fill(t.a11y.heroImageN, { n: i + 1, total: count })}
          onClick={() => select(i)}
        >
          <span className="hero-pill__track" aria-hidden="true">
            <span className="hero-pill__fill" />
          </span>
        </button>
      ))}
    </div>
  );
}
