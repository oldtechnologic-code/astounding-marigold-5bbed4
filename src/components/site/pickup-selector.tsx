"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { pickupSpots } from "@/lib/content";
import { requestPickupPreset } from "@/lib/pickup-intent";
import { useI18n } from "@/components/site/i18n-provider";
import { SectionHeading } from "@/components/ui/section-heading";
import { cn } from "@/lib/utils";

/**
 * SÉLECTEUR DE LIEU DE PRISE EN CHARGE — ÉTAPE 1 DU PARCOURS.
 *
 * Le bloc ne s'annonce plus tout seul : il EST l'étape 1 des trois
 * étapes posées par la carte sombre qui le précède (« Réservez en
 * 3 étapes, en 2 minutes »). D'où les deux marqueurs qui ouvrent la
 * section, dans cet ordre :
 *   0. une BARRE DE PROGRESSION — trois segments fins (4 px de haut,
 *      8 px d'écart), le premier au bordeaux de la charte, les deux
 *      autres en gris clair ;
 *   1. un BADGE « Étape 1 sur 3 » — la même information, écrite.
 * Puis le chapeau (sourcil + titre + une phrase), les quatre boutons
 * et le panneau.
 *
 * PRINCIPE : trois registres courts, jamais une carte-promotion.
 *   1. un chapeau (sourcil + titre + une phrase) ;
 *   2. quatre BOUTONS en GRILLE 2 × 2 — Aéroport, Gare, Centre Rabat,
 *      Centre Salé — avec une ligne secondaire en petit gris quand le
 *      lieu se précise (« Rabat-Salé », « Rabat Ville / Agdal ») ;
 *   3. UN SEUL panneau crème, SOUS les boutons, dont le contenu est
 *      remplacé à la sélection. Un seul bouton sélectionné à la fois ;
 *      « Aéroport » l'est par défaut.
 *
 * RTL — barre de progression et grille sont des boîtes flex/grid en
 * propriétés logiques : avec `dir="rtl"` le segment actif passe à
 * droite et l'ordre des boutons s'inverse tout seul, sans aucune
 * position absolue à retourner. La flèche du CTA est une icône
 * (`.rtl-flip`), jamais un caractère « → ».
 *
 * AUCUNE IMAGE : ni photo d'aéroport, ni fond. Le site a déjà son hero ;
 * ce bloc est un outil, il doit se lire en un seul écran.
 *
 * ACCESSIBILITÉ : `role="tablist"` / `tab` / `tabpanel` — le motif
 * attendu pour un sélecteur à panneau unique. Cibles tactiles ≥ 44 px
 * (boutons de lieu et CTA), contraste vérifié pour chaque couple
 * couleur/fond (voir `scripts/check-contrast.mjs`).
 *
 * Le CTA ne change AUCUNE logique de réservation : l'ancre
 * `#reservation` conduit au module existant et `requestPickupPreset`
 * lui transmet le lieu choisi (sans rechargement, sans paramètre
 * d'URL) — le visiteur poursuit sur les dates, son lieu conservé.
 */
