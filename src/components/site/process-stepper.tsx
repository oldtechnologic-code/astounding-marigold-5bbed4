"use client";

import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import { useI18n } from "@/components/site/i18n-provider";
import { fill } from "@/lib/messages";
import { cn } from "@/lib/utils";
import "./process-stepper.css";

// ============================================================
// STEPPER « RÉSERVEZ EN 3 ÉTAPES » — reproduction du composant
// Stepper de HorizonX, INVERSÉE pour le registre clair du site :
// l'original pose des éléments blancs sur une carte noire, ici les
// mêmes éléments sont d'encre sur la surface claire de la page. Le fond
// de la section est la surface « warm » de son parent (`data-surface`
// ="warm"), aucune carte n'est ajoutée.
//
// TROIS PIÈCES, dans cet ordre :
//   1. le RAIL — trois cercles de 32 px reliés par deux filets fins
//      (`flex: 1`) qui occupent toute la largeur du conteneur ;
//   2. la COPIE — titre + courte description de l'étape courante,
//      alignés sur le début de la ligne, sous le premier cercle ;
//   3. la NAVIGATION — « Précédent » (texte seul, sans fond) au
//      début, « Continuer » (pilule d'encre, `.btn-primary` du site)
//      à la fin. Sur la dernière étape, le bouton devient « Terminer »
//      et ramène à l'étape 1.
//
// ÉTATS DES CERCLES (attribut `data-status`) : à venir = gris clair
// et numéro ; en cours = encre pleine, point blanc et léger grossissement ;
// terminé = graphite et coche blanche. Le filet parcouru passe à l'encre.
//
// LE GESTE — un seul, ~450 ms, même courbe que le reste du site
// (`--ease-soft`, cubic-bezier(0.22, 1, 0.36, 1)) : le filet se
// remplit, la puce sortante coche (pop) et la suivante s'allume,
// pendant que l'ancien texte sort et que le nouveau entre en fondu
// croisé (les deux se chevauchent brièvement — jamais de séquence).
// « Précédent » rejoue exactement le même geste à l'envers.
// Sous `prefers-reduced-motion`, il ne reste qu'un fondu.
//
// AUCUNE DÉPENDANCE AJOUTÉE : état React + CSS. Aucune donnée, aucun
// appel réseau, aucun scroll — le clic ne re-rend que ce bloc.
//
// ACCESSIBILITÉ — `<ol role="list">` sémantique (une `<li>` par étape,
// nom accessible « Étape n : titre »), `aria-current="step"` sur
// l'étape active, zone de texte en `aria-live="polite"` /
// `aria-atomic="true"`, anneau de focus visible sur les deux boutons.
// RTL : propriétés logiques partout, sens des glissements et ordre des
// boutons inversés par `[dir="rtl"]` (CSS).
// ============================================================

/**
 * Durée du geste complet — strictement alignée sur `process-stepper.css`. */
const MOTION_MS = 450;

/* ============================================================
   TODO — DURÉES DES ÉTAPES (à fournir par l'agence)
   ------------------------------------------------------------
   Chaque étape affiche, sous sa description, une étiquette de durée
   (pastille gris clair, texte noir 70 %). AUCUNE valeur n'est
   inventée ici : la constante reste à `null` tant que les durées
   réelles ne sont pas communiquées, et l'étiquette n'est alors pas
   rendue.

   À FOURNIR — une durée par étape, dans l'unité de votre choix
   (ex. « ≈ 1 min », « 2 min », « immédiat ») :
     1. « Choisissez le lieu et les dates »  → STEP_DURATIONS_TODO[0]
     2. « Choisissez votre voiture »         → STEP_DURATIONS_TODO[1]
     3. « Confirmez et partez »              → STEP_DURATIONS_TODO[2]

   Dès qu'une valeur est renseignée, la pastille apparaît (et la
   hauteur du bloc est déjà réservée par le gabarit `.stepflow__sizer`,
   donc aucun saut de mise en page).
   ============================================================ */
const STEP_DURATIONS_TODO: readonly (string | null)[] = [null, null, null];


/** Sens du geste : `fwd` = vers l'étape suivante, `back` = retour (ou réinitialisation). */
type Direction = "fwd" | "back";

type Step = { title: string; desc: string };

