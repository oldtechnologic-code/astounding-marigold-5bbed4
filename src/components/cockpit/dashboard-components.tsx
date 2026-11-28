"use client";

/* ============================================================
   COMPOSANTS DU TABLEAU DE BORD
   ------------------------------------------------------------
   Chacun correspond à UN bloc de l'écran et à UNE question :
   · KpiCard     → « comment va l'activité ? »
   · ActionItem  → « que dois-je faire maintenant ? »
   · DataRow     → « que se passe-t-il cette semaine ? »
   · FleetSplit  → « de quoi est faite ma flotte ? »
   · PlanningGantt → « qu'est-ce qui bloque dans 3 jours ? »
   ============================================================ */

import * as React from "react";
import { cn } from "@/lib/utils";
import { AppIcon, type AppIconName } from "@/components/shared/app-icon";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeader } from "@/components/shared/page-header";
import { Amount } from "@/components/shared/semantic-colors";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/shared/badges";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  AGING_TIER_BAR,
  AGING_TIER_TEXT,
  Delta,
  MetricRow,
  PlateBadge,
  Sparkline,
  StackedBar,
  agingTier,
  toneBar,
  toneDot,
  toneSoft,
  toneText,
  type AgingTier,
} from "./ck-primitives";
import type {
  ActionItemData,
  ActionKind,
  FleetSlice,
  KpiData,
  Locale,
  MovementRow,
  PlanningDay,
  PlanningRow,
  Tone,
} from "@/lib/cockpit/dashboard-types";
import {
  compactMAD,
  formatCount,
  formatKpiValue,
  formatMAD,
  localized,
  plural,
  splitClientName,
} from "@/lib/cockpit/dashboard-cockpit";

const tr = (record: Record<Locale, string>, lang: Locale) => record[lang] ?? record.fr;

/* ==================================================================
   1. KPI CELL — une cellule de la bande unique « Le Pouls »
   ------------------------------------------------------------------
   Étape 1 (dashboard pro) : les 5 cartes séparées deviennent UNE
   bande bordée (`ck-card` portée par la grille parente), 5 cellules
   séparées par des filets 1 px `--ck-line`. Structure constante par
   cellule : tuile 28 px + libellé 12 px / 600 gris foncé (variante A,
   2 lignes max) + sparkline
   20 px à droite (≥ sm) · valeur 30 px tabulaire · delta + période
   + pied sur UNE seule ligne (rognée, texte complet en `title`).
   Hauteur mesurée : 121 px bureau (12 + 28 + 8 + 33 + 4 + 24 +
   12 ; la rangée delta fait 24 px — pastille 23 px + alignement
   baseline — et non 22 px comme estimé avant mesure).
   La cellule ne porte AUCUNE bordure colorée : seuls la tuile et
   le delta sont teintés. Pas d'effet de survol : la cellule n'est
   pas interactive, la bande est une seule carte.
   ================================================================== */
/** Rôle visuel de chaque KPI : icône + ton de la tuile. Mapping
    d'affichage par identifiant (les données ne portent pas le rôle). */
const KPI_TILE: Record<KpiData["id"], { icon: AppIconName; tone: Tone }> = {
  revenue: { icon: "cash", tone: "success" },
  occupancy: { icon: "mileage", tone: "info" },
  available: { icon: "fleet", tone: "success" },
  unpaid: { icon: "invoice", tone: "danger" },
  active: { icon: "calendar", tone: "info" },
};
/** Filets de la bande, par position (0–4, ordre API inchangé).
    Verticaux dès `md:` ; horizontaux seulement sur la 2e rangée du
    palier 3 colonnes (`md:`) — à `xl:` (5 colonnes, une rangée) ils
    disparaissent. `border-s` est logique (RTL OK). `divide-x` ne
    convient pas : en grille à retour à la ligne il mettrait un
    filet au début de chaque rangée. En dessous de `md:` (2 col.),
    aucun filet : la bande reste une grille espacée. */
