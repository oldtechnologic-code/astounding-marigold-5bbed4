"use client";

import { useState, useEffect, type ReactNode } from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { VehicleImage } from "@/components/shared/vehicle-image";
import { IconTile, IndicatorIcon } from "@/components/shared/icon-tile";
import { formatMAD, formatNumber, formatDate, daysUntil, urgencyClass, urgencyLabel } from "@/lib/format";
import { MAINTENANCE_TYPES, RESERVATION_STATUS, RESERVATION_STATUS_CHART_COLORS } from "@/lib/constants";
import { ReservationStatusBadge } from "@/components/shared/badges";
import { createdAtLabel, isFreshReservation, timeAgoLabel } from "@/lib/notifications";
import { onCountersRefresh } from "@/lib/refresh-bus";
import { AppIcon, type AppIconName } from "@/components/shared/app-icon";
import {
  Amount,
  CountdownPill,
  LinkAction,
  TypeIcon,
  type CountdownState,
  type InformationType,
} from "@/components/shared/semantic-colors";
import { PageShell } from "@/components/ui/PageShell";
import { AppHeader, AppHeaderStat } from "@/components/shared/app-header";
import { useNavigationReady } from "@/components/shared/navigation-readiness";
import {
  Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
  CartesianGrid, PieChart, Pie, Cell,
} from "recharts";

interface DashboardData {
  kpis: {
    totalVehicles: number; availableVehicles: number; rentedVehicles: number;
    maintenanceVehicles: number; totalClients: number; activeReservations: number;
    pendingReservations: number; revenueThisMonth: number; tvaThisMonth: number;
    revenueDelta: number; occupancyRate: number; paymentsThisMonth: number;
    unpaidTotal: number; unpaidCount: number; signedContracts: number;
  };
  monthlyRevenue: { month: string; revenue: number; tva: number }[];
  /** Répartition des réservations par statut — tous les statuts du cycle de
      vie sont présents, même à 0, pour une légende toujours complète. */
  reservationsByStatus: { status: string; count: number }[];
  maintenanceDue: Array<{
    id: string; type: string; title: string; scheduledDate: string; status: string;
    vehicle: { brand: string; model: string; plate: string };
  }>;
  activeRentals?: Array<{
    id: string; reference: string; endDate: string;
    // imageUrl omise globalement (cf. lib/db.ts) : la photo est servie par
    // /api/vehicles/[id]/image ; updatedAt sert de cache buster.
    vehicle: { id: string; brand: string; model: string; plate: string; updatedAt: string };
    client: { firstName: string; lastName: string; companyName: string | null; phone: string };
  }>;
  /** Dernières réservations enregistrées — de la plus récente à la plus ancienne. */
  recentReservations?: Array<{
    id: string; reference: string; status: string; paymentStatus: string;
    createdAt: string; startDate: string; endDate: string; days: number;
    totalTTC: number; signedAt: string | null;
    vehicle: { id: string; brand: string; model: string; plate: string; updatedAt: string };
    client: { firstName: string; lastName: string; companyName: string | null; phone: string };
  }>;
  /** Nombre de réservations créées sur les 7 derniers jours. */
  newReservationsCount?: number;
  /** Réservations encore en attente de confirmation. */
  pendingToConfirm?: number;
}

/** Une location en cours — la donnée des cartes « Retours prévus ». */
type ActiveRental = NonNullable<DashboardData["activeRentals"]>[number];

type Tab = "dashboard" | "vehicles" | "reservations" | "calendar" | "maintenance" | "clients" | "invoices" | "blacklist" | "settings" | "audit";

// Petites étiquettes de section — remplacent la répétition de cartes
// identiques par une véritable composition éditoriale.
function SectionEyebrow({
  icon,
  label,
  description,
  action,
  onAction,
  informationType,
  tone = "default",
}: {
  icon: AppIconName;
  label: string;
  description?: string;
  action?: string;
  onAction?: () => void;
  informationType?: InformationType;
  tone?: "default" | "info" | "warning" | "amber" | "danger";
}) {
  const iconTone = tone === "info" || tone === "warning" || tone === "amber" || tone === "danger" ? tone : "neutral";
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex min-w-0 items-center gap-2.5">
        {informationType ? <TypeIcon type={informationType} /> : <IconTile name={icon} tone={iconTone} />}
        <div className="min-w-0">
          {/* Mobile (< 768 px) : titre et sous-titre passent sur 2 lignes
              maximum (line-clamp-2), mots longs coupés proprement
              (break-words) — le texte passe à la ligne au lieu d'être
              tronqué par « … ». Desktop (≥ 768 px) : rendu historique,
              une ligne tronquée (md:truncate). */}
          <h2 className="h-data-1 line-clamp-2 break-words md:truncate">{label}</h2>
          {description && <p className="h-meta mt-0.5 line-clamp-2 break-words md:truncate">{description}</p>}
        </div>
      </div>
      {/* Mobile : le bouton « Voir tout » reste visible en haut à droite
          (self-start, shrink-0) — c'est le titre qui s'adapte, pas le
          bouton. Desktop : centrage vertical historique (md:self-auto). */}
      {action && (
        <LinkAction className="shrink-0 self-start md:self-auto" onClick={onAction}>
          {action}
        </LinkAction>
      )}
    </div>
  );
}

/* Le CTA mobile « Nouvelle réservation » (aplat rouge #D90429, pleine
   largeur, collé au bas de l'écran) a été supprimé : sur mobile, la création
   passe par le menu de choix du « + » de la barre de navigation inférieure
   (cf. src/app/page.tsx). La bannière d'en-tête conserve son bouton bleu. */

/* ============================================================
   « NÉCESSITE VOTRE ATTENTION » — LIGNE UNIFORME
   ------------------------------------------------------------
   Chaque ligne a la même structure : icône, texte, chevron à droite
   (toutes les lignes mènent quelque part). Mobile : l'icône est dans
   un carré de 36 px teinté — rouge clair (#FEF2F2 / #DC2626) pour les
   impayés et les retards, orange clair (#FFFBEB / #B45309) pour la
   maintenance. Desktop : le repère historique (point coloré ou clé
   orange) est conservé tel quel.
   ============================================================ */
function AttentionIcon({ name, danger = false, legacy }: { name: AppIconName; danger?: boolean; legacy: ReactNode }) {
  return (
    <>
      {/* Carré 36 px teinté — mobile uniquement. */}
      <span
        className={cn(
          "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg lg:hidden",
          danger ? "bg-th-danger-soft text-th-danger dark:bg-th-danger-soft dark:text-th-danger" : "bg-th-warning-soft text-th-warning dark:bg-th-warning-soft dark:text-th-warning",
        )}
        aria-hidden="true"
      >
        <AppIcon name={name} size="sm" />
      </span>
      {/* Repère desktop historique — masqué sur mobile. */}
      <span className="hidden shrink-0 lg:flex" aria-hidden="true">{legacy}</span>
    </>
  );
}

