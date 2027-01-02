/* ============================================================
   TYPES DU TABLEAU DE BORD — contrat de /api/dashboard (v2)
   ------------------------------------------------------------
   Aucune valeur n'est calculée ici : ce fichier ne décrit que la
   FORME des données. Les règles métier (urgences, deltas, périodes,
   occupation) vivent dans `dashboard-cockpit.ts` et sont testées.
   ============================================================ */

export type Locale = "fr" | "ar";

/** Tonalité d'un statut. Mapping unique dans tout l'écran. */
export type Tone = "neutral" | "info" | "success" | "warning" | "danger" | "brand";

/** Gravité d'une action : pilote l'ordre du centre d'action. */
export type Severity = "critical" | "high" | "medium";

export type ActionKind =
  | "late_return"
  | "late_departure"
  | "unpaid"
  | "maintenance"
  | "infraction"
  | "document"
  | "claim";

export type QuickActionKind = "relaunch" | "close_return" | "plan" | "call" | "open";

/** Texte bilingue. Les noms propres restent une simple chaîne. */
export type Localized = string | Record<Locale, string>;

/** Une ligne du centre d'action « À traiter maintenant ». */
export interface ActionItemData {
  id: string;
  kind: ActionKind;
  severity: Severity;
  /** Titre court : ce qui est en cause (« Renault Clio 5 · 34567-C-8 »). */
  title: Localized;
  /** Détail factuel : ce qui est arrivé, en une ligne. */
  detail: Localized;
  /** Montant en MAD, si l'élément en porte un. */
  amount?: number;
  /** Ancienneté en jours (positif = il y a N jours). */
  ageDays?: number;
  /** Échéance en jours, documents uniquement (0 = aujourd'hui). */
  inDays?: number;
  /** Échéance civile de la facture : négatif = dépassée, absent = non renseignée. */
  invoiceDueInDays?: number;
  /** Plaque du véhicule lié, uniquement si son accès est autorisé. */
  vehiclePlate?: string;
  /** ID du dossier exact, lorsque le module de destination sait l’ouvrir. */
  recordId?: string;
  /** Libellé de l'action proposée, traduit. */
  actionLabel: Record<Locale, string>;
  action: QuickActionKind;
  /** Cible de navigation après l'action. */
  target: string;
}

/** Une ligne de la bande KPI. */
export interface KpiData {
  id: "revenue" | "occupancy" | "available" | "unpaid" | "active";
  label: Record<Locale, string>;
  /** Valeur brute. `format: "mad"` = montant, `"pct"` = pourcentage, `"count"` = entier. */
  value: number;
  format: "mad" | "pct" | "count";
  /** Delta en points de % (ou % relatif pour les montants). */
  delta?: number;
  deltaUnit?: "pct" | "pp";
  /** Période de comparaison, lisible (« vs même période en octobre »). */
  compareLabel?: Record<Locale, string>;
  /** Série journalière du mois en cours (max ~31 points) pour la
      sparkline (null = pas de tendance). */
  spark?: number[] | null;
  /** Série journalière de la période de référence (M-1 à date), même
      découpage que `spark`. Absente = la courbe M-1 n'est pas tracée. */
  prevSpark?: number[] | null;
  /** Sous-ligne : contexte chiffré (« sur 38 véhicules »). */
  foot?: Record<Locale, string>;
  tone?: Tone;
  /** Total de la période précédente (même fenêtre, mois dernier) — revenus. */
  prevTotal?: number;
  /** Nombre de réservations contribuant au montant, absent si la série est indisponible. */
  reservationCount?: number;
  /** Nombre de factures impayées correspondant au KPI `unpaid`. */
  unpaidCount?: number;
  /** Ancienneté max en jours sur tous les impayés — null s'il n'y en a aucun. */
  oldestUnpaidDays?: number | null;
  /** Locations en cours dont le retour est dépassé. */
  overdueCount?: number;
  /** Véhicules loués, seuls comptés au numérateur du taux d’occupation. */
  occupiedCount?: number;
  /** Nombre de véhicules utilisables, hors atelier et hors service. */
  usableVehicles?: number;
  /** Taux de disponibilité du parc total. */
  availabilityRate?: number;
  /** Nombre total de véhicules de la flotte. */
  totalVehicles?: number;
  /** Dénominateur des pastilles : véhicules actifs — disponibles. */
  totalActive?: number;
  /** Libellé court (mobile). */
  shortLabel?: Record<Locale, string>;
}

/** Segment de répartition de la flotte. */
export interface FleetSlice {
  id: "rented" | "reserved" | "available" | "maintenance" | "out";
  label: Record<Locale, string>;
  count: number;
  tone: Tone;
}

/** Identité et statut courant issus de la lecture autorisée de la flotte. */
export interface ParkingVehicle {
  id: string;
  plate: string;
  status: string;
  brand?: string;
  model?: string;
  returnAt?: string;
  reservationId?: string;
}

