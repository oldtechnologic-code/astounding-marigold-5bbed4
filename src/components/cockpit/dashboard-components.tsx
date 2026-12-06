"use client";

/* ============================================================
   COMPOSANTS DU TABLEAU DE BORD
   ------------------------------------------------------------
   Chacun correspond à UN bloc de l'écran et à UNE question :
   · KpiCard     → « comment va l'activité ? »
   · ActionItem  → « que dois-je faire maintenant ? »
   · FleetSplit  → « de quoi est faite ma flotte ? »
   ============================================================ */

import { AvailabilityRangeForm } from "@/components/shared/availability-range-form";
import type { AvailabilityDates } from "@/lib/rental-availability";
import * as React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { AppIcon } from "@/components/shared/app-icon";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import { Amount, LinkAction } from "@/components/shared/semantic-colors";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusBadge } from "@/components/shared/badges";
import {
  AGING_TIER_BAR,
  Sparkline,
  StackedBar,
  agingTier,
  toneBar,
  toneDot,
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
  Tone,
} from "@/lib/cockpit/dashboard-types";
import {
  compactMAD,
  formatCount,
  formatMAD,
  localized,
  plural,
  splitClientName,
} from "@/lib/cockpit/dashboard-cockpit";

const tr = (record: Record<Locale, string>, lang: Locale) => record[lang] ?? record.fr;

/** Cible de navigation par KPI (noms d'onglets `onNavigate`). */
const KPI_TARGET: Record<KpiData["id"], string> = {
  revenue: "reservations",
  occupancy: "vehicles",
  available: "vehicles",
  unpaid: "reservations",
  active: "reservations",
};
/** Ordre canonique de la bande (le héros Revenus en premier). */
const KPI_ORDER: KpiData["id"][] = ["revenue", "occupancy", "available", "unpaid", "active"];
/* ------------------------------------------------------------------
   Pastille delta « Plein Jour » : grenat plein, texte blanc (delta
   négatif), blanc-10 % sinon (positif ou nul, maquette) — la flèche
   double le sens, jamais la couleur seule. Hauteur 22 px, 12 px/600.
   ------------------------------------------------------------------ */
function KpiDeltaPill({ value, unit }: { value: number; unit?: "pct" | "pp" }) {
  const negative = value < 0;
  const arrow = value > 0 ? "↗" : value < 0 ? "↘" : "±";
  const text = `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 1 }).format(Math.abs(value))}${unit === "pp" ? " pp" : " %"}`;
  return (
    <span
      dir="ltr"
      className={cn(
        "inline-flex h-[22px] shrink-0 items-center gap-1 rounded-full px-2 text-[length:var(--ds-adaptive-label-size)] font-semibold tabular-nums",
        /* Pastille positive : blanc-10 % — aucun token `--ds-*` ne
           porte ce rôle (cf. rapport phase 3 : token manquant
           `--ds-kpi-band-delta-pos-bg`). */
        negative ? "bg-ds-kpi-band-delta-bg text-ds-kpi-band-delta-text" : "bg-white/10 text-ds-kpi-band-value",
      )}
    >
      <span aria-hidden="true">{arrow}</span>
      {text}
    </span>
  );
}