/* ============================================================
   LIGNE « RETOUR PRÉVU » — un véhicule, un état, une couleur.
   ------------------------------------------------------------
   MOBILE (< lg) — une LIGNE plate dans la carte « Retours prévus » :
   pas de carte imbriquée, pas de liseré coloré ; les lignes sont
   séparées par un filet #E5EAF2. Vignette 48 px rounded-xl,
   véhicule + plaque (pastille), client, « Retour 19/10 à 15:33 »,
   et à droite une pastille de statut :
     • en retard        → #DC2626 (rouge)
     • retour sous 48 h → #F59E0B (orange)
     • plus loin        → #16A34A (vert)
   DESKTOP (≥ lg) — inchangé : carte imbriquée (fond blanc, filet
   1 px #E2E8F0, liseré 4 px à l'ouverture logique — en arabe (RTL)
   le liseré passe à droite, jamais de `border-l-*`), téléphone et
   référence affichés, libellé « Retour prévu : 19/10/2026 à 15:33 ».
   ============================================================ */
type ReturnState = "late" | "today" | "ok";

/** Retard (< 0) · retour sous 48 h (orange) · plus loin (vert). */
function returnStateOf(endMs: number, nowMs: number): ReturnState {
  if (endMs < nowMs) return "late";
  return endMs - nowMs <= 48 * 60 * 60 * 1000 ? "today" : "ok";
}

/** Grammaire visuelle des trois états de retour (liseré desktop + pastille). */
const RETURN_STATE_STYLE: Record<
  ReturnState,
  { rail: string; icon: AppIconName; iconColor: string }
> = {
  late: { rail: "lg:border-s-th-danger", icon: "warning", iconColor: "var(--th-danger)" },
  today: { rail: "lg:border-s-th-warning", icon: "clock", iconColor: "var(--th-warning)" },
  ok: { rail: "lg:border-s-th-success", icon: "success", iconColor: "var(--th-success)" },
};

/** Pastille de plaque — police principale (jamais mono), chiffres
    tabulaires. La teinte slate-100 s'écrit #F1F5F9 en hex : les
    utilitaires froids `*-slate-*` sont interdits par
    tests/color-system.test.ts. */
const PLATE_CHIP_CLASS =
  "inline-flex shrink-0 items-center whitespace-nowrap rounded-md bg-th-hover px-2 py-0.5 text-xs font-semibold tracking-wide tabular-nums text-th-muted dark:bg-th-surface/10 dark:text-th-muted";

function ReturnCard({ rental, onOpen, isFirst = false }: { rental: ActiveRental; onOpen?: () => void; isFirst?: boolean }) {
  const endMs = new Date(rental.endDate).getTime();
  const nowMs = Date.now();
  const state = returnStateOf(endMs, nowMs);
  const style = RETURN_STATE_STYLE[state];

  // Temps restant (ou retard) — « 6h », « 5j », « 5j 4h », jamais « 0j 6h ».
  const diffHours = Math.round((endMs - nowMs) / (60 * 60 * 1000));
  const span = (h: number) => {
    const days = Math.floor(h / 24);
    const hours = h % 24;
    return days === 0 ? `${hours}h` : hours === 0 ? `${days}j` : `${days}j ${hours}h`;
  };
  const timeLabel =
    state === "late"
      ? `En retard de ${span(Math.abs(diffHours))}`
      : diffHours <= 6
        ? `Dans ${diffHours}h`
        : `Dans ${span(diffHours)}`;
  const countdownState: CountdownState = state === "late" ? "late" : state === "today" ? "soon" : "upcoming";

  const clientName = rental.client.companyName || `${rental.client.firstName} ${rental.client.lastName}`;
  const endDate = new Date(rental.endDate);
  const returnTime = endDate.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
  // « 19/10 » — échéance courte de la ligne mobile (« Retour 19/10 à 15:33 »).
  const returnDay = endDate.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" });

  return (
    <div
      className={cn(
        /* Mobile : ligne plate dans la carte — filet #E5EAF2 entre les
           lignes (pas sur la première). */
        "group relative flex items-center gap-3 py-3",
        !isFirst && "max-lg:border-t max-lg:border-th-line dark:max-lg:border-th-line",
        /* Desktop (≥ lg) : carte imbriquée historique — filet 1 px #E2E8F0
           + liseré 4 px + ombre de contact. */
        "lg:rounded-[16px] lg:border lg:border-th-line lg:border-s-[4px] lg:bg-th-surface lg:p-4 lg:shadow-sm dark:lg:shadow-none lg:transition lg:hover:shadow-md dark:lg:hover:shadow-none dark:lg:border-t-th-line dark:lg:border-b-th-line dark:lg:border-e-th-line dark:lg:bg-th-raised dark:lg:shadow-none dark:lg:hover:shadow-none",
        style.rail
      )}
    >
      {/* Vignette 48 × 48 (rounded-xl sur mobile) + informations
          véhicule / client / échéance */}
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-surface-field lg:rounded-lg">
          <VehicleImage
            vehicle={rental.vehicle}
            alt=""
            className="h-full w-full object-cover"
            fallback={<AppIcon name="vehicle" tone="neutral" size="md" />}
          />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            {/* Nom du véhicule — gras, #0F172A (posé par .h-data-1). Mobile :
                2 lignes max (line-clamp-2 + break-words, min-w-0 pour
                l'élément flex) — plus de « … ». Desktop : md:truncate. */}
            <span className="h-data-1 min-w-0 line-clamp-2 break-words font-bold md:truncate">
              {rental.vehicle.brand} {rental.vehicle.model}
            </span>
            {/* Plaque — pastille, police principale (jamais mono) */}
            <span className={PLATE_CHIP_CLASS}>{rental.vehicle.plate}</span>
          </div>
          <p className="h-data-2 mt-0.5 truncate">
            {clientName}
            {/* Téléphone : desktop uniquement (la ligne mobile ne garde
                que le client). */}
            <span className="h-meta font-normal tabular-nums max-lg:hidden"> · {rental.client.phone}</span>
          </p>
          <p className="h-meta mt-0.5 tabular-nums">
            {/* Mobile : « Retour 19/10 à 15:33 » · desktop : « Retour prévu :
                19/10/2026 à 15:33 » (inchangé). */}
            <span className="lg:hidden">Retour {returnDay} à {returnTime}</span>
            <span className="max-lg:hidden">Retour prévu : {formatDate(rental.endDate)} à {returnTime}</span>
          </p>
        </div>
      </div>

      {/* Pastille de statut — seule à droite sur mobile (l'icône décorative
          n'est gardée qu'en desktop, la couleur porte le statut) ; au-dessus
          de la référence (desktop) au-delà de lg. */}
      <div className="flex shrink-0 items-center lg:flex-col lg:items-end lg:gap-2">
        <CountdownPill state={countdownState}>
          <AppIcon name={style.icon} size="sm" style={{ color: style.iconColor }} className="max-lg:hidden" />
          {timeLabel}
        </CountdownPill>
        <span className="h-ref font-sans max-lg:hidden">{rental.reference}</span>
      </div>

      {/* Calque cliquable : toute la ligne ouvre les réservations. */}
      <button
        type="button"
        onClick={onOpen}
        aria-label={`Voir la réservation ${rental.reference} — ${rental.vehicle.brand} ${rental.vehicle.model}`}
        className="absolute inset-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D90429]/45 focus-visible:ring-offset-2 lg:rounded-[16px]"
      />
    </div>
  );
}