export function ProcessStepper() {
  const { t } = useI18n();
  const steps = t.process.steps;
  const labels = t.process.stepper;
  const last = steps.length - 1;

  const [index, setIndex] = useState(0);
  const [dir, setDir] = useState<Direction>("fwd");
  /** Étape qui sort (fondu croisé) — `null` au repos. */
  const [leaving, setLeaving] = useState<number | null>(null);
  /** Le geste d'entrée ne se joue qu'APRÈS un clic : au chargement, la
      section a déjà son apparition `Reveal` (pas de double animation). */
  const [moved, setMoved] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    [],
  );

  function goTo(next: number, direction: Direction) {
    if (next === index || next < 0 || next > last) return;
    if (timer.current !== null) window.clearTimeout(timer.current);
    setLeaving(index);
    setDir(direction);
    setIndex(next);
    setMoved(true);
    // Le panneau sortant reste monté le temps du fondu croisé, puis il
    // disparaît du DOM (la hauteur ne bouge pas : elle est tenue par le
    // gabarit `.stepflow__sizer`).
    timer.current = window.setTimeout(() => {
      setLeaving(null);
      timer.current = null;
    }, MOTION_MS + 60);
  }

  /** « Continuer » — et « Terminer » sur la dernière étape (retour à 1). */
  function forward() {
    if (index === last) goTo(0, "back");
    else goTo(index + 1, "fwd");
  }

  /** « Précédent » — même geste, à l'envers. */
  function back() {
    goTo(index - 1, "back");
  }

  return (
    <div className="stepflow">
      {/* ---- 1 · LE RAIL : trois cercles, deux filets ---- */}
      <ol className="stepflow__rail" role="list" aria-label={labels.listLabel}>
        {steps.map((step, i) => {
          const status = i < index ? "done" : i === index ? "current" : "todo";
          return (
            <li
              key={i}
              className="stepflow__node"
              data-status={status}
              data-last={i === last ? "true" : undefined}
              aria-current={status === "current" ? "step" : undefined}
            >
              <span className="stepflow__dot" aria-hidden="true">
                <span className="stepflow__num">{i + 1}</span>
                <span className="stepflow__pip" />
                <Check className="stepflow__check" strokeWidth={3} focusable="false" aria-hidden="true" />
              </span>
              <span className="sr-only">{fill(labels.stepLabel, { n: i + 1, title: step.title })}</span>
              {i < last ? (
                <span className="stepflow__line" aria-hidden="true">
                  <span className="stepflow__fill" data-filled={i < index ? "true" : "false"} />
                </span>
              ) : null}
            </li>
          );
        })}
      </ol>

      {/* ---- 2 · LA COPIE : titre + description de l'étape courante ---- */}
      <div className="stepflow__copy" aria-live="polite" aria-atomic="true">
        {/* Gabarit invisible : les TROIS panneaux empilés donnent à la zone
            la hauteur du plus long, dans toutes les langues. Aucun saut de
            mise en page entre les étapes, aucun nombre magique en CSS. */}
        <div className="stepflow__sizer" aria-hidden="true">
          {steps.map((step, i) => (
            <div className="stepflow__panel" key={`sizer-${i}`}>
              <h3 className="stepflow__title">{step.title}</h3>
              <p className="stepflow__desc">{step.desc}</p>
              <StepDuration duration={STEP_DURATIONS_TODO[i]} />
            </div>
          ))}
        </div>

        {leaving !== null ? (
          <StepPanel
            key={`out-${leaving}-${dir}`}
            step={steps[leaving]}
            duration={STEP_DURATIONS_TODO[leaving]}
            n={leaving + 1}
            total={steps.length}
            labels={labels}
            hidden
            className={cn("stepflow__panel--out", dir === "fwd" ? "is-out-fwd" : "is-out-back")}
          />
        ) : null}

        <StepPanel
          key={`in-${index}-${dir}`}
          step={steps[index]}
          duration={STEP_DURATIONS_TODO[index]}
          n={index + 1}
          total={steps.length}
          labels={labels}
          className={moved ? (dir === "fwd" ? "is-in-fwd" : "is-in-back") : undefined}
        />
      </div>

      {/* ---- 3 · LA NAVIGATION ---- */}
      <div className="stepflow__nav">
        {index > 0 ? (
          <button type="button" className="stepflow__ghost" onClick={back}>
            {labels.previous}
          </button>
        ) : null}
        <button type="button" className="btn-primary stepflow__cta" onClick={forward}>
          {index === last ? labels.finish : labels.next}
        </button>
      </div>
    </div>
  );
}

/**
 * Un panneau de copie : compteur d'étape (lu par la région `aria-live`),
 * titre et description. `hidden` = panneau sortant, retiré de l'arbre
 * accessible le temps du fondu croisé (sinon la région annoncerait les
 * deux textes).
 */
function StepPanel({
  step,
  duration,
  n,
  total,
  labels,
  className,
  hidden = false,
}: {
  step: Step;
  /** Durée réelle de l'étape — `null` tant que l'agence ne l'a pas fournie. */
  duration?: string | null;
  n: number;
  total: number;
  labels: { live: string };
  className?: string;
  hidden?: boolean;
}) {
  return (
    <div className={cn("stepflow__panel", className)} aria-hidden={hidden ? "true" : undefined}>
      <p className="sr-only stepflow__count">{fill(labels.live, { n, total })}</p>
      <h3 className="stepflow__title">{step.title}</h3>
      <p className="stepflow__desc">{step.desc}</p>
      <StepDuration duration={duration} />
    </div>
  );
}

/**
 * ÉTIQUETTE DE DURÉE — pastille gris clair, texte noir 70 %, posée sous
 * la description de l'étape. Rendue UNIQUEMENT si une durée réelle est
 * fournie (`STEP_DURATIONS_TODO`) : aucune valeur inventée, aucun
 * espace réservé quand la donnée manque.
 */
function StepDuration({ duration }: { duration?: string | null }) {
  if (!duration) return null;
  return <span className="stepflow__duration">{duration}</span>;
}
