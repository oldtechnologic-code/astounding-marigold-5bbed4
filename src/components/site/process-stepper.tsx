"use client";

import { useRef } from "react";
import * as m from "framer-motion/m";
import { useTransform, type MotionValue } from "framer-motion";
import { useI18n } from "@/components/site/i18n-provider";
import { MotionBoundary } from "@/components/motion/motion-boundary";
import { useScrollDraw } from "@/components/motion/scroll-tilt";
import { fill } from "@/lib/messages";
import "./process-stepper.css";

/* ============================================================
   « COMMENT ÇA MARCHE » — FRISE VERTICALE (surface `light`)
   ------------------------------------------------------------
   Les trois étapes sont désormais TOUTES visibles, empilées :
   un très grand numéro à gauche (typographie de titre), une ligne
   de liaison CONTINUE qui les traverse, le titre et la description
   à droite. Rien d'autre.

   Ce composant ne porte que la structure : les textes viennent de
   `t.process.steps` (inchangés), le nom accessible du rail de
   `t.process.stepper.listLabel`. Aucune donnée, aucun lien, aucun
   prix. La ligne de liaison est un simple pseudo-élément CSS : elle
   s'arrête d'elle-même à la dernière étape (masquée sur la
   dernière puce), donc elle reste continue sans nombre magique.

   L'ancien rail horizontal (une étape à la fois + Précédent /
   Continuer) est remplacé par cette lecture linéaire : le geste
   n'apportait aucune information que la frise ne donne d'un coup
   d'œil, et le brief demande une frise.
   ============================================================ */

/* Durées des étapes — AUCUNE valeur inventée : la constante reste à
   `null` tant que l'agence ne les a pas communiquées, et l'étiquette
   n'est alors pas rendue. */
const STEP_DURATIONS_TODO: readonly (string | null)[] = [null, null, null];

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/* ------------------------------------------------------------
   TRACÉ AU DÉFILEMENT (Framer Motion, `useScrollDraw`)
   La frise se « parcourt » : à mesure que la page défile, un filet rouge
   descend le long de la ligne de liaison et chaque numéro passe au rouge
   de marque quand le filet l'atteint. Dans les deux sens : en remontant,
   le tracé se retire.

   C'est un calque AJOUTÉ (`aria-hidden`) par-dessus la frise d'origine :
   sans JavaScript, avant le chargement du moteur ou en mouvement réduit,
   la frise est exactement celle d'avant (numéros à l'encre, ligne grise).
   Seules `transform: scaleY()` et `opacity` changent.
   ------------------------------------------------------------ */
function FriseStep({
  index,
  count,
  last,
  active,
  progress,
  title,
  desc,
  duration,
  srLabel,
}: {
  index: number;
  count: number;
  last: boolean;
  active: boolean;
  progress: MotionValue<number>;
  title: string;
  desc: string;
  duration: string | null;
  srLabel: string;
}) {
  // La frise est découpée en `count` parts égales : l'étape s'allume au début
  // de sa part, puis son filet descend jusqu'à l'étape suivante.
  const start = index / count;
  const end = (index + 1) / count;
  const lit = useTransform(progress, (p) => clamp01((p - start) / 0.05));
  const drawn = useTransform(progress, (p) => clamp01((p - start - 0.05) / (end - start - 0.05)));
  const number = pad(index + 1);

  return (
    <li className="frise__step" data-last={last ? "true" : undefined}>
      {active && !last ? <m.span className="frise__fill" aria-hidden="true" style={{ scaleY: drawn }} /> : null}
      <span className="frise__num" aria-hidden="true">
        {number}
        {active ? (
          <m.span className="frise__num-on" style={{ opacity: lit }}>
            {number}
          </m.span>
        ) : null}
      </span>
      <div className="frise__body">
        <h3 className="frise__title">{title}</h3>
        <p className="frise__desc">{desc}</p>
        {duration ? <span className="frise__duration">{duration}</span> : null}
        <span className="sr-only">{srLabel}</span>
      </div>
    </li>
  );
}

export function ProcessStepper() {
  const { t } = useI18n();
  const steps = t.process.steps;
  const labels = t.process.stepper;
  const ref = useRef<HTMLOListElement | null>(null);
  const { active, progress } = useScrollDraw(ref);

  return (
    <MotionBoundary>
      <ol ref={ref} className="frise" aria-label={labels.listLabel}>
        {steps.map((step, index) => (
          <FriseStep
            key={index}
            index={index}
            count={steps.length}
            last={index === steps.length - 1}
            active={active}
            progress={progress}
            title={step.title}
            desc={step.desc}
            duration={STEP_DURATIONS_TODO[index] ?? null}
            srLabel={fill(labels.stepLabel, { n: index + 1, title: step.title })}
          />
        ))}
      </ol>
    </MotionBoundary>
  );
}