export function KpiCard({
  kpi,
  lang,
  loading,
  index = 0,
  onNavigate,
  navigationAllowed = true,
}: {
  kpi: KpiData;
  lang: Locale;
  loading?: boolean;
  /** Position 0–4 dans la bande (conservée pour compatibilité). */
  index?: number;
  navigationAllowed?: boolean;
  onNavigate?: (tab: string) => void;
}) {
  const isHero = kpi.id === "revenue";
  void index;

  if (loading) {
    // Squelette calé sur la carte chargée (direction « Plein Jour ») :
    // mêmes classes de conteneur, mêmes lignes, mêmes hauteurs
    // mesurées (bureau / mobile) — libellé 16 px (32 px mobile quand
    // il tient sur 2 lignes), valeur 36 px bureau (24 px mobile,
    // 48 px / 32 px héros), ligne delta 22 px (42 px quand la
    // comparaison passe à la ligne), pied 16 px (32 px mobile quand
    // il tient sur 2 lignes), sparkline 28 px + pt-1. Chaque ligne
    // chargée a son double : une ligne absente du squelette = un
    // décalage de mise en page au chargement. La hauteur de la bande
    // est celle de la carte la plus haute (occupation, delta en
    // 2 lignes) ; c'est elle qui cale l'ensemble — cf. rapport
    // phase 3, § mesures. La démo ne porte pas de spark revenus
    // (`spark: null`) : le squelette du héros n'en a pas non plus.
    // Calage mobile (mesuré, cf. rapport phase 3) : la ligne valeur
    // fait 32 px (remap `--m-title` de `text-2xl` < 1024 px, pas 27),
    // le libellé 17 px (12,5 px × 1,35) / 34 px sur 2 lignes, la
    // comparaison d'occupation 2 lignes (58 px de rangée).
    const deltaSkeleton =
      kpi.id === "available" ? (
        <Skeleton className="h-4 w-28" />
      ) : (
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <Skeleton className="h-[22px] w-16 shrink-0" />
          <Skeleton
            className={cn(
              "h-4",
              kpi.id === "occupancy" && "max-md:h-8",
              kpi.id === "revenue" ? "w-36" : kpi.id === "occupancy" ? "w-44" : kpi.id === "unpaid" ? "w-24" : "w-20",
            )}
          />
        </span>
      );
    return (
      <div
        aria-hidden="true"
        data-kpi={kpi.id}
        className={cn(
          "dispatch-kpi flex min-w-0 flex-col gap-[6px]",
          "min-h-[112px] px-[20px] pb-4 pt-5 md:min-h-0 md:px-4 2xl:px-5",
          isHero && "col-span-2 md:col-span-1",
        )}
      >
        <Skeleton className={cn("h-4 w-28 max-md:h-[17px]", (kpi.id === "occupancy" || kpi.id === "available") && "max-md:h-[34px]")} />
        <Skeleton className={cn("w-32", isHero ? "h-[35px] md:h-12" : "h-8 md:h-9")} />
        {deltaSkeleton}
        <Skeleton
          className={cn(
            "h-4 w-32",
            (kpi.id === "available" || kpi.id === "unpaid") && "max-md:h-8",
          )}
        />
        {kpi.id === "revenue" ? null : (
          <span className="mt-auto block pt-1">
            <Skeleton className="h-7 w-full" />
          </span>
        )}
      </div>
    );
  }

  const label = tr(kpi.label, lang);
  const foot = kpi.foot ? tr(kpi.foot, lang) : null;
  const isMoney = kpi.format === "mad";
  const compact = isMoney ? compactMAD(kpi.value) : null;
  /* Valeur : nombre tabulaire LTR + unité blanc-60 % (16 px, 18 px
     héros). L'argent est compacté (≥ 1 M → « 1,2 M MAD »), montant
     complet en `title`. */
  const valueNumber = compact
    ? compact.value.split("\u00A0MAD")[0]
    : kpi.format === "pct"
      ? formatCount(kpi.value)
      : formatCount(kpi.value);
  const valueUnit = compact ? "MAD" : kpi.format === "pct" ? "%" : null;
  const valueTitle = compact ? compact.full : undefined;
  /* Delta : masqué s'il n'y a pas de période précédente (`prevTotal`
     nul ou 0 quand Worker A le fournit ; sinon présence du delta). */
  const hasPrev = kpi.prevTotal === undefined ? typeof kpi.delta === "number" : typeof kpi.prevTotal === "number" && kpi.prevTotal > 0;
  const hasDelta = hasPrev && typeof kpi.delta === "number";
  const compare = kpi.compareLabel ? tr(kpi.compareLabel, lang) : null;

  const CardElement = navigationAllowed ? "button" : "div";
  return (
    <CardElement
      type={navigationAllowed ? "button" : undefined}
      onClick={navigationAllowed ? () => onNavigate?.(KPI_TARGET[kpi.id]) : undefined}
      data-kpi={kpi.id}
      className={cn(
        "dispatch-kpi group relative flex min-w-0 flex-col gap-[6px] text-start",
        "min-h-[112px] px-[20px] pb-4 pt-5 md:min-h-0 md:px-4 2xl:px-5",
        isHero && "col-span-2 md:col-span-1",
      )}
    >
      {navigationAllowed && <ArrowUpRight size={14} className="dispatch-kpi-arrow" aria-hidden="true" />}
      {/* Libellé : 12 px / 600 blanc-60 %, complet à tous les paliers
          (les libellés courts mobiles disparaissent avec la maquette :
          le libellé s'enroule, jamais rogné). */}
      <span className="min-w-0 text-[length:var(--ds-adaptive-label-size)] font-semibold leading-[1.35] text-ds-kpi-band-label">{label}</span>

      {/* Valeur : Archivo largeur régulière (pas d'Expanded — révision
          maquette), tabulaire, blanche — héros 44 px, autres 32 px
          (32 px / 24 px sur mobile). La classe `.ck-kpi-value` n'est
          plus posée : sa règle tokens.css (32 px, encre) écraserait
          les utilitaires canoniques. */}
      <span
        className={cn(
          "flex items-baseline gap-1.5 font-ds-display font-semibold tabular-nums tracking-[-0.02em] text-ds-kpi-band-value",
          isHero ? "text-[length:var(--type-h2)] leading-[1.09] md:text-ds-hero" : "text-2xl leading-[1.125] md:text-ds-kpi",
        )}
        title={valueTitle}
      >
        {/* Chiffres toujours latins : la règle non stratifiée
            `.ck :lang(ar)` (tokens.css) impose sinon la police arabe
            sur chaque descendant — chiffres plus larges, « 186 352 MAD »
            rogné à 1440 AR. Le style en ligne (référence au token
            canonique) doit être posé sur chaque portée de texte : une
            règle directe l'emporte sur l'héritage du parent. */}
        <span dir="ltr" style={{ fontFamily: "var(--ds-font-display)" }}>{valueNumber}</span>
        {valueUnit ? (
          <span
            className={cn("font-semibold leading-5 text-ds-kpi-band-label", isHero ? "text-lg" : "text-base")}
            style={{ fontFamily: "var(--ds-font-display)" }}
          >
            {valueUnit}
          </span>
        ) : null}
      </span>

      {/* Ligne delta + comparaison (maquette) : pastille + texte de
          comparaison blanc-50 %. La ligne s'enroule : la comparaison
          passe à la ligne quand pastille + texte ne tiennent pas sur
          une seule (occupation à 1440/1920) — jamais rognée, l'ellipse
          ne sert que de filet pour une chaîne serveur plus longue.
          11 px sous `2xl`, 12 px dès `2xl`. */}
      {hasDelta || compare ? (
        <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
          {hasDelta ? <KpiDeltaPill value={kpi.delta ?? 0} unit={kpi.deltaUnit} /> : null}
          {compare ? (
            <span className="dispatch-kpi-context min-w-0 text-ds-xs leading-4 text-ds-kpi-band-sub">
              {compare}
            </span>
          ) : null}
        </span>
      ) : null}

      {/* Pied : contexte chiffré du serveur (`foot`), blanc-50 % —
          désormais visible sur les 5 cartes (avant : seul le pied
          d'occupation existait, en infobulle « i » + sr-only). */}
      {foot ? (
        <span className="dispatch-kpi-context block min-w-0 text-ds-xs leading-4 text-ds-kpi-band-sub">
          {foot}
        </span>
      ) : null}

      {/* Sparkline (maquette) : dessinée quand la donnée existe
          (`spark`, > 1 point) — jamais inventée. Démo : 4 sur 5
          (revenus `spark: null`) ; API live : 1 sur 5 (revenus
          seuls) — cf. rapport phase 3, § écarts. Sans point final,
          trait 2 px blanc-40 % + fondu (ton `band`). */}
      {kpi.spark && kpi.spark.length > 1 ? (
        <span className="mt-auto block pt-1">
          <Sparkline
            points={kpi.spark}
            tone="band"
            width={220}
            height={28}
            showEndDot={false}
            className="dispatch-kpi-trend h-7 w-full"
            ariaLabel={
              isHero ? (lang === "fr" ? "Tendance des revenus du mois" : "اتجاه إيرادات الشهر") : undefined
            }
          />
        </span>
      ) : null}
    </CardElement>
  );
}

