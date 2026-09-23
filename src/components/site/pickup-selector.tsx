"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { pickupSpots } from "@/lib/content";
import { requestPickupPreset } from "@/lib/pickup-intent";
import { useI18n } from "@/components/site/i18n-provider";
import { Eyebrow } from "@/components/site/eyebrow";
import { cn } from "@/lib/utils";

/**
 * SÉLECTEUR DE LIEU DE PRISE EN CHARGE — compact, Rabat–Salé seulement.
 *
 * PRINCIPE : trois registres courts, jamais une carte-promotion.
 *   1. un chapeau (sourcil + titre + une phrase) ;
 *   2. quatre PILULES — deux colonnes sur mobile, une colonne sur
 *      desktop — et non quatre cartes empilées ;
 *   3. UN SEUL panneau, dont le contenu est remplacé à la sélection.
 *
 * COMPACITÉ : le cahier des charges fixe ~380–470 px au total sur mobile.
 * Chaque registre est donc borné : titre à 20 px (jamais le 2,2 rem des
 * sections), pilules à 44 px de haut (la cible tactile minimale, pas un
 * bouton d'appel), panneau à ~250 px grâce à un `min-h` qui absorbe les
 * écarts de longueur entre les quatre textes — la section ne « saute »
 * pas quand on change de lieu.
 *
 * AUCUNE IMAGE : ni photo d'aéroport, ni fond. Le site a déjà son hero ;
 * ce bloc est un outil, il doit se lire en un seul écran. (La bannière
 * promo « Réservations en 2 minutes » n'appartient pas au sélecteur :
 * elle précède le chapeau dans la même section — voir `PickupSection`.)
 *
 * ACCESSIBILITÉ : `role="tablist"` / `tab` / `tabpanel` — le motif attendu
 * pour un sélecteur à panneau unique. La flèche du CTA est une icône et
 * non un caractère « → » : elle se retourne en RTL (`.rtl-flip`).
 */