export function DashboardView({ onNavigate }: { onNavigate?: (tab: Tab) => void }) {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  useNavigationReady(!loading);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        // cache: "no-store" : les compteurs « à traiter » ne doivent jamais
        // être servis depuis un cache navigateur/CDN.
        const res = await fetch("/api/dashboard", { cache: "no-store" });
        if (res.ok) { const json = await res.json(); if (!cancelled) setData(json); }
      } catch (e) { console.error(e); }
      finally { if (!cancelled) setLoading(false); }
    };
    load();
    // Rafraîchit les compteurs dès qu'une action aboutit ailleurs dans
    // l'application (confirmation, maintenance terminée, retour, paiement…),
    // sans recharger la page.
    const offRefresh = onCountersRefresh(load);
    return () => { cancelled = true; offRefresh(); };
  }, []);

  // Salutation + date : disponibles avant même le chargement des données —
  // le hero garde exactement la même hauteur avant/après le fetch.
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Bonjour" : hour < 18 ? "Bon après-midi" : "Bonsoir";
  const todayLabel = new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });

  // Action du hero — identique avant/après chargement (aucune donnée).
  const heroAction = (
    <Button
      onClick={() => onNavigate?.("reservations")}
      className="hidden h-10 gap-2 rounded-xl bg-th-surface px-4 font-semibold !text-[#0B1F4D] dark:!text-th-ink hover:bg-th-surface/90 active:bg-th-surface/90 lg:inline-flex"
    >
      <AppIcon name="add" size="sm" />
      Nouvelle réservation
    </Button>
  );

  if (loading || !data) {
    return (
      <PageShell
        /* Mobile : px-4 sur les côtés (le -mx-3 annule le p-3 de la zone
           principale) ; le fond #F6F8FB est peint par main, identique
           derrière l'en-tête et le contenu. Desktop inchangé. */
        className="dashboard-view gap-4 max-lg:-mx-3 max-lg:px-4 lg:gap-3"
        header={
          /* Conteneur en px-4 sur mobile : l'en-tête déborde de 4 px de
             plus (-mx-1) pour rester plein bord, comme avant. */
          <div className="flex flex-col gap-4 max-lg:-mx-1 lg:contents">
            <AppHeader
              variant="hero"
              eyebrow={todayLabel}
              title={greeting}
              loading
              actions={heroAction}
            />
          </div>
        }
      >
        {/* Même gabarit que la vue chargée : KPI (4) + statuts (7) + alertes (5). */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-24 animate-pulse rounded-xl bg-surface-field" />)}
        </div>
        <div className="grid gap-3 lg:grid-cols-12">
          <div className="h-80 animate-pulse rounded-xl bg-surface-field lg:col-span-7" />
          <div className="h-56 animate-pulse rounded-xl bg-surface-field lg:col-span-5" />
        </div>
      </PageShell>
    );
  }

  const { kpis } = data;
  const revenueUp = kpis.revenueDelta >= 0;

  // === Alertes & actions requises ===
  const overdueMaintenance = data.maintenanceDue.filter((m) => {
    const d = daysUntil(m.scheduledDate);
    return d !== null && d < 0;
  });
  // Une échéance dépassée est un problème (danger) ; seul un retour encore
  // à venir dans les six heures est urgent (ambre). Les deux cas ne partagent
  // jamais la même couleur.
  const overdueReturns = (data.activeRentals || []).filter((r) =>
    new Date(r.endDate).getTime() < Date.now()
  );
  const urgentReturns = (data.activeRentals || []).filter((r) => {
    const diffMs = new Date(r.endDate).getTime() - Date.now();
    return diffMs >= 0 && diffMs <= 6 * 60 * 60 * 1000;
  });
  const recentReservations = data.recentReservations || [];
  const newReservationsCount = data.newReservationsCount ?? 0;
  const pendingToConfirm = data.pendingToConfirm ?? 0;
  // Retours prévus — TOUTES les locations en cours, pas seulement les
  // retards : c'est ce qui donne un sens au liseré conditionnel des cartes
  // (retard / aujourd'hui / à l'heure). Tri chronologique : les retards,
  // dont l'échéance est la plus ancienne, remontent naturellement en tête.
  const plannedReturns = [...(data.activeRentals || [])].sort(
    (a, b) => new Date(a.endDate).getTime() - new Date(b.endDate).getTime()
  );
  const hasAlerts =
    overdueMaintenance.length > 0 || overdueReturns.length > 0 || urgentReturns.length > 0 || kpis.unpaidCount > 0 || pendingToConfirm > 0;

  // Phrase contextuelle — répond à « que se passe-t-il aujourd'hui ? »
  // Les éléments listés sont des ACTIONS À FAIRE : ils baissent dès qu'on
  // traite (l'ancien « X nouvelles réservations » comptait les créations des
  // 7 derniers jours et ne baissait jamais après traitement — trompeur).
  const contextParts: string[] = [];
  if (pendingToConfirm > 0) contextParts.push(`${pendingToConfirm} réservation${pendingToConfirm > 1 ? "s" : ""} à confirmer`);
  if (overdueReturns.length > 0) contextParts.push(`${overdueReturns.length} retour${overdueReturns.length > 1 ? "s" : ""} en retard`);
  if (urgentReturns.length > 0) contextParts.push(`${urgentReturns.length} retour${urgentReturns.length > 1 ? "s" : ""} imminent${urgentReturns.length > 1 ? "s" : ""}`);
  if (overdueMaintenance.length > 0) contextParts.push(`${overdueMaintenance.length} maintenance${overdueMaintenance.length > 1 ? "s" : ""} en retard`);
  if (kpis.activeReservations > 0) contextParts.push(`${kpis.activeReservations} location${kpis.activeReservations > 1 ? "s" : ""} en cours`);
  const contextSentence = contextParts.length > 0
    ? `Aujourd'hui : ${contextParts.join(" · ")}.`
    : "Aucune urgence signalée — la flotte tourne normalement aujourd'hui.";

  return (
    <PageShell
      /* Mobile : px-4 sur les côtés (le -mx-3 annule le p-3 de la zone
         principale) ; le fond #F6F8FB est peint par main, identique
         derrière l'en-tête et le contenu. Desktop inchangé. */
      className="dashboard-view gap-4 max-lg:-mx-3 max-lg:px-4 lg:gap-3"
      header={
        /* Conteneur en px-4 sur mobile : l'en-tête déborde de 4 px de
           plus (-mx-1) pour rester plein bord, comme avant. */
        <div className="flex flex-col gap-4 max-lg:-mx-1 lg:contents">
        {/* Hero mobile (rendu par AppHeader, variant="hero") : eyebrow
           (date) + salutation + résumé, puis UNE carte revenu marine
           (#0B1F4D, halo radial sans blur) — libellé « REVENUS DU MOIS »,
           montant text-4xl tabular-nums, badge de variation + « vs mois
           dernier ». Pas de mini-courbe des 30 derniers jours : aucune
           donnée journalière n'existe dans /api/dashboard — la courbe
           n'est ajoutée que si la donnée existe déjà. Desktop inchangé
           (panneau verre dans la bannière). */}
        <AppHeader
          variant="hero"
          eyebrow={todayLabel}
          title={greeting}
          subtitle={contextSentence}
          actions={heroAction}
          highlight={
            <AppHeaderStat
              label="Revenus du mois"
              amount={formatMAD(kpis.revenueThisMonth)}
              delta={`${Math.abs(kpis.revenueDelta)}%`}
              up={revenueUp}
              caption="vs mois dernier"
            />
          }
        />
        </div>
      }
    >
      {/* ============ 1. VUE IMMÉDIATE — en-tête + activité du jour ============ */}

      {/* ============ 2 + 3. BENTO OPÉRATIONNEL — desktop : Attention (4 col.)
          à côté des Retours prévus (8 col.) ; mobile : empilés, ordre inchangé ============ */}
      <div className="grid gap-3 lg:grid-cols-12 lg:items-stretch">
      <div className="lg:col-span-4">
      {/* ============ 2. NÉCESSITE VOTRE ATTENTION ============ */}
      <Card className="gap-0 lg:h-full">
        {hasAlerts ? (
          <CardContent className="py-3">
            <div className="flex items-center gap-2.5">
              <TypeIcon type="alert" />
              <h2 className="h-data-1 min-w-0">Nécessite votre attention</h2>
            </div>
            <ul className="-mx-2 mt-3">
              {kpis.unpaidCount > 0 && (
                <li>
                  <button
                    onClick={() => onNavigate?.("invoices")}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-start text-sm transition-colors duration-150 hover:bg-surface-card-hover hover:text-th-brand-text"
                  >
                    {/* Mobile : carré 36 px rouge clair · desktop : point rouge. */}
                    <AttentionIcon name="invoice" danger legacy={<span className="h-2 w-2 rounded-full bg-destructive" />} />
                    <span className="h-data-2 flex-1">{kpis.unpaidCount} facture{kpis.unpaidCount > 1 ? "s" : ""} impayée{kpis.unpaidCount > 1 ? "s" : ""}</span>
                    <AppIcon name="chevron-right" tone="neutral" size="sm" className="shrink-0" />
                  </button>
                </li>
              )}
              {overdueMaintenance.length > 0 && (
                <li>
                  {/* Maintenance — mobile : carré 36 px orange clair avec clé
                      à molette ; desktop : clé orange historique. Au survol
                      desktop la ligne s'éclaire en ambre (#FFFBEB) et le
                      chevron de renvoi apparaît (révélation conservée en ≥ lg,
                      toujours visible sur mobile). */}
                  <button
                    onClick={() => onNavigate?.("maintenance")}
                    className="group flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-start text-sm transition-colors duration-150 hover:bg-th-warning-soft dark:hover:bg-th-warning-soft"
                  >
                    <AttentionIcon name="maintenance" legacy={<AppIcon name="maintenance" size="sm" style={{ color: "var(--th-warning)" }} />} />
                    <span className="h-data-2 flex-1">{overdueMaintenance.length} maintenance{overdueMaintenance.length > 1 ? "s" : ""} en retard</span>
                    <AppIcon
                      name="chevron-right"
                      tone="neutral"
                      size="sm"
                      className="shrink-0 transition-opacity duration-150 lg:opacity-0 lg:group-hover:opacity-100 lg:group-focus-visible:opacity-100"
                    />
                  </button>
                </li>
              )}
              {overdueReturns.length > 0 && (
                <li>
                  <button
                    onClick={() => onNavigate?.("reservations")}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-start text-sm transition-colors duration-150 hover:bg-surface-card-hover hover:text-th-brand-text"
                  >
                    {/* Mobile : carré 36 px rouge clair · desktop : point rouge. */}
                    <AttentionIcon name="warning" danger legacy={<span className="h-2 w-2 rounded-full bg-destructive" />} />
                    <span className="h-data-2 flex-1">{overdueReturns.length} retour{overdueReturns.length > 1 ? "s" : ""} en retard</span>
                    <AppIcon name="chevron-right" tone="neutral" size="sm" className="shrink-0" />
                  </button>
                </li>
              )}
              {urgentReturns.length > 0 && (
                <li>
                  <button
                    onClick={() => onNavigate?.("reservations")}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-start text-sm transition-colors duration-150 hover:bg-surface-card-hover hover:text-th-brand-text"
                  >
                    {/* Mobile : carré 36 px orange clair · desktop : point orange. */}
                    <AttentionIcon name="clock" legacy={<span className="h-2 w-2 rounded-full bg-warning-strong" />} />
                    <span className="h-data-2 flex-1">{urgentReturns.length} retour{urgentReturns.length > 1 ? "s" : ""} imminent{urgentReturns.length > 1 ? "s" : ""}</span>
                    <AppIcon name="chevron-right" tone="neutral" size="sm" className="shrink-0" />
                  </button>
                </li>
              )}
              {pendingToConfirm > 0 && (
                <li>
                  <button
                    onClick={() => onNavigate?.("reservations")}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-start text-sm transition-colors duration-150 hover:bg-surface-card-hover hover:text-th-brand-text"
                  >
                    {/* Mobile : carré 36 px orange clair · desktop : point orange. */}
                    <AttentionIcon name="reservation" legacy={<span className="h-2 w-2 rounded-full bg-warning-strong" />} />
                    <span className="h-data-2 flex-1">{pendingToConfirm} réservation{pendingToConfirm > 1 ? "s" : ""} à confirmer</span>
                    <AppIcon name="chevron-right" tone="neutral" size="sm" className="shrink-0" />
                  </button>
                </li>
              )}
            </ul>
          </CardContent>
        ) : (
          <CardContent className="py-3">
            <div className="flex items-center gap-2.5">
              <TypeIcon type="alert" />
              <h2 className="h-data-1 min-w-0">Nécessite votre attention</h2>
            </div>
            <div className="mt-3 flex items-center gap-2 rounded-xl bg-success/12 px-3 py-2 text-sm text-success">
              <AppIcon name="success" size="sm" /> Tout est sous contrôle — aucune action urgente aujourd'hui.
            </div>
          </CardContent>
        )}
      </Card>
      </div>

      <div className="lg:col-span-8">
      {/* ============ 3. RETOURS PRÉVUS — une ligne par véhicule ============
          Mobile : chaque retour est une LIGNE de la carte (vignette 48 px,
          véhicule + plaque, client, « Retour 19/10 à 15:33 », pastille de
          statut à droite), séparée par un filet #E5EAF2 — plus de cartes
          imbriquées ni de liseré épais. Trois états de pastille : EN
          RETARD (#DC2626), SOUS 48 H (#F59E0B), À L'HEURE (#16A34A).
          Desktop : cartes imbriquées historiques, inchangées. Les retours
          sont triés par échéance : les retards arrivent en tête. */}
      <Card className="max-lg:gap-0">
        <CardHeader className="pt-3 pb-2">
          <SectionEyebrow
            icon="clock"
            label="Retours prévus"
            informationType="date"
            description="Véhicules en location et temps restant"
            action="Voir tout"
            onAction={() => onNavigate?.("reservations")}
          />
        </CardHeader>
        <CardContent className="pt-0 pb-3">
          {plannedReturns.length > 0 ? (
            /* Mobile : les lignes se suivent sans espacement (le filet
               #E5EAF2 les sépare) ; desktop : cartes espacées de 8 px. */
            <div className="lg:space-y-2">
              {/* 3 éléments maximum — pas de défilement interne à la carte,
                  le reste est accessible via « Voir tout ». */}
              {plannedReturns.slice(0, 3).map((rental, index) => (
                <ReturnCard key={rental.id} rental={rental} onOpen={() => onNavigate?.("reservations")} isFirst={index === 0} />
              ))}
              {plannedReturns.length > 3 && (
                <div className="max-lg:border-t max-lg:border-th-line dark:max-lg:border-th-line">
                  <LinkAction
                    className="w-full justify-center"
                    onClick={() => onNavigate?.("reservations")}
                  >
                    Voir tout ({plannedReturns.length})
                  </LinkAction>
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-5 text-center">
              <AppIcon name="success" tone="success" size="xl" className="mb-2" />
              <p className="h-data-2">Aucun retour prévu</p>
              <p className="h-meta mt-1">Aucun véhicule en location pour le moment.</p>
            </div>
          )}
        </CardContent>
      </Card>
      </div>
      </div>

      {/* ============ 4. KPI — Impayés + Disponibles en première ligne mobile ============ */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card>
          <CardContent className="flex h-full flex-col justify-between gap-3 p-3">
            <div className="flex items-start justify-between gap-2">
              <p className="h-eyebrow">Impayés</p>
              <TypeIcon type="alert" />
            </div>
            <div>
              <Amount variant="negative" className="text-lg leading-6">{formatMAD(kpis.unpaidTotal)}</Amount>
              <p className="h-meta mt-1">{kpis.unpaidCount} réservation(s)</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex h-full flex-col justify-between gap-3 p-3">
            <div className="flex items-start justify-between gap-2">
              <p className="h-eyebrow">Disponibles</p>
              <TypeIcon type="vehicle" />
            </div>
            <div>
              <p className="h-amount-lg">{formatNumber(kpis.availableVehicles)}</p>
              <p className="h-meta mt-1">sur {kpis.totalVehicles} véhicules</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex h-full flex-col justify-between gap-3 p-3">
            <div className="flex items-start justify-between gap-2">
              <p className="h-eyebrow">Revenus du mois</p>
              <TypeIcon type="money" />
            </div>
            <div>
              <Amount variant="neutral" className="text-lg leading-6">{formatMAD(kpis.revenueThisMonth)}</Amount>
              <div className="mt-1.5 flex items-center gap-2">
                <span className={cn("status-chip h-badge", revenueUp ? "tone-success" : "tone-danger")}>
                  {revenueUp ? <AppIcon name="arrow-up-right" size="sm" /> : <AppIcon name="arrow-down-right" size="sm" />}
                  {Math.abs(kpis.revenueDelta)}%
                </span>
                <span className="h-meta">vs mois dernier</span>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex h-full flex-col justify-between gap-3 p-3">
            <div className="flex items-start justify-between gap-2">
              <p className="h-eyebrow">Paiements</p>
              <TypeIcon type="money" />
            </div>
            <div>
              <Amount variant="positive" className="text-lg leading-6">{formatMAD(kpis.paymentsThisMonth)}</Amount>
              <p className="h-meta mt-1">Encaissé ce mois</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ============ 5. RÉSERVATIONS PAR STATUT ============ */}
      <div className="grid gap-3 lg:grid-cols-12 lg:items-stretch">
        <div className="lg:col-span-5">
          <ReservationsByStatusCard
            byStatus={data.reservationsByStatus}
            onNavigate={onNavigate}
          />
        </div>

        {/* ============ 6. DERNIÈRES RÉSERVATIONS — les plus récentes d'abord ============ */}
        <div className="lg:col-span-7">
          <NewReservationsCard
            reservations={recentReservations}
            newCount={newReservationsCount}
            pendingCount={pendingToConfirm}
            onNavigate={onNavigate}
          />
        </div>
      </div>

      {/* ============ 7. FLOTTE — état + maintenance ============ */}
      <div className="space-y-3">
        <div className="flex items-center gap-2.5">
          <TypeIcon type="vehicle" />
          <h2 className="h-data-1">Flotte</h2>
        </div>
        <div className="grid gap-3 lg:grid-cols-3">
          <Card>
            <CardHeader className="pt-3 pb-1">
              <CardTitle className="h-data-1">État de la flotte</CardTitle>
              <CardDescription className="h-meta">Répartition par statut</CardDescription>
            </CardHeader>
            <CardContent className="pt-1 pb-3">
              <div className="space-y-3">
                <FleetBar label="Disponibles" count={kpis.availableVehicles} total={kpis.totalVehicles} color="bg-success-strong" />
                <FleetBar label="Loués" count={kpis.rentedVehicles} total={kpis.totalVehicles} color="bg-info" />
                <FleetBar label="En maintenance" count={kpis.maintenanceVehicles} total={kpis.totalVehicles} color="bg-warning-strong" />
                <FleetBar label="Indisponibles" count={kpis.totalVehicles - kpis.availableVehicles - kpis.rentedVehicles - kpis.maintenanceVehicles} total={kpis.totalVehicles} color="bg-danger" />
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Button variant="outline" size="sm" className="gap-1.5 text-xs" onClick={() => onNavigate?.("vehicles")}>
                  <AppIcon name="vehicle" size="sm" /> Gérer flotte
                </Button>
                <Button variant="outline" size="sm" className="gap-1.5 text-xs" onClick={() => onNavigate?.("clients")}>
                  <AppIcon name="clients" size="sm" /> {kpis.totalClients} clients
                </Button>
              </div>
            </CardContent>
          </Card>

          <MaintenanceHierarchyCard maintenanceDue={data.maintenanceDue} onNavigate={onNavigate} />
        </div>
      </div>

      {/* ============ 8. REVENUS — évolution ============ */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-3 space-y-0 pt-3 pb-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <TypeIcon type="money" />
            <div className="min-w-0">
              <CardTitle className="h-data-1">Évolution des revenus</CardTitle>
              <CardDescription className="h-meta">6 derniers mois — HT vs TVA (MAD)</CardDescription>
            </div>
          </div>
          <Badge variant="secondary" className="shrink-0 gap-1">
            <AppIcon name="tax" size="sm" /> TVA 20%
          </Badge>
        </CardHeader>
        <CardContent className="pt-0 pb-3">
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={data.monthlyRevenue} margin={{ top: 5, right: 8, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="gradRev" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--chart-dashboard-primary)" stopOpacity={0.1} />
                  <stop offset="95%" stopColor="var(--chart-dashboard-primary)" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gradTva" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--chart-dashboard-secondary)" stopOpacity={0.14} />
                  <stop offset="95%" stopColor="var(--chart-dashboard-secondary)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} width={36} />
              <Tooltip
                formatter={(v: number, name: string) => [formatMAD(v), name]}
                contentStyle={{ backgroundColor: "var(--surface-overlay)", border: "none", borderRadius: "14px", fontSize: "12px", boxShadow: "var(--shadow-popover)" }}
                labelStyle={{ fontWeight: 700, marginBottom: 4 }}
              />
              <Area type="monotone" dataKey="revenue" name="Revenu HT" stroke="var(--chart-dashboard-primary)" strokeWidth={2} fill="url(#gradRev)" activeDot={{ r: 4 }} />
              <Area type="monotone" dataKey="tva" name="TVA collectée" stroke="var(--chart-dashboard-secondary)" strokeWidth={2} fill="url(#gradTva)" activeDot={{ r: 4 }} />
            </AreaChart>
          </ResponsiveContainer>
          <div className="h-meta mt-2 flex items-center gap-3">
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-chart-dashboard-primary" /> Revenu HT</span>
            <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-chart-dashboard-secondary" /> TVA collectée</span>
          </div>
        </CardContent>
      </Card>

      {/* ============ 9. FINANCE — indicateurs + évolution + détails ============ */}
      <FinanceSection />

      {/* La barre collante mobile « Nouvelle réservation » (CTA rouge pleine
          largeur) a été retirée : sur mobile, la création passe par le menu de
          choix du « + » de la barre de navigation inférieure
          (cf. src/app/page.tsx). Le bouton bleu de la bannière d'en-tête
          (`hidden sm:inline-flex`) est inchangé. */}
    </PageShell>
  );
}

// ============ Nouvelles réservations — les plus récentes d'abord, datées ============
// Répond à « je veux voir les nouvelles réservations en premier, avec les
// dates, pour faire la différence entre elles » : chaque ligne porte la date
// de création (« Créée aujourd'hui à 14:22 ») ET la période louée
// (« Du 01/10/2026 au 05/10/2026 · 4 j »).
function NewReservationsCard({
  reservations,
  newCount,
  pendingCount,
  onNavigate,
}: {
  reservations: NonNullable<DashboardData["recentReservations"]>;
  newCount: number;
  pendingCount: number;
  onNavigate?: (tab: Tab) => void;
}) {
  const now = new Date();

  // Libellé SANS ambiguïté : « créées ces 7 derniers jours » est un fait
  // d'historique (il ne baisse pas quand on confirme — c'est normal) ;
  // « à confirmer » est l'action à faire (il baisse dès qu'on traite).
  const descParts: string[] = [];
  if (newCount > 0) descParts.push(`${newCount} créée${newCount > 1 ? "s" : ""} ces 7 derniers jours`);
  if (pendingCount > 0) descParts.push(`${pendingCount} à confirmer`);

  return (
    <Card className="gap-0">
      <CardHeader className="pt-3 pb-2">
        <SectionEyebrow
          icon="new"
          label="Dernières réservations"
          description={
            descParts.length > 0
              ? `${descParts.join(" · ")} — la plus récente en tête`
              : "Dernières réservations enregistrées — la plus récente en tête"
          }
          action={reservations.length > 3 ? "Voir tout" : undefined}
          onAction={() => onNavigate?.("reservations")}
          informationType="date"
          tone="info"
        />
      </CardHeader>
      <CardContent className="pt-0 pb-3">
        {reservations.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-5 text-center">
            <AppIcon name="reservation" tone="neutral" size="xl" className="mb-2" />
            <p className="h-data-2">Aucune réservation enregistrée</p>
            <p className="h-meta mt-1">Les nouvelles réservations apparaîtront ici, datées.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {/* 3 éléments maximum — pas de défilement interne à la carte. */}
            {reservations.slice(0, 3).map((r) => {
              const fresh = isFreshReservation(r.createdAt, now);
              const clientName = r.client.companyName || `${r.client.firstName} ${r.client.lastName}`;
              return (
                <button
                  key={r.id}
                  onClick={() => onNavigate?.("reservations")}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-card p-3 text-start transition-colors duration-150 hover:bg-surface-card-hover",
                    fresh ? "bg-amber-bg/60 dark:bg-info/10" : "bg-transparent"
                  )}
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-surface-field">
                    <VehicleImage
                      vehicle={r.vehicle}
                      alt=""
                      className="h-full w-full object-cover"
                      fallback={<AppIcon name="vehicle" tone="neutral" size="md" />}
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="h-data-1 truncate">{r.vehicle.brand} {r.vehicle.model}</span>
                      <span className={PLATE_CHIP_CLASS}>{r.vehicle.plate}</span>
                      {/* Règle « 2 badges max » : statut principal + icônes. */}
                      <ReservationStatusBadge status={r.status as keyof typeof RESERVATION_STATUS} />
                      {fresh && (
                        <IndicatorIcon name="new" label="Nouvelle réservation" tone="warning" />
                      )}
                    </div>
                    <p className="h-data-2 mt-0.5 truncate">{clientName}</p>
                    {/* Datation : création (pour distinguer les arrivées)
                        + période louée (pour distinguer les séjours). */}
                    <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="h-meta tabular-nums text-info">
                        {createdAtLabel(r.createdAt, now)}
                      </span>
                      <span className="h-meta tabular-nums">
                        Location du {formatDate(r.startDate)} au {formatDate(r.endDate)} · {r.days} j
                      </span>
                      <span className="h-ref font-sans">{r.reference}</span>
                    </p>
                  </div>

                  <div className="hidden shrink-0 text-right sm:block">
                    <Amount variant="neutral" className="h-amount-lg">{formatMAD(r.totalTTC)}</Amount>
                    <p className="h-ref font-sans mt-0.5">{timeAgoLabel(r.createdAt, now)}</p>
                  </div>
                  <AppIcon name="chevron-right" tone="neutral" size="sm" className="shrink-0" />
                </button>
              );
            })}
            {reservations.length > 3 && (
              <LinkAction
                className="w-full justify-center"
                onClick={() => onNavigate?.("reservations")}
              >
                Voir tout ({reservations.length})
              </LinkAction>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function FleetBar({ label, count, total, color }: { label: string; count: number; total: number; color: string }) {
  const pct = total > 0 ? (count / total) * 100 : 0;
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-xs">
        <span className="h-meta flex items-center gap-2"><span className={cn("h-2 w-2 rounded-full", color)} />{label}</span>
        <span className="h-data-2 tabular-nums">{count}</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-field">
        <motion.div initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.6, ease: "easeOut" }} className={cn("h-full rounded-full", color)} />
      </div>
    </div>
  );
}

// ============ Maintenance — hiérarchie URGENT / EN RETARD / À VENIR / PLANIFIÉ ============
function MaintenanceHierarchyCard({
  maintenanceDue,
  onNavigate,
}: {
  maintenanceDue: DashboardData["maintenanceDue"];
  onNavigate?: (tab: Tab) => void;
}) {
  const buckets = { late: [] as typeof maintenanceDue, urgent: [] as typeof maintenanceDue, upcoming: [] as typeof maintenanceDue, planned: [] as typeof maintenanceDue };

  maintenanceDue.forEach((m) => {
    const d = daysUntil(m.scheduledDate);
    if (d !== null && d < 0) buckets.late.push(m);
    else if (m.status === "in_progress" || (d !== null && d <= 2)) buckets.urgent.push(m);
    else if (d !== null && d <= 14) buckets.upcoming.push(m);
    else buckets.planned.push(m);
  });

  const sections: { key: keyof typeof buckets; label: string; tone: string; dot: string }[] = [
    { key: "late", label: "En retard", tone: "text-destructive", dot: "bg-destructive" },
    { key: "urgent", label: "Urgent", tone: "text-warning", dot: "bg-warning-strong" },
    { key: "upcoming", label: "À venir", tone: "text-info", dot: "bg-info" },
    { key: "planned", label: "Planifié", tone: "text-muted-foreground", dot: "bg-surface-field-foreground" },
  ];

  const total = maintenanceDue.length;

  return (
    <Card className="lg:col-span-2">
      <CardHeader className="pt-3 pb-1">
        <SectionEyebrow
          icon="warning"
          label="Maintenance"
          informationType="tool"
          description={`${total} intervention(s) sous 30 jours`}
          action="Voir tout"
          onAction={() => onNavigate?.("maintenance")}
          tone={buckets.late.length > 0 ? "danger" : "warning"}
        />
      </CardHeader>
      <CardContent className="pt-1 pb-3">
        {total === 0 ? (
          <p className="py-5 text-center text-sm text-muted-foreground">Aucune maintenance à venir</p>
        ) : (
          <div className="space-y-3">
            {sections.map(({ key, label, tone, dot }) => {
              const items = buckets[key];
              if (items.length === 0) return null;
              return (
                <div key={key}>
                  <div className="mb-1.5 flex items-center gap-2">
                    <span className={cn("h-1.5 w-1.5 rounded-full", dot)} />
                    <span className={cn("h-eyebrow", tone)}>{label}</span>
                    <span className="h-ref font-sans">({items.length})</span>
                  </div>
                  <div className="space-y-1.5">
                    {items.slice(0, 3).map((m) => {
                      const type = MAINTENANCE_TYPES[m.type as keyof typeof MAINTENANCE_TYPES];
                      const days = daysUntil(m.scheduledDate);
                      return (
                        <button
                          key={m.id}
                          onClick={() => onNavigate?.("maintenance")}
                          // Action de maintenance : bouton secondaire ENCADRÉ —
                          // filet #E2E8F0, texte #0F172A ; au survol le filet
                          // et le libellé passent au rouge AHMED RED.
                          // (Les tailles sont écrites en utilitaires plutôt
                          //  qu'en .h-data-2 / .h-meta : ces classes figent la
                          //  couleur en #0F172A, qui bloquerait le survol.)
                          className="flex w-full items-center gap-2.5 rounded-xl border border-th-line bg-th-surface px-2.5 py-2.5 text-start text-th-ink transition-colors duration-150 hover:border-[#D90429] hover:text-[#D90429]"
                        >
                          <AppIcon name="maintenance" tone="neutral" size="sm" className="shrink-0" />
                          <span className="min-w-0 flex-1 truncate text-[13px] font-medium">
                            {m.vehicle.brand} {m.vehicle.model}
                            {type?.label ? <span className="text-xs font-normal"> · {type.label}</span> : null}
                          </span>
                          <span className={cn("status-chip h-badge shrink-0", urgencyClass(days))}>{urgencyLabel(days)}</span>
                        </button>
                      );
                    })}
                    {items.length > 3 && (
                      <p className="px-1 text-[11px] text-muted-foreground">+{items.length - 3} de plus</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ============ Finance — Indicateurs + Évolution + Détails ============
function FinanceSection() {
  const [expenses, setExpenses] = useState<any>(null);
  const [accounting, setAccounting] = useState<any>(null);
  // « Voir tout » local : la liste reste limitée à 3 éléments dépliés.
  const [showAllVehicles, setShowAllVehicles] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [expRes, accRes] = await Promise.all([
          fetch("/api/expenses/summary"),
          fetch("/api/accounting"),
        ]);
        if (expRes.ok) { const j = await expRes.json(); if (!cancelled) setExpenses(j); }
        if (accRes.ok) { const j = await accRes.json(); if (!cancelled) setAccounting(j); }
      } catch {}
    })();
    return () => { cancelled = true; };
  }, []);

  if (!expenses || !accounting) {
    return <Card className="h-96 animate-pulse bg-surface-field" />;
  }

  // Palette data — une couleur nette par type de dépense, jamais terreuse.
  const TYPE_COLORS: Record<string, string> = {
    fuel: "var(--chart-4)",          // amber
    insurance: "var(--chart-1)",     // blue
    maintenance: "var(--chart-6)",   // slate
    repair: "var(--chart-2)",        // teal
    registration: "var(--chart-5)",  // violet
    parking: "var(--chart-3)",       // green
    toll: "var(--ink-mute)",         // graphite
    other: "var(--muted-foreground)",
  };

  return (
      <div className="space-y-3">
      <div className="flex items-center gap-2.5">
        <TypeIcon type="money" />
        <h2 className="h-data-1">Finance</h2>
      </div>

      <Card>
        {/* INDICATEURS */}
        <CardContent className="grid grid-cols-2 gap-3 py-3 sm:grid-cols-4">
          <FinanceStat label="Total HT" value={formatMAD(accounting.summary.totalHT)} />
          <FinanceStat label="TVA 20%" value={formatMAD(accounting.summary.totalTVA)} />
          <FinanceStat label="Total TTC" value={formatMAD(accounting.summary.totalTTC)} />
          <FinanceStat label="Impayés" value={formatMAD(accounting.summary.totalUnpaid)} tone="danger" />
        </CardContent>

        {/* ÉVOLUTION — séparée par l'espace, sans filet */}
        <CardContent className="py-3">
          <div className="mb-3 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="h-data-2">Comptabilité {accounting.year}</p>
              <p className="h-meta mt-0.5">TVA collectée et revenus par mois</p>
            </div>
            <Badge variant="secondary" className="shrink-0 gap-1"><AppIcon name="trend-up" size="sm" /> {accounting.summary.invoiceCount} factures</Badge>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={accounting.monthlyTVA} margin={{ top: 5, right: 8, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="gradTVA2" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--chart-dashboard-secondary)" stopOpacity={0.12} />
                  <stop offset="95%" stopColor="var(--chart-dashboard-secondary)" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gradRev2" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--chart-dashboard-primary)" stopOpacity={0.1} />
                  <stop offset="95%" stopColor="var(--chart-dashboard-primary)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} width={36} />
              <Tooltip formatter={(v: number) => formatMAD(v)} contentStyle={{ backgroundColor: "var(--surface-overlay)", border: "none", borderRadius: "14px", fontSize: "12px", boxShadow: "var(--shadow-popover)" }} />
              <Area type="monotone" dataKey="revenue" name="Revenu HT" stroke="var(--chart-dashboard-primary)" strokeWidth={2} fill="url(#gradRev2)" />
              <Area type="monotone" dataKey="tva" name="TVA collectée" stroke="var(--chart-dashboard-secondary)" strokeWidth={2} fill="url(#gradTVA2)" />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>

        {/* DÉTAILS — séparés par l'espace, sans filet */}
        <CardContent className="grid gap-3 py-3 lg:grid-cols-2">
          <div>
            <div className="mb-3 flex items-center justify-between">
              <p className="h-data-2">Dépenses par véhicule</p>
              <Amount variant="neutral" className="h-amount-md">{formatMAD(expenses.grandTotalTTC)}</Amount>
            </div>
            {expenses.byVehicle.length === 0 ? (
              <p className="py-4 text-center text-sm text-muted-foreground">Aucune dépense enregistrée</p>
            ) : (
              <div className="space-y-2">
                {/* 3 éléments dépliés — pas de défilement interne à la carte. */}
                {(showAllVehicles ? expenses.byVehicle : expenses.byVehicle.slice(0, 3)).map((item: any, idx: number) => {
                  const pct = expenses.grandTotalTTC > 0 ? Math.round((item.totalTTC / expenses.grandTotalTTC) * 100) : 0;
                  return (
                    <div key={idx} className="rounded-xl bg-surface-card-hover p-3">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="h-data-2 truncate">{item.vehicle?.brand} {item.vehicle?.model} <span className="h-meta font-normal">· {item.vehicle?.plate}</span></span>
                        <Amount variant="neutral" className="h-amount-sm shrink-0">{formatMAD(item.totalTTC)}</Amount>
                      </div>
                      <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-surface-field">
                        <div className="h-full rounded-full bg-info/70" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
                {expenses.byVehicle.length > 3 && (
                  <LinkAction
                    className="w-full justify-center"
                    onClick={() => setShowAllVehicles((v) => !v)}
                    aria-expanded={showAllVehicles}
                    expanded={showAllVehicles}
                  >
                    {showAllVehicles ? "Réduire" : `Voir tout (${expenses.byVehicle.length})`}
                  </LinkAction>
                )}
              </div>
            )}
          </div>

          <div>
            <div className="mb-3 flex items-center justify-between">
              <p className="h-data-2">Répartition par type</p>
              {accounting.topClients.length > 0 && <p className="text-xs text-muted-foreground">Top clients ci-dessous</p>}
            </div>
            <div className="space-y-2">
              {expenses.byType.map((t: any, idx: number) => {
                const pct = expenses.grandTotalTTC > 0 ? Math.round((t.totalTTC / expenses.grandTotalTTC) * 100) : 0;
                const color = TYPE_COLORS[t.type] || "var(--muted-foreground)";
                return (
                  <div key={idx}>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="h-meta flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: color }} />
                        {t.label}
                      </span>
                      <div className="flex items-center gap-2">
                        <Amount variant="neutral" className="h-amount-sm">{formatMAD(t.totalTTC)}</Amount>
                        <span className="h-ref font-sans">{pct}%</span>
                      </div>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-field">
                      <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: color }} />
                    </div>
                  </div>
                );
              })}
            </div>

            {accounting.topClients.length > 0 && (
              <div className="mt-3">
                <p className="h-eyebrow mb-2">Top clients</p>
                <div className="space-y-1.5">
                  {accounting.topClients.slice(0, 4).map((c: any, idx: number) => (
                    <div key={c.name} className="flex items-center gap-2 text-xs">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-surface-field text-[10px] font-bold text-muted-foreground">{idx + 1}</span>
                      <span className="h-data-2 flex-1 truncate">{c.name}</span>
                      <Amount variant="neutral" className="h-amount-sm">{formatMAD(c.totalTTC)}</Amount>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function FinanceStat({ label, value, tone }: { label: string; value: string; tone?: "success" | "danger" }) {
  const variant = tone === "success" ? "positive" : tone === "danger" ? "negative" : "neutral";
  return (
    <div>
      <p className="h-eyebrow">{label}</p>
      <Amount variant={variant} className="h-amount-md mt-1 block">{value}</Amount>
    </div>
  );
}

// ============ Réservations par statut — donut + légende actionable ============
// Remplace l'ancien bloc « Flotte par catégorie » : suivre le pipeline des
// réservations (en attente → confirmée → en cours → terminée, sans oublier
// annulée et no-show) est l'indicateur opérationnel central du tableau de
// bord. Chaque ligne de légende mène à la vue Réservations.
function ReservationsByStatusCard({
  byStatus,
  onNavigate,
}: {
  byStatus: DashboardData["reservationsByStatus"];
  onNavigate?: (tab: Tab) => void;
}) {
  const total = byStatus.reduce((s, r) => s + r.count, 0);
  // Le donut ne trace que les statuts non nuls (une part à 0 n'aurait aucun
  // rendu visuel) ; la légende, elle, liste tout, même à 0.
  const slices = byStatus.filter((r) => r.count > 0);

  return (
    // @container/status : la carte occupe maintenant toute la largeur de la page.
    // Les ruptures internes suivent donc la largeur de LA CARTE, pas celle de l'écran.
    // Fond identique aux autres blocs du tableau de bord (carte blanche,
    // filet standard) : seule la pastille d'icône porte le ton « info ».
    <Card className="@container/status h-full">
      <CardHeader className="pt-3 pb-1">
        <SectionEyebrow
          icon="reservation"
          label="Réservations par statut"
          informationType="date"
          description={`${total} réservation${total > 1 ? "s" : ""} au total`}
          action="Voir tout"
          onAction={() => onNavigate?.("reservations")}
          tone="info"
        />
      </CardHeader>
      <CardContent className="pt-1 pb-3">
        {total === 0 ? (
          <div className="flex flex-col items-center justify-center py-5 text-center">
            <AppIcon name="reservation" tone="neutral" size="xl" className="mb-2" />
            <p className="h-data-2">Aucune réservation</p>
            <p className="h-meta mt-1">Créez une réservation pour voir la répartition par statut.</p>
          </div>
        ) : (
          // Donut + légende côte à côte seulement si la carte est assez large
          // (≥ 32rem) ; sinon la légende passe sous le donut.
          <div className="grid gap-3 @lg/status:grid-cols-2">
            <div className="relative">
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie data={slices} dataKey="count" nameKey="status" cx="50%" cy="50%" innerRadius={55} outerRadius={80} paddingAngle={3} stroke="var(--surface-card)" strokeWidth={2}>
                    {slices.map((s) => (
                      <Cell
                        key={s.status}
                        fill={RESERVATION_STATUS_CHART_COLORS[s.status as keyof typeof RESERVATION_STATUS] ?? "var(--muted-foreground)"}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(v: number, n: string) => {
                      const meta = RESERVATION_STATUS[n as keyof typeof RESERVATION_STATUS];
                      const pct = total > 0 ? Math.round((v / total) * 100) : 0;
                      return [`${v} réservation(s) · ${pct}%`, meta?.label ?? n];
                    }}
                    contentStyle={{ backgroundColor: "var(--surface-overlay)", border: "none", borderRadius: "14px", fontSize: "12px", boxShadow: "var(--shadow-popover)" }}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <p className="h-amount-lg">{total}</p>
                <p className="h-eyebrow mt-0.5">Réservations</p>
              </div>
            </div>
            {/* Légende : une colonne quand elle est à droite du donut, deux
                colonnes quand elle passe dessous (carte étroite) — la carte
                reste compacte au lieu de s'allonger sur six lignes. */}
            <div className="grid content-center gap-1.5 @sm/status:grid-cols-2 @lg/status:grid-cols-1">
              {byStatus.map((s) => {
                const meta = RESERVATION_STATUS[s.status as keyof typeof RESERVATION_STATUS];
                const pct = total > 0 ? Math.round((s.count / total) * 100) : 0;
                const color = RESERVATION_STATUS_CHART_COLORS[s.status as keyof typeof RESERVATION_STATUS] ?? "var(--muted-foreground)";
                return (
                  <button
                    key={s.status}
                    onClick={() => onNavigate?.("reservations")}
                    className="flex items-center justify-between gap-2 rounded-lg px-2 py-2 text-start transition-colors duration-150 hover:bg-surface-card-hover"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ backgroundColor: color }} />
                      <span className="h-data-2 truncate">{meta?.label ?? s.status}</span>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="h-data-2 tabular-nums">{s.count}</span>
                      <span className="h-ref font-sans">{pct}%</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