/* ------------------------------------------------------------------
   BANDE KPI « Plein Jour » — une seule bande encre pleine
   (`--ds-kpi-band-bg`, #101828 clair / #171C25 sombre), chiffres
   blancs, filets 1 px blanc-10 % dès `md:`, empilée sous `md:`
   (héros + 2×2, encre préservée). Le squelette et le filet de
   reprise silencieuse vivent ici (`aria-busy` est porté par
   l'appelant, voir `cockpit-dashboard.tsx`). L'anneau focus
   inset −2 px vient de la règle `.ck-kpi-band` (tokens.css).
   ------------------------------------------------------------------ */
export function KpiBand({
  kpis,
  lang,
  loading,
  refreshing,
  onNavigate,
  canNavigate,
}: {
  kpis: KpiData[];
  lang: Locale;
  loading?: boolean;
  refreshing?: boolean;
  canNavigate?: (tab: string) => boolean;
  onNavigate: (tab: string) => void;
}) {
  const ordered = loading
    ? KPI_ORDER.map(
        (id): KpiData => ({
          id,
          label: { fr: "", ar: "" },
          value: 0,
          /* `format` requis par le type ; la hauteur de la ligne
             valeur ne dépend plus que du héros (44/32 px bureau,
             32/24 px mobile). */
          format: id === "revenue" || id === "unpaid" ? "mad" : id === "occupancy" ? "pct" : "count",
        }),
      )
    : KPI_ORDER.map((id) => kpis.find((kpi) => kpi.id === id)).filter(
        (kpi): kpi is KpiData => Boolean(kpi),
      );
  return (
    <div className="dispatch-kpis midnight-card midnight-card-tier-b ck-kpi-band relative overflow-hidden rounded-2xl border border-[var(--ds-kpi-band-line)] bg-ds-kpi-band-bg" data-card-tier="b">
      {/* Reprise silencieuse (PR #628, préservée) : filet pulsé 2 px
          en tête de bande, posé en absolu → aucun décalage de mise
          en page, la donnée reste affichée. « Plein Jour » : le
          filet est marque (`--ds-brand`, grenat clair / vin sombre)
          — la pulsation reste le motif `.ck-skel` (coupé par
          `prefers-reduced-motion`, tokens.css § 8), seul son fond
          creusé est remplacé. */}
      {refreshing ? (
        <div
          className="ck-skel absolute inset-x-0 top-0 z-10 h-0.5"
          style={{ background: "var(--ds-brand)" }}
          aria-hidden="true"
        />
      ) : null}
      <div className="grid">
        {ordered.map((kpi, index) => (
          <KpiCard key={kpi.id} kpi={kpi} lang={lang} loading={loading} index={index} onNavigate={onNavigate} navigationAllowed={canNavigate?.(KPI_TARGET[kpi.id])} />
        ))}
      </div>
    </div>
  );
}