export function PickupSelector() {
  const { t } = useI18n();
  const spots = t.pickupZone.spots;
  // « Aéroport » est sélectionné par défaut : c'est le point d'arrivée
  // principal du bassin Rabat–Salé (et l'index 1 du tunnel existant).
  const [active, setActive] = useState(0);
  const tabsRef = useRef<HTMLButtonElement[]>([]);

  /* Navigation au clavier — le motif tablist l'impose : une seule tab est
     dans l'ordre de tabulation, les flèches font le reste. */
  const onKeyDown = (e: React.KeyboardEvent, index: number) => {
    const last = spots.length - 1;
    let next = -1;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = index === last ? 0 : index + 1;
    if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = index === 0 ? last : index - 1;
    if (e.key === "Home") next = 0;
    if (e.key === "End") next = last;
    if (next < 0) return;
    e.preventDefault();
    setActive(next);
    tabsRef.current[next]?.focus();
  };

  const spot = spots[active];
  const meta = pickupSpots[active];
  const Icon = meta?.icon;

  return (
    <section
      id="pickup"
      aria-labelledby="pickup-title"
      data-surface="dark"
      className="pickup-section-root group/pickup bg-background py-14 text-ink sm:py-20"
    >
      <div className="pickup-selector-container mx-auto w-full max-w-[46rem]">
      {/* 0 — BARRE DE PROGRESSION : trois segments de 4 px, écart de
          8 px. Le premier porte le bordeaux de la charte (l'étape en
          cours), les deux suivants un gris clair (les étapes à venir).
          En arabe, la flex s'inverse : le segment actif se lit à droite. */}
      <div
        className="flex gap-2"
        role="progressbar"
        aria-label={t.pickupZone.progressLabel}
        aria-valuenow={1}
        aria-valuemin={1}
        aria-valuemax={3}
      >
        <span className="h-1 flex-1 rounded-full bg-ink" aria-hidden="true" />
        <span className="h-1 flex-1 rounded-full bg-border" aria-hidden="true" />
        <span className="h-1 flex-1 rounded-full bg-border" aria-hidden="true" />
      </div>

      {/* 1 — BADGE « ÉTAPE 1 SUR 3 », centré sous la barre de progression. */}
      <div className="mt-2.5 flex justify-center">
        <p className="inline-flex items-center rounded-full border border-ink/25 bg-surface-muted px-2.5 py-1 text-xs font-medium uppercase leading-none tracking-[0.16em] text-ink">
          {t.pickupZone.stepBadge}
        </p>
      </div>

      {/* 2 — Chapeau centré : composant unique `SectionHeading`. */}
      <div className="mt-4">
        <SectionHeading eyebrow={t.pickupZone.eyebrow} title={t.pickupZone.title} description={t.pickupZone.desc} />
      </div>

      {/* 3 — LES QUATRE BOUTONS, en grille 2 × 2 (deux lignes de texte :
          le lieu, puis sa précision en petit gris). Rayon `rounded-2xl`
          (le jeton cartes du site) : une pilule ne porte pas deux lignes.
          État sélectionné = fond rose clair (`red-soft`) + bordure
          bordeaux, exactement la teinte active du reste du site. */}
      <div
        role="tablist"
        aria-label={t.pickupZone.a11yGroup}
        className="mx-auto mt-7 grid grid-cols-2 gap-2 sm:max-w-[34rem]"
      >
        {spots.map((s, i) => {
          const SpotIcon = pickupSpots[i]?.icon;
          const isActive = i === active;
          return (
            <button
              key={s.id}
              ref={(el) => {
                if (el) tabsRef.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`pickup-tab-${s.id}`}
              aria-selected={isActive}
              aria-controls="pickup-panel"
              tabIndex={isActive ? 0 : -1}
              onClick={() => setActive(i)}
              onKeyDown={(e) => onKeyDown(e, i)}
              className={cn(
                /* Cible tactile : 44 px minimum, jamais moins. */
                "group/tab flex min-h-[44px] w-full flex-col items-center justify-center gap-1 rounded-2xl border px-3 py-2.5 text-center",
                "transition-all duration-200 ease-out",
                "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ink/25 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                isActive
                  ? /* ÉTAT ACTIF — une teinte, pas un aplat : le bordeaux
                       reste un liseré et un texte, le fond n'est que le
                       voile le plus clair de la charte (red-soft). */
                    "border-ink/45 bg-surface-muted text-ink shadow-[0_1px_2px_rgba(10,10,10,0.08),0_8px_18px_-14px_rgba(10,10,10,0.45)]"
                  : "border-border bg-white text-foreground-soft hover:border-brand-fill/55 hover:text-foreground",
              )}
            >
              <span className="flex w-full items-center justify-center gap-1.5">
                {SpotIcon && (
                  <SpotIcon
                    className={cn(
                      "h-3.5 w-3.5 shrink-0 transition-colors duration-200",
                      isActive
                        ? "text-ink"
                        : "text-foreground-faint group-hover/tab:text-ink",
                    )}
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                )}
                <span className="truncate text-[12.5px] font-medium leading-none">
                  {s.short}
                </span>
              </span>
              {/* Ligne secondaire — petit gris ; absente pour les deux
                  centres-ville, dont le nom se suffit. */}\n              {s.sub ? (\n                <span className=\"w-full truncate text-xs leading-none text-foreground-faint\">\n                  {s.sub}\n                </span>\n              ) : null}\n            </button>\n          );\n        })}\n      </div>\n\n      {/* 4 — LE panneau crème. Un seul, SOUS les boutons, remplacé —\n          jamais quatre empilés. */}\n      <div\n        id=\"pickup-panel\"\n        role=\"tabpanel\"\n        aria-labelledby={`pickup-tab-${spot?.id}`}\n        className=\"mx-auto mt-3 sm:max-w-[34rem]\"\n      >\n        <div\n          /* Voile champagne en tête de carte, blanc en bas : la seule\n              matière du bloc, et elle ne coûte aucune image. */\n          className=\"relative overflow-hidden rounded-2xl border border-border bg-background p-3.5 shadow-[var(--shadow-soft)] sm:p-4\"\n        >\n          <span className=\"rule-brand absolute inset-x-0 top-0 h-px\" aria-hidden=\"true\" />\n          {/* `min-h` : les quatre textes n'ont pas la même longueur (un
              titre tient sur une ligne à Rabat, deux à l'Aéroport) ; sans
              ce plancher, la section respire à chaque clic. Le CTA est
              poussé en bas par `mt-auto` : le reste se répartit en air,
              jamais en décalage. */}\n          <div key={spot?.id} className=\"pickup-swap flex min-h-[252px] flex-col sm:min-h-[224px]\">\n            <p className=\"flex items-center gap-1.5 text-xs font-medium uppercase leading-none tracking-[0.18em] text-ink\">\n              {Icon && <Icon className=\"h-3.5 w-3.5 shrink-0\" strokeWidth={2} aria-hidden=\"true\" />}\n              {spot?.name}\n            </p>\n\n            <h3 className=\"mt-1.5 font-heading text-[18px] font-medium leading-[1.25] tracking-heading text-foreground text-balance sm:text-[19px]\">\n              {spot?.title}\n            </h3>\n            <p className=\"mt-1 text-[12.5px] leading-[1.5] text-foreground-soft\">\n              {spot?.desc}\n            </p>\n\n            <ul className=\"mt-2.5 flex flex-col gap-1.5\">\n              {spot?.benefits.map((b) => (\n                <li key={b} className=\"flex items-center gap-2 text-[12.5px] leading-[1.35] text-foreground\">\n                  <span\n                    className=\"flex h-[17px] w-[17px] shrink-0 items-center justify-center rounded-full bg-surface-muted ring-1 ring-ink/20\"\n                    aria-hidden=\"true\"\n                  >\n                    <Check className=\"h-2.5 w-2.5 text-ink\" strokeWidth={3.2} aria-hidden=\"true\" />\n                  </span>\n                  {b}\n                </li>\n              ))}\n            </ul>\n\n            {/* Action : PLEINE LARGEUR du panneau, dans le même satin
                bordeaux qu'avant (`.btn-satin`, coins très arrondis,
                44 px de haut). Elle conduit au module de réservation et
                lui transmet le lieu choisi (sans rechargement) : c'est
                le passage à l'étape 2, dates et véhicule. */}\n            <div className=\"mt-auto flex flex-col gap-1.5 pt-3\">\n              <Link\n                href=\"#reservation\"\n                onClick={() => requestPickupPreset(meta?.bookingIndex ?? -1)}\n                className=\"btn-primary w-full\"\n              >\n                {t.pickupZone.cta}\n                <ArrowRight className=\"rtl-flip h-3.5 w-3.5\" strokeWidth={2.4} aria-hidden=\"true\" />\n              </Link>\n              {/* Ce qui vient ensuite, en petit gris centré — la phrase
                  « Indiquez simplement votre heure d'arrivée » a disparu :
                  l'heure se règle à l'étape 2, pas ici. */}\n              <p className=\"text-center text-xs leading-[1.3] text-foreground-faint\">\n                {t.pickupZone.nextStep}\n              </p>\n            </div>\n          </div>\n        </div>\n      </div>\n    </div>\n  );\n}