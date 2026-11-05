"use client";

import { useI18n } from "@/components/site/i18n-provider";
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

export function ProcessStepper() {
  const { t } = useI18n();
  const steps = t.process.steps;
  const labels = t.process.stepper;

  return (
    <section
      id="processus"
      aria-labelledby="process-title"
      data-surface="dark"
      className="process-section-root group/process bg-background py-14 text-ink sm:py-20"
    >
      <ol className="frise" aria-label={labels.listLabel}>
      {steps.map((step, index) => (
        <li key={index} className="frise__step" data-last={index === steps.length - 1 ? "true" : undefined}>
          <span className="frise__num" aria-hidden="true">
            {pad(index + 1)}
          </span>
          <div className="frise__body">
            <h3 className="frise__title">{step.title}</h3>
            <p className="frise__desc">{step.desc}</p>
            {STEP_DURATIONS_TODO[index] ? (
              <span className="frise__duration">{STEP_DURATIONS_TODO[index]}</span>
            ) : null}
            <span className="sr-only">{fill(labels.stepLabel, { n: index + 1, title: step.title })}</span>
          </div>
        </li>
      ))}
      </ol>
    </section>
  );
}