/* ==================================================================
   2. ACTION ITEM — une ligne = un problème = une action
   ------------------------------------------------------------------
   Mobile (< 768 px) : layout d'origine inchangé (colonne flexible,
   montant masqué, tuile Lucide 28 px, bouton `outline`).
   Bureau (≥ `md`) : grille fixe 5 colonnes
   `[36px minmax(0,1fr) auto auto 158px]`, hauteur ≈ 64 px
   (`md:min-h-16`) — tuile Phosphor 36 px, titre + plaque,
   pastille d'ancienneté (`formatActionAge`), montant, bouton
   d'action 158 × 38 px. Les conteneurs de droite passent en
   `md:contents` pour que pastille, montant et bouton deviennent
   des cellules directes de la grille. Le bouton est TOUJOURS
   visible (jamais au survol seul : un comptoir travaille au
   clavier et au doigt). Propriétés logiques partout (RTL arabe).
   Restyle « Plein Jour » (phase 5) : tokens `--ds-*` uniquement,
   pastille pleine 22 px (maquette), tuile 36 px coins 10 px,
   filet de sévérité `--ds-danger` / `--ds-warning`, survol
   `--ds-hover` ; tuiles iOS pleines + glyphes blancs conservés
   (exception décorative ordonnée, mission « À traiter » D5).
   ================================================================== */
const SEVERITY_TONE: Record<ActionItemData["severity"], Tone> = {
  critical: "danger",
  high: "warning",
  medium: "info",
};
export function formatMovementAge(
  row: MovementRow,
  lang: Locale,
): { tone: Tone; label: string } | null {
  if (row.kind !== "return" || row.offsetDays >= 0) return null;
  const age = Math.abs(row.offsetDays);
  return {
    tone: "danger",
    label: lang === "fr" ? `Retard ${age} j` : `متأخر ${age} يومًا`,
  };
}

const PRIORITY_LABEL: Record<ActionItemData["severity"], Record<Locale, string>> = {
  critical: { fr: "Critique", ar: "حرج" },
  high: { fr: "Urgent", ar: "عاجل" },
  medium: { fr: "À surveiller", ar: "للمتابعة" },
};

