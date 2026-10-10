"use client";

import { Car, KeyRound, MapPinned, type LucideIcon } from "lucide-react";
import { useI18n } from "@/components/site/i18n-provider";
import { Reveal, stagger } from "@/components/site/reveal";

// ============================================================
// DEUX SECTIONS MOBILES UNIQUEMENT (`sm:hidden`, comme la barre
// de réservation fixe) — le bureau reste porté par
// `AdvantagesSection` et `ProcessSection`.
//
// Registre : fond blanc, TITRES NOIRS TRÈS GROS (`arc-title-jumbo`,
// le seul registre au-dessus du plafond des titres de section), puis
// deux traitements opposés d'une même promesse :
//   1. « Plus qu'une location » — trois blocs numérotés 01–03,
//      filets fins entre les lignes, aucun encart : l'énumération
//      tient seule la page ;
//   2. « Roulez en 3 étapes » — trois cartes gris très clair
//      (`surface-muted`), ombre légère (`shadow-soft`), pastille
//      ronde rouge à icône blanche : le parcours se lit d'un coup.
//
// AUCUNE DONNÉE MÉTIER ici : les textes viennent des dictionnaires
// (`moreThanARental` / `ride3Steps` dans lib/messages.ts), FR comme
// AR, avec la bascule RTL gérée par le thème (flex + marges logiques).
// ============================================================

/**
 * « Plus qu'une location » — trois blocs numérotés (01, 02, 03),
 * titre et courte phrase. Le numéro est en bordeaux (la signature),
 * aligné sur la première ligne du titre ; un filet sépare les blocs.
 */
export function MoreThanARentalSection() {
  const { t } = useI18n();
  return (
    <section className="section-y bg-background sm:hidden">
      <div className="mx-auto max-w-7xl px-4">
        <Reveal variant="lead">
          <h2 className="arc-title-jumbo">{t.moreThanARental.title}</h2>
        </Reveal>

        <ol className="mt-7">
          {t.moreThanARental.items.map((item, idx) => (
            <li key={idx}>
              <Reveal variant="line" delay={stagger(idx)} className={idx > 0 ? "border-t border-border" : ""}>
                <div className="flex items-start gap-4 py-5">
                  <span
                    className="tnum w-[2.6rem] shrink-0 pt-[3px] text-[1.85rem] font-extrabold leading-none tracking-[-0.03em] text-red"
                    aria-hidden="true"
                  >
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <div className="min-w-0">
                    <h3 className="arc-block-title text-[1.06rem] text-foreground">{item.title}</h3>
                    <p className="mt-1.5 text-[13.5px] leading-[1.6] text-foreground-soft">{item.desc}</p>
                  </div>
                </div>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/** Icônes des trois étapes — un symbole par geste, jamais décoratif. */
const RIDE_STEP_ICONS: LucideIcon[] = [MapPinned, Car, KeyRound];

/**
 * « Roulez en 3 étapes » — trois cartes gris très clair, ombre
 * légère, pastille ronde rouge à icône blanche (10,36:1 sur le
 * bordeaux), titre et phrase.
 */
export function Ride3StepsSection() {
  const { t } = useI18n();
  return (
    <section className="section-y bg-background sm:hidden">
      <div className="mx-auto max-w-7xl px-4">
        <Reveal variant="lead">
          <h2 className="arc-title-jumbo">{t.ride3Steps.title}</h2>
        </Reveal>

        <ol className="mt-7 grid gap-3">
          {t.ride3Steps.steps.map((step, idx) => {
            const Icon = RIDE_STEP_ICONS[idx];
            return (
              <li key={idx}>
                <Reveal variant="card" delay={stagger(idx)}>
                  <article className="flex items-start gap-3.5 rounded-2xl bg-surface-muted p-4 shadow-soft">
                    <span
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-red text-white"
                      aria-hidden="true"
                    >
                      <Icon className="h-[18px] w-[18px]" strokeWidth={2} />
                    </span>
                    <div className="min-w-0 pt-0.5">
                      <h3 className="arc-block-title text-[1.04rem] text-foreground">{step.title}</h3>
                      <p className="mt-1.5 text-[13px] leading-[1.6] text-foreground-soft">{step.desc}</p>
                    </div>
                  </article>
                </Reveal>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