export function PickupSelector() {
  const { t } = useI18n();
  const spots = t.pickupZone.spots;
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
    <div className="mx-auto w-full max-w-[46rem]">
      {/* 1 — Chapeau : sourcil, titre, une phrase. Rien de plus. */}
      <Eyebrow>{t.pickupZone.eyebrow}</Eyebrow>
      {/* LE CRAN COMPACT DE L'ÉCHELLE DES TITRES. C'était la dernière taille
          écrite à la main du site : `font-display` extrabold à 1,22/1,5/1,65
          rem, quand le bandeau qui ouvre la MÊME section mesurait
          1,44/1,6/1,63 fois ce titre selon le palier — les deux ne suivaient
          aucune règle commune. Le titre passe donc sur la classe maison
          `.arc-section-title--compact` (même famille, même graisse, même
          interlettre que le titre du bandeau ; 80 % de sa taille, palier par
          palier), et le bandeau porte `.arc-section-title` : les deux titres
          de la zone « prise en charge » ne peuvent plus diverger. Le corps ne
          bouge pas sur téléphone (1,22 → 1,28 rem, +1 px) et s'accorde un cran
          de plus au-dessus (1,5 → 1,52 ; 1,65 → 1,76 rem). */}
      <h2 className="arc-section-title arc-section-title--compact mt-1.5 text-foreground">
        {t.pickupZone.title}
      </h2>
      <p className="mt-1 text-[12.5px] leading-[1.4] text-foreground-soft sm:text-[13px]">
        {t.pickupZone.desc}
      </p>

      {/* 2 + 3 — Pilules à gauche (dessous, sur mobile), panneau unique à
          droite. Sur desktop le sélecteur passe en colonne : la section
          reste un bandeau, jamais un bloc éditorial de 800 px. */}
      <div className="mt-2.5 grid gap-2 lg:mt-4 lg:grid-cols-[minmax(0,13rem)_minmax(0,1fr)] lg:gap-4">
        <div
          role="tablist"
          aria-label={t.pickupZone.a11yGroup}
          /* Pas d'`aria-orientation` : la grille est 2 × 2 sur mobile et
             une colonne sur desktop. Les quatre flèches sont gérées, donc
             l'orientation n'a pas à être annoncée. */
          className="grid grid-cols-2 gap-2 lg:grid-cols-1 lg:gap-1.5"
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
                  "group/tab flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-full border px-3 py-2 text-[12.5px] font-semibold leading-none",
                  "transition-all duration-200 ease-out",
                  "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-red/25 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                  isActive
                    ? /* ÉTAT ACTIF — une teinte, pas un aplat : le bordeaux
                         reste un liseré et un texte, le fond n'est que le
                         voile le plus clair de la charte (red-soft). */
                      "border-red/45 bg-red-soft text-red-deep shadow-[0_1px_2px_rgba(94,12,24,0.08),0_8px_18px_-14px_rgba(94,12,24,0.45)]"
                    : "border-border bg-white text-foreground-soft hover:border-gold/55 hover:text-foreground",
                )}
              >
                {SpotIcon && (
                  <SpotIcon
                    className={cn(
                      "h-3.5 w-3.5 shrink-0 transition-colors duration-200",
                      isActive
                        ? "text-red-deep"
                        : "text-foreground-faint group-hover/tab:text-gold-deep",
                    )}
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                )}
                <span className="truncate">{s.short}</span>
              </button>
            );
          })}
        </div>

        {/* 3 — LE panneau. Un seul, remplacé — jamais quatre empilés. */}
        <div
          id="pickup-panel"
          role="tabpanel"
          aria-labelledby={`pickup-tab-${spot?.id}`}
          /* Voile champagne en tête de carte, blanc en bas : la seule
              matière du bloc, et elle ne coûte aucune image. */
          className="relative overflow-hidden rounded-2xl border border-border bg-gradient-to-b from-gold-soft/45 via-white to-white p-3.5 shadow-[var(--shadow-soft)] sm:p-4"
        >
          {/* Liseré de signature : la seule trace d'or du bloc, en haut. */}
          <span className="rule-gold absolute inset-x-0 top-0 h-px" aria-hidden="true" />
          {/* `min-h` : les quatre textes n'ont pas la même longueur ; sans
              lui, la section respire à chaque clic. */}
          <div key={spot?.id} className="pickup-swap flex min-h-[228px] flex-col sm:min-h-[212px]">
            <p className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase leading-none tracking-[0.18em] text-red-deep">
              {Icon && <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />}
              {spot?.name}
            </p>

            <h3 className="mt-1.5 font-display text-[15.5px] font-bold leading-[1.25] tracking-[-0.02em] text-foreground text-balance sm:text-[16.5px]">
              {spot?.title}
            </h3>
            <p className="mt-1 text-[12.5px] leading-[1.5] text-foreground-soft">
              {spot?.desc}
            </p>

            <ul className="mt-2.5 flex flex-col gap-1.5">
              {spot?.benefits.map((b) => (
                <li key={b} className="flex items-center gap-2 text-[12.5px] leading-[1.35] text-foreground">
                  <span
                    className="flex h-[17px] w-[17px] shrink-0 items-center justify-center rounded-full bg-red-soft ring-1 ring-red/20"
                    aria-hidden="true"
                  >
                    <Check className="h-2.5 w-2.5 text-red-deep" strokeWidth={3.2} aria-hidden="true" />
                  </span>
                  {b}
                </li>
              ))}
            </ul>

            {/* Action : le CTA conduit au module de réservation et lui
                transmet le lieu choisi (sans rechargement). */}
            <div className="mt-auto flex flex-col gap-1 pt-2.5 sm:flex-row sm:items-center sm:gap-3 sm:pt-3">
              <Link
                href="#reservation"
                onClick={() => requestPickupPreset(meta?.bookingIndex ?? -1)}
                className="btn-satin inline-flex h-11 w-full items-center justify-center gap-2 rounded-full px-5 text-[13px] font-semibold text-white focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-red/35 focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:w-auto"
              >
                {spot?.cta}
                <ArrowRight className="rtl-flip h-3.5 w-3.5" strokeWidth={2.4} aria-hidden="true" />
              </Link>
              <p className="text-[11px] leading-[1.3] text-foreground-faint sm:pb-0.5">
                {spot?.note}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