const ACTION_PROBLEM: Record<ActionKind, Record<Locale, string>> = {
  late_return: { fr: "Retour de véhicule en retard", ar: "تأخر إرجاع المركبة" },
  unpaid: { fr: "Paiement en attente", ar: "دفعة معلقة" },
  maintenance: { fr: "Intervention de maintenance à traiter", ar: "تدخل صيانة مطلوب" },
  infraction: { fr: "Infraction à traiter", ar: "مخالفة للمعالجة" },
  document: { fr: "Échéance de document à traiter", ar: "موعد استحقاق وثيقة" },
  claim: { fr: "Dossier de sinistre à suivre", ar: "ملف حادث للمتابعة" },
};

const ACTION_CTA: Record<ActionKind, Record<Locale, string>> = {
  late_return: { fr: "Consulter les réservations", ar: "عرض الحجوزات" },
  unpaid: { fr: "Consulter les factures", ar: "عرض الفواتير" },
  maintenance: { fr: "Ouvrir le suivi atelier", ar: "فتح متابعة الورشة" },
  infraction: { fr: "Consulter les infractions", ar: "عرض المخالفات" },
  document: { fr: "Consulter le parc", ar: "عرض الأسطول" },
  claim: { fr: "Consulter les sinistres", ar: "عرض الحوادث" },
};

export function invoiceDueTone(days: number | undefined) {
  return days === undefined || days > 0 ? "neutral" : days === 0 ? "warning" : "danger";
}

export function invoiceDueLabel(days: number | undefined, lang: Locale) {
  if (days === undefined) return lang === "fr" ? "Échéance non renseignée" : "تاريخ الاستحقاق غير محدد";
  if (days === 0) return lang === "fr" ? "Échéance aujourd’hui" : "الاستحقاق اليوم";
  if (days < 0) return lang === "fr" ? `En retard de ${formatCount(-days)} j` : `متأخرة ${formatCount(-days)} يومًا`;
  return lang === "fr" ? `Échéance dans ${formatCount(days)} j` : `الاستحقاق بعد ${formatCount(days)} يومًا`;
}

function actionTiming(item: ActionItemData, lang: Locale) {
  if (item.kind === "unpaid") return invoiceDueLabel(item.invoiceDueInDays, lang);
  if (item.kind === "document" && item.inDays !== undefined) {
    const days = formatCount(Math.abs(item.inDays));
    if (item.inDays < 0) return lang === "fr" ? `Expiré depuis ${days} j` : `منتهية منذ ${days} يومًا`;
    if (item.inDays === 0) return lang === "fr" ? "Aujourd’hui" : "اليوم";
    return lang === "fr" ? `Dans ${days} j` : `خلال ${days} يومًا`;
  }
  if (item.ageDays !== undefined && item.ageDays !== 0 && item.kind !== "document") {
    const days = formatCount(Math.abs(item.ageDays));
    if (item.kind === "late_return" || item.kind === "maintenance") {
      return lang === "fr" ? `Retard de ${days} j` : `تأخر ${days} يومًا`;
    }
    return lang === "fr" ? `Événement il y a ${days} j` : `وقع منذ ${days} يومًا`;
  }
  return null;
}

export function ActionItem({ item, lang, onAction, linkedReturn }: {
  item: ActionItemData;
  lang: Locale;
  onAction: (item: ActionItemData) => void;
  linkedReturn: boolean;
}) {
  const subject = localized(item.title, lang);
  const detail = localized(item.detail, lang);
  const timing = actionTiming(item, lang);
  const action = linkedReturn ? (lang === "fr" ? "Consulter la réservation" : "عرض الحجز")
    : item.recordId && item.kind === "unpaid" ? (lang === "fr" ? "Consulter la facture" : "عرض الفاتورة")
    : item.recordId && item.kind === "document" ? (lang === "fr" ? "Voir le véhicule" : "عرض المركبة")
    : ACTION_CTA[item.kind][lang];

  return (
    <li className="action-queue-row" data-severity={item.severity}>
      <div className="action-queue-copy">
        <h3><span className="action-queue-dot" aria-hidden="true" />
          <span className="sr-only">{PRIORITY_LABEL[item.severity][lang]} : </span>{ACTION_PROBLEM[item.kind][lang]}
        </h3>
        <p><bdi>{subject}</bdi>{item.amount != null && item.amount > 0 && (
          <> · <Amount value={formatMAD(item.amount)} size="sm" dir="ltr" /></>
        )}</p>
        {detail && <p className="action-queue-detail"><bdi>{detail}</bdi></p>}
      </div>
      {timing && <span className="action-queue-deadline"
        data-due-tone={item.kind === "unpaid" ? invoiceDueTone(item.invoiceDueInDays) : undefined}>{timing}</span>}
      <button className="action-queue-open" type="button" onClick={() => onAction(item)}
        aria-label={`${action} : ${subject}`}>
        {action}<ArrowUpRight size={13} aria-hidden="true" />
      </button>
    </li>
  );
}