/** Barre du mini-Gantt (planning 7 jours). */
export interface PlanningRow {
  id: string;
  plate: string;
  vehicle: string;
  /** Index jour 0-6 du début et de la fin (fin incluse). */
  start: number;
  end: number;
  /** État du véhicule sur la fenêtre. */
  state: "free" | "rented" | "reserved" | "maintenance";
  client: string;
  /** Vrai si le retour est dépassé (barre hachurée côté sortie). */
  late?: boolean;
}

export interface PlanningDay {
  /** Clé stable (ISO court). */
  key: string;
  short: Record<Locale, string>;
  /** Jour courant. */
  today: boolean;
  /** Week-end (vendredi/samedi au Maroc) — teinte de fond. */
  off: boolean;
}

/** Départ ou retour du jour. */
export interface MovementRow {
  id: string;
  /** Référence publique de réservation, lorsque fournie avec le mouvement. */
  reference?: string;
  kind: "departure" | "return";
  /** Heure de l'événement, ISO. */
  at: string;
  plate: string;
  vehicle: string;
  client: string;
  /** Prénom du contact (messages pré-remplis). Absent = formule sans prénom. */
  clientFirstName?: string;
  /** Langue de contact du client. Absente = langue de l'interface. */
  clientLang?: Locale;
  /** Numéro utilisé pour les liens tel: / wa.me — JAMAIS affiché dans l'UI. */
  phone: string;
  clientLocale?: Locale;
  /** Statut affiché (badge). */
  status: { tone: Tone; label: Record<Locale, string> };
  /** Écart en jours : négatif = en retard, 0 = aujourd'hui. */
  offsetDays: number;
  /** Retard lisible : « +23 j ». */
  lateLabel?: string;
  /** Montant restant dû sur le dossier, si applicable. */
  balance?: number;
  /** Vrai si le client est en liste noire (rare, donc visible). */
  flagged?: boolean;
}

export type SearchIndexEntry = {
  id: string;
  kind: "vehicle" | "client" | "reservation" | "invoice";
  label: string;
  meta: string;
  plate?: string;
  reservationStatus?: string;
  /** Période connue dans l'aperçu local ; la recherche live interroge la base. */
  reservationPeriod?: { start: string; end: string };
};

export type DashboardPeriodKey = "month" | "previous" | "week";

/** Identifiants publics des données indisponibles, jamais des messages d'exception. */
export type DashboardWarning =
  | `kpis.${KpiData["id"]}` | "kpis.revenue.delta" | "kpis.unbilledReservations" | "kpis.overdueInvoices"
  | "fleet" | "planning" | "searchIndex"
  | `actions.${ActionKind}`
  | `movements.${"departures" | "returns" | "overdueReturns"}` | `todayCounts.${"departures" | "returns"}`;

/** Dossier compté dans les encaissements de la période, par jour civil de création. */
export interface RevenueReservation {
  reference: string;
  day: string;
  amount: number;
}

export interface DashboardSnapshot {
  /** Ne jamais substituer le jeu de démonstration à une section live en échec. */
  source?: "demo" | "live";
  warnings?: string[];
  /** Identité affichée. */
  user: { firstName: string; fullName: string; role: Record<Locale, string>; agency: string };
  /** Instant de référence (ISO) — pilote salutation, date, fenêtres. */
  now: string;
  kpis: KpiData[];
  actions: ActionItemData[];
  fleet: FleetSlice[];
  parkingVehicles?: ParkingVehicle[];
  revenueReservations?: RevenueReservation[];
  planning: { days: PlanningDay[]; rows: PlanningRow[] };
  movements: { departures: MovementRow[]; returns: MovementRow[] };
  /** Premier retour actif prévu après aujourd’hui, distinct des mouvements du jour. */
  nextReturn?: MovementRow;
  /** Annonces non actionnables (info). Toujours ≤ 2. */
  notices: Array<{ id: string; tone: Tone; message: Record<Locale, string> }>;
  searchIndex: SearchIndexEntry[];
  /** Comptages non plafonnés du jour civil de Casablanca, hors retards des jours précédents. Null = inconnu. */
  todayCounts?: { departures: number | null; returns: number | null };
  /** Réservations sans facture émise, séparées des factures impayées. */
  overdueInvoices?: { amount: number; count: number };
  unbilledReservations?: { amount: number; count: number };
  /** Fenêtre [from, to[ par date de création, pour le montant encaissé déclaré des réservations. */
  period: { key?: DashboardPeriodKey; from: string; to: string; label: Record<Locale, string> };
}

export interface DemoFlags {
  /** Force l'état de chargement (squelettes). */
  loading?: boolean;
  /** Force l'état d'erreur (panneau réessayer). */
  error?: boolean;
  /** Force l'état vide (aucun mouvement, aucun impayé). */
  empty?: boolean;
  /** Rend indisponible uniquement le nombre de retours du jour. */
  partial?: boolean;
  /** Injecte des données extrêmes (retard 60 j, nom très long, 7 chiffres). */
  extreme?: boolean;
}