const KPI_DIVIDER: Record<number, string> = {
  0: "",
  1: "md:border-s md:border-ck-line",
  2: "md:border-s md:border-ck-line",
  3: "md:border-t md:border-ck-line xl:border-s xl:border-t-0",
  4: "md:border-s md:border-t md:border-ck-line xl:border-t-0",
};
export function KpiCard({
  kpi,
  lang,
  loading,
  index = 0,
}: {
  kpi: KpiData;
  lang: Locale;
  loading?: boolean;
  /** Position 0–4 dans la bande (filets). */
  index?: number;
}) {
  if (loading) {
    // Squelette calé sur la cellule chargée (étape 1) : mêmes classes
    // de conteneur, mêmes hauteurs de lignes — 121 px bureau (valeur
    // 33 px, pastille delta 24 px), 115 px mobile (valeur 28 px,
    // pastille seule 23 px). La pastille du squelette est `h-6`
    // (24 px) dès `sm:` et 23 px en dessous : la vraie rangée delta
    // mesure 24,3 px au bureau (pastille 23 px + alignement baseline
    // avec le texte) mais 23 px sur mobile (pastille seule) — un
    // `h-[22px]` donnait 119 px et un saut de 2 px au chargement.
    // La sparkline du squelette est masquée sous `sm:`, comme la
    // vraie. L'ancien écart démo (176 px chargée vs squelette) a
    // disparu avec la carte : squelette et bande ont la même hauteur.
    return (
      <div className={cn("flex min-w-0 flex-col gap-2 bg-ck-surface p-3", KPI_DIVIDER[index] ?? "")}>
        <div className="flex min-w-0 items-center gap-2">
          <Skeleton className="size-7 shrink-0 rounded-ck-sm" />
          <Skeleton className="h-2.5 min-w-0 flex-1" />
          <Skeleton className="hidden h-5 w-16 shrink-0 sm:block" />
        </div>
        <div className="min-w-0">
          <Skeleton className="h-7 w-32 sm:h-[33px]" />
          <div className="mt-1 flex items-baseline gap-x-1.5">
            <Skeleton className="h-[23px] w-14 shrink-0 rounded-ck-sm sm:h-6" />
            {/* Sous `sm:`, la cellule chargée ne montre que la pastille
                (comparaison + pied masqués) : la barre suit, sinon le
                squelette serait plus large que le contenu réel. */}
            <Skeleton className="h-4 min-w-0 flex-1 max-sm:hidden" />
          </div>
        </div>
      </div>
    );
  }

  const value = formatKpiValue(kpi);
  const isMoney = kpi.format === "mad";
  const compact = isMoney ? compactMAD(kpi.value) : null;
  const hasDelta = typeof kpi.delta === "number";
  const compare = kpi.compareLabel ? tr(kpi.compareLabel, lang) : null;
  const foot = kpi.foot ? tr(kpi.foot, lang) : null;
  const contextTitle = [compare, foot].filter(Boolean).join(" · ");

  return (
    <div className={cn("flex min-w-0 flex-col gap-2 bg-ck-surface p-3", KPI_DIVIDER[index] ?? "")}>
      {/* Ligne 1 : tuile + libellé, sparkline à droite (≥ sm). Le
          libellé peut tenir sur 2 lignes sans grandir la rangée
          (2 × 14 px = tuile 28 px). */}
      <div className="flex min-w-0 items-center gap-2">
        <span
          className={cn(
            "flex size-7 shrink-0 items-center justify-center rounded-ck-sm",
            toneSoft(KPI_TILE[kpi.id].tone),
          )}
          aria-hidden="true"
        >
          <AppIcon name={KPI_TILE[kpi.id].icon} size="sm" />
        </span>
        <p className="min-w-0 flex-1 text-ck-meta font-semibold text-ck-muted line-clamp-2" title={tr(kpi.label, lang)}>
          {tr(kpi.label, lang)}
        </p>
        {kpi.spark && kpi.spark.length > 1 ? (
          <Sparkline
            points={kpi.spark}
            /* Direction ardoise : la sparkline reprend le ton de la
               tuile (jamais neutre) — les 5 courbes sont vives. */
            tone={KPI_TILE[kpi.id].tone}
            width={64}
            height={20}
            className="hidden shrink-0 sm:block"
          />
        ) : null}
      </div>

      <div className="min-w-0">
        <p
          className={cn(
            "flex items-baseline gap-1 truncate",
            // La taille mobile du KPI vit dans tokens.css (media query),
            // pas dans une classe arbitraire : une seule source de vérité.
            "ck-kpi",
            // Passe premium (phase 3) : resserrement typographique des
            // grands chiffres — la valeur reste tabulaire (`ck-num` en
            // aval), seule l'interlettrage change.
            "tracking-[-0.015em]",
            kpi.tone === "danger" && "text-ck-danger",
          )}
          title={compact ? compact.full : value}
          dir="ltr"
        >
          {compact && isMoney ? (
            <span className="inline-flex items-baseline gap-1">
              <span className="ck-num">{compact.value.split("\u00A0MAD")[0]}</span>
              <span className="text-ck-meta font-medium text-ck-muted">MAD</span>
            </span>
          ) : (
            value
          )}
        </p>
        {/* Ligne delta / contexte : une seule ligne, rognée — le texte
            complet reste accessible en `title`. Sous `sm:`, seuls la
            pastille delta (ou le pied quand il n'y a pas de delta)
            sont visibles : à 2 colonnes, comparaison + pied rognés
            ensemble ne laissaient que des fragments illisibles
            (« v · T. »). Sans delta ni contexte, la ligne n'est pas
            rendue : la grille étire la cellule et les valeurs restent
            alignées (contenu calé en haut). */}
        {hasDelta || compare || foot ? (
          <div
            className="mt-1 flex min-w-0 items-baseline gap-x-1.5 overflow-hidden whitespace-nowrap"
            title={contextTitle || undefined}
          >
            {hasDelta ? (
              <>
                {/* Étape 7 — `dir="ltr"` sur la pastille : c'est un nombre
                    (« +8 % », « −3 pt »). Sans isolation, l'algorithme
                    bidi la réordonne en arabe (« % 8+ », « pt 3− »,
                    flèche du mauvais côté). Même convention que les
                    valeurs, montants et plaques du dashboard. */}
                <span dir="ltr" className="inline-flex shrink-0">
                  <Delta value={kpi.delta ?? null} unit={kpi.deltaUnit} invert={kpi.id === "unpaid"} />
                </span>
                {compare ? (
                  <span className="min-w-0 truncate text-ck-meta text-ck-muted max-sm:hidden">{compare}</span>
                ) : null}
              </>
            ) : null}
            {foot ? (
              <>
                {hasDelta && compare ? (
                  <span aria-hidden="true" className="shrink-0 text-ck-meta text-ck-muted max-sm:hidden">
                    ·
                  </span>
                ) : null}
                {/* `cn()` est interdit ici : tailwind-merge voit deux
                    classes `text-*` (`text-ck-meta` = taille 12 px,
                    `text-ck-subtle` = couleur) et supprime la première
                    — le pied passait à 14 px et la rangée à 25,5 px. */}
                <span
                  className={`min-w-0 truncate text-ck-meta text-ck-muted${hasDelta ? " max-sm:hidden" : ""}`}
                >
                  {foot}
                </span>
              </>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}

/* ==================================================================
   2. ACTION ITEM — une ligne = un problème = une action
   ------------------------------------------------------------------
   Variante A : 3 zones — (a) icône + titre 14 px / 600 encre +
   détail 13 px gris foncé ; (b) pastille d'ancienneté + montant
   en gras, empilés ; (c) un seul bouton d'action. L'âge quitte le
   titre (il y était collé en petit rouge) et devient une pastille
   au ton de la sévérité (voir `AgePill`). Colonne de gravité
   (3 px). Le bouton est TOUJOURS visible (jamais au survol seul :
   un comptoir travaille au clavier et au doigt).
   ================================================================== */
const ACTION_ICON: Record<ActionKind, AppIconName> = {
  late_return: "fleet",
  unpaid: "invoice",
  maintenance: "maintenance",
  infraction: "infraction",
  document: "calendar",
  claim: "claims",
};

const SEVERITY_TONE: Record<ActionItemData["severity"], Tone> = {
  critical: "danger",
  high: "warning",
  medium: "neutral",
};
/** Pastille d'ancienneté (variante A) : l'âge quitte le titre et
    devient une pastille au ton de la sévérité (`toneSoft`, mapping
    unique — aucune teinte inventée). Le libellé dépend du SENS de
    l'âge, porté par `kind` : `late_return` / `unpaid` /
    `maintenance` = retard avéré (« N j de retard ») ; `infraction`
    / `claim` = âge du dossier ; `document` = compte à rebours
    (détail : « Échéance dans 3 jours ») — « de retard » y serait
    faux. En arabe, « متأخر N يومًا » suit la convention des
    détails API (« منذ N يومًا »). La valeur est affichée telle
    quelle : un signe négatif éventuel (bug API connu, hors
    périmètre) n'est pas corrigé ici. */
const AGE_PILL_LATE: Record<ActionKind, boolean> = {
  late_return: true,
  unpaid: true,
  maintenance: true,
  infraction: false,
  document: false,
  claim: false,
};

function AgePill({ item, lang, tone }: { item: ActionItemData; lang: Locale; tone: Tone }) {
  const age = item.ageDays ?? 0;
  const late = AGE_PILL_LATE[item.kind];
  return (
    <span
      className={
        "inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-ck-sm px-1.5 py-0.5 text-ck-meta font-semibold " +
        toneSoft(tone)
      }
    >
      {late ? (
        lang === "fr" ? (
          <>
            <span className="ck-num" dir="ltr">
              {age}
            </span>{" "}
            j de retard
          </>
        ) : (
          <>
            متأخر{" "}
            <span className="ck-num" dir="ltr">
              {age}
            </span>{" "}
            يومًا
          </>
        )
      ) : (
        <span className="ck-num" dir="ltr">
          {age} j
        </span>
      )}
    </span>
  );
}


export function ActionItem({
  item,
  lang,
  onAction,
  onOpen,
  last,
}: {
  item: ActionItemData;
  lang: Locale;
  onAction: (item: ActionItemData) => void;
  onOpen?: (item: ActionItemData) => void;
  last?: boolean;
}) {
  const tone = SEVERITY_TONE[item.severity];
  /** Échéance documentaire proche (≤ 7 j) : le détail passe en ambre.
      La sévérité `high` est déjà fournie par les données. */
  const isDocSoon = item.kind === "document" && item.severity === "high";

  return (
    <li
      className={cn(
        "group relative flex items-center gap-3 py-2 ps-4 pe-3 transition-colors duration-[var(--ck-dur-1)] ease-[var(--ck-ease)] hover:bg-ck-hover",
        !last && "border-b border-ck-line/70",
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "absolute inset-y-2 start-0 w-[3px] rounded-full",
          tone === "danger" ? "bg-ck-danger" : tone === "warning" ? "bg-ck-warning" : "bg-transparent",
        )}
      />

      <span
        className={cn(
          "flex size-7 shrink-0 items-center justify-center rounded-ck-sm",
          tone === "danger" && "bg-ck-danger-soft text-ck-danger",
          tone === "warning" && "bg-ck-warning-soft text-ck-warning",
          tone === "neutral" && "bg-ck-sunken text-ck-subtle",
        )}
        aria-hidden="true"
      >
        <AppIcon name={ACTION_ICON[item.kind]} size="sm" />
      </span>

      <div className="min-w-0 flex-1">
        <button
          type="button"
          onClick={() => onOpen?.(item)}
          className="block w-full rounded-ck-sm text-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/45 disabled:cursor-not-allowed disabled:opacity-45"
          disabled={!onOpen}
        >
          {/* Variante A — titre 14 px / 600 encre, détail 13 px gris
              foncé (le gris clair 12 px ne se lisait pas). Les
              `title` restent : titre et détail sont rognés dès 1280
              (et sur mobile), texte complet au survol (étape 7). */}
          <span className="block truncate text-ck-body font-semibold text-ck-ink" title={localized(item.title, lang)}>
            {localized(item.title, lang)}
          </span>
          <span
            className={
              "mt-0 block truncate text-ck-sm " +
              (isDocSoon ? "text-ck-warning" : "text-ck-muted")
            }
            title={localized(item.detail, lang)}
          >
            {localized(item.detail, lang)}
          </span>
        </button>
      </div>

      {/* Variante A — zone « quand / combien » : pastille
          d'ancienneté + montant en gras, empilés, puis le bouton.
          Sur mobile la zone devient une colonne (pastille puis
          bouton) pour ne pas écraser le titre. */}
      <div className="flex shrink-0 flex-col items-end gap-1.5 sm:flex-row sm:items-center sm:gap-2">
        <div className="flex flex-col items-end gap-0.5">
          {item.ageDays ? <AgePill item={item} lang={lang} tone={tone} /> : null}
          {item.amount && item.amount > 0 ? (
            <span className="hidden leading-4 sm:block" dir="ltr">
              <Amount value={formatMAD(item.amount)} size="sm" className="font-bold" />
            </span>
          ) : null}
        </div>
        <Button variant="outline" size="sm" onClick={() => onAction(item)}>
          {tr(item.actionLabel, lang)}
        </Button>
      </div>
    </li>
  );
}

/* ==================================================================
   3. DATA ROW — départ ou retour du jour
   ------------------------------------------------------------------
   Grille : heure · véhicule + plaque · client · statut · action.
   Survol : l'action rapide devient visible, mais un bouton discret
   reste accessible au clavier (focus-visible).
   ================================================================== */
export function DataRow({
  row,
  lang,
  onAction,
  onCall,
}: {
  row: MovementRow;
  lang: Locale;
  onAction?: (row: MovementRow) => void;
  onCall?: (row: MovementRow) => void;
}) {
  const { display } = splitClientName(row.client);
  const late = row.offsetDays < 0;
  const today = row.offsetDays === 0;

  return (
    <li
      className={cn(
        "group relative grid items-center gap-x-3 gap-y-1 border-b border-ck-line/70 px-3 py-2 last:border-b-0",
        "grid-cols-[auto_minmax(0,1fr)_auto] sm:grid-cols-[56px_minmax(0,1.35fr)_minmax(0,1fr)_auto_auto]",
        "transition-colors duration-[var(--ck-dur-1)] ease-[var(--ck-ease)] hover:bg-ck-hover",
      )}
    >
      {/* Heure + retard */}
      <div className="flex flex-col leading-tight">
        <span className="ck-num text-ck-meta font-medium text-ck-ink" dir="ltr">
          {new Intl.DateTimeFormat("fr-FR", {
            hour: "2-digit",
            minute: "2-digit",
            timeZone: "Africa/Casablanca",
          }).format(new Date(row.at))}
        </span>
        {row.lateLabel ? (
          <span className="ck-num text-ck-sm font-semibold text-ck-danger" dir="ltr">
            {row.lateLabel}
          </span>
        ) : today ? (
          <span className="text-ck-sm text-ck-muted">{lang === "fr" ? "auj." : "اليوم"}</span>
        ) : (
          <span className="text-ck-sm text-ck-muted">{lang === "fr" ? "demain" : "غدًا"}</span>
        )}
      </div>

      {/* Véhicule + plaque */}
      <div className="flex min-w-0 items-center gap-2">
        <span className="min-w-0">
          {/* Étape 7 — `title` sur le véhicule (rogné dès 1920 : la
              colonne ne fait que 168 px) et sur le client mobile
              (seule occurrence du nom sous `sm:`, rognée à 360). */}
          <span className="block truncate text-ck-sm font-semibold text-ck-ink" title={row.vehicle}>{row.vehicle}</span>
          <span className="mt-0.5 flex items-center gap-1.5">
            <PlateBadge plate={row.plate} compact />
            <span className="truncate text-ck-sm text-ck-muted sm:hidden" title={display}>{display}</span>
          </span>
        </span>
      </div>

      {/* Client — masqué en très petit écran (déjà répété sous la plaque) */}
      <div className="hidden min-w-0 sm:block">
        <span className="flex items-center gap-1.5">
          <span className="truncate text-ck-meta text-ck-text" title={display}>
            {display}
          </span>
          {row.flagged ? (
            <span
              className="shrink-0 rounded-ck-xs bg-ck-danger-soft px-1 py-0.5 text-ck-meta font-semibold text-ck-danger"
              title={lang === "fr" ? "Client en liste noire" : "عميل في القائمة السوداء"}
            >
              {lang === "fr" ? "LN" : "ق.س"}
            </span>
          ) : null}
        </span>
        <span className="block text-ck-sm text-ck-muted tabular-nums" dir="ltr">
          {row.phone}
        </span>
      </div>

      {/* Statut + solde */}
      <div className="flex flex-col items-end gap-0.5 sm:items-start">
        <StatusBadge tone={row.status.tone} size="sm">
          {tr(row.status.label, lang)}
        </StatusBadge>
        {row.balance ? (
          <span className="text-ck-sm text-ck-muted">
            {lang === "fr" ? "Reste " : "الباقي "}
            <Amount
              value={formatMAD(row.balance)}
              size="sm"
              dir="ltr"
              className="text-ck-sm text-ck-muted"
            />
          </span>
        ) : null}
      </div>

      {/* Actions rapides — visibles au survol, TOUJOURS au focus clavier.
          `sm:focus-within:opacity-100` (et non `sm:group-focus-within:…`) :
          le conteneur porte lui-même le focus (ses boutons sont dedans),
          donc `:focus-within` direct a une spécificité (0,2,0) qui gagne
          sur `sm:opacity-0` quel que soit l'ordre d'émission Tailwind.
          (La variante `group-…` résolvait aussi, par ordre de source
          uniquement — vérifié par sonde après transition : 1 — mais
          elle ne tenait qu'à l'ordre ; la forme directe est robuste.) */}
      <div className="col-span-3 flex items-center justify-end gap-1 sm:col-span-1 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100 sm:focus-within:opacity-100">
        {onCall ? (
          /* Étape 4 — Tooltip Radix sur le bouton icône « Appeler » :
             `asChild` obligatoire (le Trigger rend un <button> par
             défaut — sans lui, bouton dans bouton). Le `title` natif
             est retiré : même libellé, pas de double infobulle.
             Le primitif `Tooltip` monte son propre `TooltipProvider`
             (tooltip.tsx) : aucun Provider global, coque non touchée.
             Radix ouvre le tooltip au survol ET au focus clavier.
             `hover:bg-ck-hover` + anneau focus du primitif `Button`. */
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={() => onCall(row)}
                aria-label={`${lang === "fr" ? "Appeler" : "اتصال"} ${display}`}
                className="flex size-10 items-center justify-center rounded-ck-sm text-ck-muted hover:bg-ck-hover hover:text-ck-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/45 focus-visible:ring-offset-2 focus-visible:ring-offset-surface-card max-sm:size-11"
              >
                <AppIcon name="phone" size="sm" />
              </button>
            </TooltipTrigger>
            <TooltipContent>{lang === "fr" ? "Appeler" : "اتصال"}</TooltipContent>
          </Tooltip>
        ) : null}
        <Button variant="outline" size="sm" onClick={() => onAction?.(row)}>
          {row.kind === "return"
            ? lang === "fr"
              ? "Clôturer"
              : "إغلاق"
            : lang === "fr"
              ? "Ouvrir"
              : "فتح"}
        </Button>
      </div>
    </li>
  );
}

/* ==================================================================
   4. RÉPARTITION DE LA FLOTTE
   ------------------------------------------------------------------
   Un anneau serait joli ; une barre empilée + 4 lignes chiffrées est
   PLUS LISIBLE en 1 seconde et tient dans 1/3 de colonne.
   ================================================================== */
export function FleetSplit({
  slices,
  total,
  lang,
  onOpen,
  blocked = 2,
}: {
  slices: FleetSlice[];
  total: number;
  lang: Locale;
  onOpen?: () => void;
  blocked?: number;
}) {
  /* Mapping unique statut → couleur (Règle 2.1) : loué = bleu,
     réservé = violet (aplat plein), disponible = vert,
     maintenance = ambre, hors service = ardoise. Aplats -500 :
     aucun texte ne repose dessus, donc pas de contrainte AA ici. */
  const barStyle = (id: FleetSlice["id"]): React.CSSProperties => {
    if (id === "rented") return { background: "var(--ck-info-500)" };
    if (id === "reserved") return { background: "var(--ck-reserved-500)" };
    if (id === "available") return { background: "var(--ck-success-500)" };
    if (id === "maintenance") return { background: "var(--ck-warning-500)" };
    return { background: "var(--ck-slate-500)" };
  };

  const available = slices.find((slice) => slice.id === "available")?.count ?? 0;

  return (
    <div className="ck-card flex h-full flex-col p-4">
      {/* Titre cliquable (consolidation des CTA, décision PR #622) :
          le titre ouvre la flotte, comme « Vue d'ensemble », « Activité
          récente » et « À traiter maintenant » ; le `LinkAction`
          « Flotte » disparaît (un seul affordance de navigation par
          section, la carte n'emporte plus de lien redondant). */}
      <PageHeader level="h2"
        title={
          onOpen ? (
            <button
              type="button"
              onClick={onOpen}
              className="ck-h2 font-semibold text-ck-ink transition-colors duration-[var(--ck-dur-1)] ease-[var(--ck-ease)] hover:text-ck-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/45 focus-visible:ring-offset-2 rounded-ck-xs"
            >
              {lang === "fr" ? "Répartition de la flotte" : "توزيع الأسطول"}
            </button>
          ) : (
            lang === "fr" ? "Répartition de la flotte" : "توزيع الأسطول"
          )
        }
        hint={
          <span className="text-ck-sm font-medium text-ck-muted">
            {lang === "fr"
              ? `${plural(total, "véhicule actif", "véhicules actifs")} · ${plural(available, "libre")} aujourd’hui`
              : `${formatCount(total)} مركبة نشطة · ${formatCount(available)} متوفرة اليوم`}
          </span>
        }
      />
      <div className="mt-3">
        <StackedBar
          height={10}
          segments={slices.map((slice) => ({
            id: slice.id,
            label: tr(slice.label, lang),
            count: slice.count,
            style: barStyle(slice.id),
          }))}
        />
        <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-0.5">
          {slices.map((slice) => (
            <li key={slice.id}>
              <MetricRow
                tone={slice.tone}
                dot={false}
                label={
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className="size-2.5 shrink-0 rounded-ck-xs"
                      style={barStyle(slice.id)}
                      aria-hidden="true"
                    />
                    {tr(slice.label, lang)}
                  </span>
                }
                value={
                  <span dir="ltr" className="inline-flex items-baseline">
                    <span className="ck-num text-ck-ink">{formatCount(slice.count)}</span>
                    <span className="ck-num ms-1 text-ck-meta font-normal text-ck-muted">
                      {Math.round((slice.count / Math.max(total, 1)) * 100)} %
                    </span>
                  </span>
                }
              />
            </li>
          ))}
        </ul>
      </div>
      <div className="mt-3 flex items-start gap-1.5 border-t border-ck-line pt-2.5 text-ck-sm leading-[17px] text-ck-muted">
        <AppIcon name="info" size="sm" className="mt-0.5 shrink-0" />
        <p>
          {lang === "fr"
            ? `${blocked} immobilisations atelier (carrosserie, révision) comptent dans l’occupation.`
            : `${blocked} مركبات في الورشة تُحتسب في نسبة الإشغال.`}
        </p>
      </div>
    </div>
  );
}

/* ==================================================================
   4b. BARRE D'ANCIENNETÉ (recouvrement)
   ------------------------------------------------------------------
   Répartition des impayés par palier de gravité : 0-30 j ambre,
   31-60 j orange, > 60 j rouge. Les segments sont proportionnels
   au NOMBRE de dossiers (pas aux montants : les montants restent
   en texte neutre dans la liste). Fonction pure d'affichage : ne
   lit que les `ageDays` déjà fournis.
   ================================================================== */
export function AgingBar({ ages, lang }: { ages: number[]; lang: Locale }) {
  const tiers: AgingTier[] = ["warning", "orange", "danger"];
  const counts = tiers.map((tier) => ages.filter((age) => agingTier(age) === tier).length);
  const total = ages.length;
  if (total === 0) return null;
  const tierLabel: Record<AgingTier, Record<Locale, string>> = {
    warning: { fr: "0–30 jours", ar: "0–30 يومًا" },
    orange: { fr: "31–60 jours", ar: "31–60 يومًا" },
    danger: { fr: "> 60 jours", ar: "أكثر من 60 يومًا" },
  };
  return (
    <div className="mt-3">
      <StackedBar
        height={10}
        segments={tiers.map((tier, index) => ({
          id: tier,
          label: tierLabel[tier][lang],
          count: counts[index],
          style: { background: AGING_TIER_BAR[tier] },
        }))}
      />
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-0.5">
        {tiers.map((tier, index) => (
          <li key={tier} className="inline-flex items-center gap-1.5 text-ck-sm text-ck-muted">
            <span
              className="size-2.5 shrink-0 rounded-ck-xs"
              style={{ background: AGING_TIER_BAR[tier] }}
              aria-hidden="true"
            />
            <span className={AGING_TIER_TEXT[tier]}>{tierLabel[tier][lang]}</span>
            <span className="ck-num font-medium text-ck-ink" dir="ltr">
              {formatCount(counts[index])}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ==================================================================
   5. PLANNING — mini-Gantt 7 jours
   ------------------------------------------------------------------
   Le temps va TOUJOURS de gauche à droite, même en arabe : une
   frise chronologique inversée serait illisible.
   Ligne du jour marquée (fond creusé), week-end teinté.
   ================================================================== */
/* Trois états, TROIS COULEURS SÉMANTIQUES (Règle 2.1) : loué = bleu,
   réservé = violet (aplat plein), atelier = ambre. Texte blanc sur
   aplats -solid (≥ 4,5:1) ; l'atelier garde un fond doux + texte
   ambre, sans hachures. Le rouge n'apparaît que si un retour est
   dépassé (bordure pointillée danger). */
const STATE_CLASS: Record<PlanningRow["state"], string> = {
  rented: "border-transparent bg-info-solid text-on-info",
  reserved: "border-transparent bg-reserved-solid text-on-reserved",
  maintenance: "border-ck-warning-line bg-ck-warning-soft text-ck-warning",
};

const STATE_LABEL: Record<PlanningRow["state"], Record<Locale, string>> = {
  rented: { fr: "Loué", ar: "مكتراة" },
  reserved: { fr: "Réservé", ar: "محجوزة" },
  maintenance: { fr: "Atelier", ar: "ورشة" },
};

export function PlanningGantt({
  days,
  rows,
  lang,
  onOpen,
  full = false,
}: {
  days: PlanningDay[];
  rows: PlanningRow[];
  lang: Locale;
  onOpen?: () => void;
  full?: boolean;
}) {
  const visible = full ? rows.slice(0, 8) : rows.slice(0, 5);
  const dayCount = days.length;

  return (
    <section className="ck-card flex flex-col" aria-labelledby="ck-planning-title">
      {/* En-tête aligné sur les autres cartes de liste du dashboard
          (« Activité récente », « À traiter maintenant ») : filet bas +
          lavis creusé, même assise verticale. Titre cliquable (décision
          PR #622, consolidation des CTA) : le `LinkAction` « Ouvrir le
          calendrier » disparaît, le titre est l'unique affordance
          d'ouverture — même recette que les autres sections. */}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-ck-line bg-ck-sunken/50 px-4 py-2.5">
        <div className="min-w-0">
          <h2 id="ck-planning-title" className="ck-h2">
            {onOpen ? (
              <button
                type="button"
                onClick={onOpen}
                className="ck-h2 font-semibold text-ck-ink transition-colors duration-[var(--ck-dur-1)] ease-[var(--ck-ease)] hover:text-ck-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/45 focus-visible:ring-offset-2 rounded-ck-xs"
              >
                {lang === "fr" ? "Planning de la flotte · 7 jours" : "تخطيط الأسطول · 7 أيام"}
              </button>
            ) : (
              lang === "fr" ? "Planning de la flotte · 7 jours" : "تخطيط الأسطول · 7 أيام"
            )}
          </h2>
          <p className="mt-0.5 text-ck-sm font-medium text-ck-muted">
            {lang === "fr"
              ? "Locations, réservations et atelier · le ruban va toujours de gauche à droite"
              : "الكراءات والحجوزات والورشة · الشريط دائمًا من اليسار إلى اليمين"}
          </p>
        </div>
        {/* Légende en en-tête (motif chart-card dashboard-1, direction § 2.5) :
            pastilles + libellés en ligne, à droite du titre, avec le lien
            d'ouverture. La ligne de légende sous le ruban est supprimée. */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {(["rented", "reserved", "maintenance"] as const).map((state) => (
            <span key={state} className="inline-flex items-center gap-1.5 text-ck-sm text-ck-muted">
              <span
                className={cn("size-2.5 shrink-0 rounded-ck-xs border", STATE_CLASS[state])}
                aria-hidden="true"
              />
              {STATE_LABEL[state][lang]}
            </span>
          ))}
          <span className="inline-flex items-center gap-1.5 text-ck-sm text-ck-muted">
            <span
              className="size-2.5 shrink-0 rounded-ck-xs border border-dashed border-ck-danger bg-ck-danger-soft"
              aria-hidden="true"
            />
            {lang === "fr" ? "Retour dépassé" : "إرجاع متجاوز"}
          </span>
          <span className="inline-flex items-center gap-1.5 text-ck-sm text-ck-muted">
            <span className="size-2.5 shrink-0 rounded-ck-xs bg-ck-sunken" aria-hidden="true" />
            {lang === "fr" ? "Week-end" : "نهاية الأسبوع"}
          </span>
          {full && rows.length > visible.length ? (
            <span className="text-ck-sm text-ck-muted">
              · {rows.length - visible.length} {lang === "fr" ? "autres véhicules" : "مركبات أخرى"}
            </span>
          ) : null}
        </div>
      </div>

      <div className="ck-timeline overflow-x-auto ck-scroll" dir="ltr">
        <div className="min-w-180 px-4 pb-1 pt-2">
          {/* En-tête des jours — mêmes colonnes que les barres. Correctif
              d'alignement : la colonne libellé dérivait à 208 px ici contre
              168 px dans la grille des lignes ci-dessous — les colonnes de
              jours étaient désalignées de 40 px par rapport aux barres. */}
          <div className="grid grid-cols-[168px_minmax(0,1fr)] gap-0">
            <div />
            <div className="grid" style={{ gridTemplateColumns: `repeat(${dayCount}, minmax(0, 1fr))` }}>
              {days.map((day) => (
                <div
                  key={day.key}
                  className={cn(
                    "flex flex-col items-center gap-0.5 border-b pb-2",
                    day.today ? "border-ck-ink" : "border-ck-line",
                  )}
                >
                  <span
                    className={cn(
                      "text-ck-meta",
                      day.today ? "font-semibold text-ck-ink" : "text-ck-muted",
                    )}
                  >
                    {day.short[lang].split(" ")[0]}
                  </span>
                  <span
                    className={cn(
                      "ck-num flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-ck-sm",
                      day.today
                        ? "bg-ck-ink font-semibold text-ck-inverse"
                        : day.off
                          ? "text-ck-muted"
                          : "text-ck-text",
                    )}
                  >
                    {day.short[lang].split(" ").slice(-1)[0]}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Lignes */}
          <ul className="pt-1">
            {visible.map((row) => (
              <li
                key={row.id}
                className="group grid grid-cols-[168px_minmax(0,1fr)] items-center rounded-ck-xs transition-colors duration-[var(--ck-dur-1)] ease-[var(--ck-ease)] hover:bg-ck-hover"
              >
                <div className="flex min-w-0 items-center gap-2 pe-3" title={`${row.vehicle} · ${row.client}`}>
                  <span className="truncate text-ck-meta font-medium text-ck-ink">{row.vehicle}</span>
                  <PlateBadge plate={row.plate} compact className="shrink-0" />
                </div>
                <div
                  className="relative grid h-8 items-center"
                  style={{ gridTemplateColumns: `repeat(${dayCount}, minmax(0, 1fr))` }}
                >
                  {/* Colonnes de fond : week-end + aujourd'hui */}
                  {days.map((day) => (
                    <span
                      key={`bg-${day.key}`}
                      aria-hidden="true"
                      className={cn(
                        "absolute inset-y-0 border-e border-ck-line/50",
                        day.off && "bg-ck-sunken/60",
                      )}
                      style={{
                        left: `${(days.indexOf(day) / dayCount) * 100}%`,
                        width: `${(1 / dayCount) * 100}%`,
                      }}
                    />
                  ))}
                  {/* Barre */}
                  <span
                    className={cn(
                      "absolute inset-y-1.5 flex items-center gap-1 overflow-hidden rounded-ck-xs border px-1.5",
                      STATE_CLASS[row.state],
                      row.late && "border-dashed border-ck-danger",
                    )}
                    style={{
                      left: `calc(${(row.start / dayCount) * 100}% + 1px)`,
                      width: `calc(${((row.end - row.start + 1) / dayCount) * 100}% - 2px)`,
                    }}
                    title={`${row.vehicle} · ${STATE_LABEL[row.state][lang]} · ${row.start + 1}–${row.end + 1}`}
                  >
                    <span className="truncate text-ck-meta font-medium leading-none">
                      {row.late
                        ? lang === "fr"
                          ? "retour dépassé"
                          : "إرجاع متجاوز"
                        : STATE_LABEL[row.state][lang]}
                    </span>
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

    </section>
  );
}

/* ==================================================================
   6. EN-TÊTE DE L'ÉCRAN
   ------------------------------------------------------------------
   Une salutation avec prénom, une date, UNE ligne de statut
   (construite depuis les actions, donc sans doublon), un CTA unique.
   ================================================================== */
export function ScreenHeader({
  greeting,
  date,
  status,
  statusTone,
  onOpenSearch,
  onNewReservation,
  ctaLabel,
  searchLabel,
}: {
  greeting: string;
  date: string;
  status: string;
  statusTone: Tone;
  onOpenSearch: () => void;
  onNewReservation: () => void;
  ctaLabel: string;
  searchLabel: string;
}) {
  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
      <div className="min-w-0">
        {/* Étape 2 — une seule ligne méta desktop : date + statut
            (« … · Casablanca — 2 dossiers critiques »). Le segment
            statut garde sa couleur de ton. Mobile inchangé : la méta
            reste en colonne (date puis statut). Concaténation de
            chaîne, pas `cn()` : tailwind-merge supprimerait
            `text-ck-sm` face au `text-*` de `toneText()` (piège
            documenté étape 1) — au passage le statut retrouve sa
            taille 13 px voulue au lieu d'hériter 14 px. */}
        <div className="flex min-w-0 flex-col gap-1 lg:flex-row lg:items-center lg:gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <span className="size-1.5 shrink-0 rounded-full bg-ck-subtle" aria-hidden="true" />
            <p className="truncate text-ck-sm font-medium text-ck-muted">{date}</p>
          </div>
          <span aria-hidden="true" className="hidden text-ck-sm text-ck-muted lg:inline">
            —
          </span>
          <p className={"min-w-0 truncate text-ck-sm font-medium " + toneText(statusTone)}>
            {status}
          </p>
        </div>
        <h1 className="ck-h1 mt-1.5 truncate lg:mt-1">{greeting}</h1>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <Button variant="outline" size="sm" onClick={onOpenSearch} className="lg:hidden">
          <AppIcon name="search" size="sm" />
          {searchLabel}
        </Button>
        {/* `text-[13px]` (et non `text-ck-sm`) : `cn()` = tailwind-merge
            classe `text-ck-sm` — inconnu de son échelle — comme une
            COULEUR de texte et il écrasait `text-on-brand` de la
            variante (le CTA héritait alors `text-ck-text`, illisible
            sur bordeaux ; défaut pré-existant, idem avec `text-white`).
            La valeur arbitraire est classée taille de police : la
            couleur de la variante survit. Ne jamais passer `text-ck-*`
            en className d'un `Button`. */}
        <Button variant="brand" onClick={onNewReservation} className="px-4 text-[13px]">
          <AppIcon name="add" size="sm" />
          {ctaLabel}
        </Button>
      </div>
    </div>
  );
}

/* ==================================================================
   7. NOTICE — information non actionnable. Maximum 2, jamais plus.
   ================================================================== */
export function Notice({ tone, message }: { tone: Tone; message: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-ck-sm text-ck-muted">
      <span className={cn("size-1 rounded-full", toneDot(tone))} aria-hidden="true" />
      <span className="truncate">{message}</span>
    </span>
  );
}