/* ==================================================================
   3. RÉPARTITION DE LA FLOTTE
   ------------------------------------------------------------------
   Un anneau serait joli ; une barre empilée + 4 lignes chiffrées est
   PLUS LISIBLE en 1 seconde et tient dans 1/3 de colonne.
   ================================================================== */
export function FleetSplit({
  slices,
  total,
  lang,
  onOpen,
  blocked = 0,
  onCategory,
  occupancy,
  availableContext,
  dateSearch,
}: {
  slices: FleetSlice[];
  total: number;
  lang: Locale;
  onOpen?: () => void;
  blocked?: number;
  onCategory?: (category: FleetSlice["id"]) => void;
  occupancy?: KpiData;
  availableContext?: Record<Locale, string>;
  dateSearch?: { today: string; onApply: (dates: AvailabilityDates) => void };
}) {
  const reduceMotion = useReducedMotion();
  const [highlight, setHighlight] = React.useState<FleetSlice["id"] | null>(null);
  /* Défense en profondeur : une source de données qui renverrait deux fois le
     même statut produisait deux lignes de légende identiques (bug constaté en
     production). On déduplique par identifiant avant tout calcul. */
  const list = slices.filter((slice, index, all) => all.findIndex(candidate => candidate.id === slice.id) === index);
  const highlighted = list.find(slice => slice.id === highlight);
  const segmentColors: Record<FleetSlice["id"], string> = {
    rented: "var(--fleet-color-rented, var(--ds-info))", reserved: "var(--fleet-color-reserved, var(--ds-reserved))",
    available: "var(--fleet-color-available, var(--ds-forest))", maintenance: "var(--fleet-color-maintenance, var(--ds-warning))",
    out: "var(--fleet-color-out, var(--ds-slate))",
  };
  const radius = 43;
  const perimeter = 2 * Math.PI * radius;
  const segments = list.reduce<{ start: number; length: number; slice: FleetSlice }[]>((arcs, slice) => {
    if (slice.count <= 0 || total <= 0) return arcs;
    const previous = arcs.at(-1);
    arcs.push({ start: previous ? previous.start + previous.length : 0, length: slice.count / total * perimeter, slice });
    return arcs;
  }, []);
  return (
    <section className="dispatch-panel dispatch-fleet" aria-labelledby="dispatch-fleet-title">
      <div className="dispatch-fleet-heading">
        <div>
          <div className="dispatch-label">{lang === "fr" ? "Disponibilité" : "التوفر"}</div>
          <h2 id="dispatch-fleet-title" tabIndex={-1}>{lang === "fr" ? "État du parc" : "حالة الأسطول"}</h2>
        </div>
        {onOpen && <LinkAction onClick={onOpen}>{lang === "fr" ? "Flotte" : "الأسطول"}</LinkAction>}
      </div>
      <div className="dispatch-fleet-plot">
        <div className="dispatch-dial">
          <svg viewBox="0 0 100 100" fill="none" aria-hidden="true">
            <circle cx="50" cy="50" r={radius} strokeWidth="8" className="dispatch-dial-track" />
            <g transform="rotate(-90 50 50)">
              {segments.map(({ start, length, slice }, index) => (
                <motion.circle key={slice.id} cx="50" cy="50" r={radius}
                  opacity={highlight && highlight !== slice.id ? 0.22 : 1} stroke={segmentColors[slice.id]} strokeWidth="8" strokeDashoffset={-start}
                  initial={reduceMotion ? false : { strokeDasharray: `0 ${perimeter}` }}
                  animate={{ strokeDasharray: `${segments.length > 1 ? Math.max(0, length - 3) : length} ${perimeter}` }}
                  transition={{ duration: .46, delay: index * .045, ease: "easeOut" }} />
              ))}
            </g>
          </svg>
          <div className="dispatch-dial-value">
            <strong dir="ltr">{formatCount(highlighted?.count ?? total)}</strong>
            <small>{highlighted ? tr(highlighted.label, lang) : lang === "fr" ? "véhicules" : "مركبة"}</small>
          </div>
        </div>
        <ul className="dispatch-fleet-legend">
          {list.map(slice => {
            const content = <>
              <span className="size-2 shrink-0 rounded-full" style={{ background: segmentColors[slice.id] }} aria-hidden="true" />
              <span>{tr(slice.label, lang)}</span>
              <span dir="ltr" className="tabular-nums">
                <b>{formatCount(slice.count)}</b><small>{Math.round(slice.count / Math.max(total, 1) * 100)} %</small>
              </span>
            </>;
            return <li key={slice.id} onMouseEnter={() => setHighlight(slice.id)} onMouseLeave={() => setHighlight(null)} onFocus={() => setHighlight(slice.id)} onBlur={() => setHighlight(null)}>
              {onCategory ? <button type="button" onClick={() => onCategory(slice.id)}>{content}</button> : <div>{content}</div>}
            </li>;
          })}
        </ul>
      </div>
      <div className="dispatch-fleet-note">
        {occupancy && <p><strong>{formatCount(occupancy.value)} %</strong> · {tr(occupancy.label, lang)}</p>}
        {occupancy && <div className="vivid-only dispatch-fleet-occupancy" aria-hidden="true">
          <i style={{ inlineSize: `${Math.max(0, Math.min(100, occupancy.value))}%` }} />
        </div>}
        {occupancy && blocked > 0 && <p>{lang === "fr" ? `${blocked} en atelier comptent dans l’occupation.` : `${blocked} مركبات في الورشة تُحتسب في نسبة الإشغال.`}</p>}
        {availableContext && <p>{tr(availableContext, lang)}</p>}
      </div>
      {dateSearch && <details className="mt-3 border-t border-ds-line pt-2 text-ds-sm">
        <summary className="min-h-8 cursor-pointer rounded-sm font-semibold text-ds-ink">
          {lang === "fr" ? "Disponibilité par date" : "التوفر حسب التاريخ"}
        </summary>
        <div className="mt-1">
          <AvailabilityRangeForm today={dateSearch.today} lang={lang} onApply={dateSearch.onApply}
            submitLabel={lang === "fr" ? "Voir les disponibilités" : "عرض التوفر"} />
        </div>
      </details>}
    </section>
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
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-0.5 text-ds-xs text-ds-muted">
        {tiers.map((tier, index) => {
          /* Maquette : légende sans pastille (la barre au-dessus
             porte déjà les couleurs), plage en encre 600, unité
             en atténué, compteur en encre 600 tabulaire. La découpe
             plage/unité se fait au dernier espace — les 6 chaînes
             existantes s'y prêtent toutes (« 0–30 jours »,
             « 0–30 يومًا », « > 60 jours », « أكثر من 60 يومًا »). */
          const label = tierLabel[tier][lang];
          const splitAt = label.lastIndexOf(" ");
          const range = splitAt > 0 ? label.slice(0, splitAt) : label;
          const unit = splitAt > 0 ? label.slice(splitAt + 1) : "";
          return (
            <li key={tier}>
              <span className="font-semibold text-ds-ink">{range}</span>
              {unit ? <span>{` ${unit} : `}</span> : null}
              <span className="tabular-nums font-semibold text-ds-ink" dir="ltr">
                {formatCount(counts[index])}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* ==================================================================
   5. EN-TÊTE DE L'ÉCRAN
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
        {/* Le type explicite préserve la couleur de la variante dans tailwind-merge. */}
        <Button variant="brand" onClick={onNewReservation} className="px-4 text-[length:var(--type-table-size)]">
          <AppIcon name="add" size="sm" />
          {ctaLabel}
        </Button>
      </div>
    </div>
  );
}

/* ==================================================================
   6. NOTICE — information non actionnable. Maximum 2, jamais plus.
   ================================================================== */
export function Notice({ tone, message }: { tone: Tone; message: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-ck-sm text-ck-muted">
      <span className={cn("size-1 rounded-full", toneDot(tone))} aria-hidden="true" />
      <span className="truncate">{message}</span>
    </span>
  );
}
