"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Table } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { formatMAD, formatNumber, formatDate, daysUntil, urgencyClass, urgencyLabel } from "@/lib/format";
import { MAINTENANCE_STATUS, MAINTENANCE_TYPES } from "@/lib/constants";
import { MaintenanceTypeChip, StatusBadge } from "@/components/shared/badges";
import { IconTile, type StatusTone } from "@/components/shared/icon-tile";
import { AppIcon, type AppIconName } from "@/components/shared/app-icon";
import { PageShell } from "@/components/ui/PageShell";
import { AppHeader, PageHeaderBanner } from "@/components/shared/app-header";
import { useNavigationReady } from "@/components/shared/navigation-readiness";
import { SectionResults, SectionLoadError } from "@/components/shared/section-results";
import { EmptyState } from "@/components/shared/empty-state";
import { PlateBadge } from "@/components/cockpit/ck-primitives";
import { Skeleton } from "@/components/ui/skeleton";
import { motionDuration, MOTION_EASE } from "@/lib/motion-durations";
import { VehicleImage } from "@/components/shared/vehicle-image";
import { toast } from "@/lib/sonner-util";
import { emitCountersRefresh } from "@/lib/refresh-bus";

/* ============================================================
   Types
   ============================================================ */

interface MaintenanceRecord {
  id: string;
  vehicleId: string;
  type: string;
  title: string;
  description?: string | null;
  scheduledDate: string;
  completedDate?: string | null;
  status: string;
  costHT?: number | null;
  providerName?: string | null;
  mileageAtService?: number | null;
  createdAt: string;
  vehicle: {
    id: string;
    brand: string;
    model: string;
    plate: string;
    year: number;
    category: { name: string };
  };
}

const TYPE_ICONS: Record<string, AppIconName> = {
  oil_change: "fluid",
  adblue: "adblue",
  tires: "tyre",
  brakes: "brakes",
  technical_inspection: "checklist-done",
  insurance_renewal: "security",
  vignette: "receipt",
  repair: "maintenance",
  other: "settings",
};


/* ============================================================
   StatCard — Desktop KPI
   ------------------------------------------------------------
   La rangée mobile de puces de statut (KpiChip, défilement
   horizontal) a été supprimée : sur mobile, les onglets
   « À faire / En cours / Historique » portent seuls les compteurs.
   ============================================================ */

function StatCard({
  label,
  value,
  icon,
  tone,
  pulse,
}: {
  label: string;
  value: number;
  icon: AppIconName;
  tone: StatusTone;
  pulse?: boolean;
}) {
  return (
    <Card
      className={cn(
        "p-4",
        pulse && value > 0 && "border-danger/30"
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="h-eyebrow">{label}</p>
          <p
            className={cn(
              "h-amount-xl mt-1.5 tabular-nums",
              pulse && value > 0 && "text-danger"
            )}
          >
            {value}
          </p>
        </div>
        <span className="relative">
          <IconTile name={icon} tone={tone} />
          {pulse && value > 0 && (
            <span className="absolute -end-1 -top-1 flex h-3.5 w-3.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-danger opacity-75 motion-reduce:animate-none" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-danger" />
            </span>
          )}
        </span>
      </div>
    </Card>
  );
}

/* ============================================================
   Desktop Table Row
   ============================================================ */

function DesktopRow({
  record,
  onClick,
}: {
  record: MaintenanceRecord;
  onClick: () => void;
}) {
  const status = MAINTENANCE_STATUS[record.status as keyof typeof MAINTENANCE_STATUS];
  const typeIcon = TYPE_ICONS[record.type] ?? "maintenance";
  const days = daysUntil(record.scheduledDate);
  const isOverdue =
    days !== null && days < 0 && record.status !== "completed" && record.status !== "cancelled";

  return (
    <motion.tr
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: motionDuration("fast"), ease: MOTION_EASE }}
      onClick={onClick}
      role="button"
      tabIndex={0}
      aria-label={`Ouvrir la maintenance ${record.title} — ${record.vehicle.brand} ${record.vehicle.model}`}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onClick();
        }
      }}
      className={cn(
        "group cursor-pointer border-b border-line transition-colors hover:bg-surface-card-hover active:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/45",
        isOverdue && "border-s-2 border-s-danger bg-danger-soft/30"
      )}
    >
      {/* Tâche */}
      <td className="px-5 py-3.5">
        <div className="flex min-w-0 items-center gap-3">
          <IconTile name={typeIcon} tone={isOverdue ? "danger" : "neutral"} className="shrink-0" />
          <span className="h-data-2 min-w-0 truncate font-medium" title={record.title}>{record.title}</span>
        </div>
      </td>
      {/* Véhicule */}
      <td className="px-4 py-3.5">
        <div>
          <p className="h-data-2 truncate" title={`${record.vehicle.brand} ${record.vehicle.model}`}>
            {record.vehicle.brand} {record.vehicle.model}
          </p>
          <PlateBadge plate={record.vehicle.plate} compact className="mt-0.5" />
        </div>
      </td>
      {/* Catégorie */}
      <td className="px-4 py-3.5">
        <MaintenanceTypeChip type={record.type} />
      </td>
      {/* Date prévue */}
      <td className="px-4 py-3.5">
        <span
          className={cn(
            "h-data-2 tabular-nums",
            isOverdue && "font-semibold text-danger"
          )}
        >
          {formatDate(record.scheduledDate)}
        </span>
      </td>
      {/* Prestataire */}
      <td className="px-4 py-3.5">
        <span className="h-data-2 block truncate" title={record.providerName || undefined}>{record.providerName || "—"}</span>
      </td>
      {/* Coût HT */}
      <td className="px-4 py-3.5 text-end">
        <span className="h-amount-sm">{record.costHT ? formatMAD(record.costHT) : "—"}</span>
      </td>
      {/* Statut */}
      <td className="px-4 py-3">
        <StatusBadge
          tone={(status?.color ?? "tone-neutral").replace("tone-", "") as StatusTone}
          label={status?.label}
        />
      </td>
      {/* Action */}
      <td className="w-10 px-4 py-3.5">
        <AppIcon name="chevron-right" size="sm" tone="neutral" />
      </td>
    </motion.tr>
  );
}

/* ============================================================
   Mobile Card (swipeable)
   ------------------------------------------------------------
   Finition mobile — tokens de l'en-tête : surface #FFFFFF, filet
   #E5E5E5, texte #171717, muted #737373.

     • filet de 3 px (jamais la barre épaisse arrondie qui
       suivait les coins) : `border-s-[3px]` + `border-s-*-strong` —
       propriété logique, donc posée à droite en arabe —
       `--danger-strong` en retard, `--warning-strong`
       quand l'échéance est à moins de 7 jours, absent sinon ;
     • pastille de statut : « En retard de N j » (rouge) en retard,
       sinon le statut existant ;
     • le badge de type (violet « Vignette » / « Assurance ») quitte
       la carte mobile ;
     • trois lignes — titre + statut · véhicule + plaque · date +
       prestataire à gauche et montant à droite. Police principale
       partout : plus aucun mono (plaque, montant, date).
   ============================================================ */

function MobileCard({
  record,
  onClick,
}: {
  record: MaintenanceRecord;
  onClick: () => void;
}) {
  const status = MAINTENANCE_STATUS[record.status as keyof typeof MAINTENANCE_STATUS];
  const typeIcon = TYPE_ICONS[record.type] ?? "maintenance";
  const days = daysUntil(record.scheduledDate);
  const isOpen = record.status !== "completed" && record.status !== "cancelled";
  const isOverdue = days !== null && days < 0 && isOpen;
  // Jours de retard affichés dans la pastille (« En retard de 3 j »).
  const overdueDays = days !== null ? Math.abs(days) : 0;

  return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: motionDuration("fast"), ease: MOTION_EASE }}
        className={cn(
          "relative rounded-card border border-s-[3px] border-border border-s-transparent bg-surface-card dark:bg-surface-card shadow-none transition-colors active:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/45",
          isOverdue
            ? "border-s-danger-strong"
            : days !== null && days >= 0 && days <= 7
              ? "border-s-warning-strong"
              : ""
        )}
        onClick={onClick}
        role="button"
        tabIndex={0}
        aria-label={`Ouvrir la maintenance ${record.title} — ${record.vehicle.brand} ${record.vehicle.model}`}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onClick();
          }
        }}
      >
        <div className="min-w-0 flex-1 p-4">
            {/* Row 1 : titre + pastille de statut (rouge si en retard) */}
            <div className="flex items-start justify-between gap-2">
              <h3 className="h-data-2 truncate font-semibold text-text-title">{record.title}</h3>
              {isOverdue ? (
                <span className="inline-flex shrink-0 items-center rounded-full bg-danger-soft px-2 py-0.5 text-xs font-medium text-danger">
                  En retard de {Math.abs(days ?? 0)} j
                </span>
              ) : (
                <StatusBadge
                  tone={(status?.color ?? "tone-neutral").replace("tone-", "") as StatusTone}
                  label={status?.label}
                  className="shrink-0"
                />
              )}
            </div>

            {/* Row 2 : véhicule + plaque (pastille, pas de mono) — badge type
                violet supprimé (spec 5) */}
            <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="text-sm font-medium text-text-title">
                {record.vehicle.brand} {record.vehicle.model}
              </span>
              <PlateBadge plate={record.vehicle.plate} compact />
            </p>

            {/* Row 3 : date · prestataire à gauche ; montant à droite */}
            <div className="mt-2 flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
              <p className="h-meta flex min-w-0 flex-wrap items-center gap-x-1.5 text-text-subtitle">
                <span className="tabular-nums">{formatDate(record.scheduledDate)}</span>
                {record.providerName && (
                  <>
                    <span className="text-text-disabled">·</span>
                    <span className="truncate max-w-[120px]" title={record.providerName}>{record.providerName}</span>
                  </>
                )}
              </p>
              {record.costHT ? (
                <span className="shrink-0 text-sm font-semibold tabular-nums text-text-title">
                  {formatMAD(record.costHT)}
                </span>
              ) : null}
            </div>
          </div>
      </motion.div>
  );
}

/* ============================================================
   Detail Sheet/Drawer (shared desktop/mobile)
   ============================================================ */

function DetailSheet({
  record,
  open,
  onClose,
  onStatusChange,
  onDelete,
  onEdit,
}: {
  record: MaintenanceRecord | null;
  open: boolean;
  onClose: () => void;
  onStatusChange: (status: string) => void;
  onDelete: () => void;
  onEdit: () => void;
}) {
  if (!record) return null;

  const type = MAINTENANCE_TYPES[record.type as keyof typeof MAINTENANCE_TYPES];
  const status = MAINTENANCE_STATUS[record.status as keyof typeof MAINTENANCE_STATUS];
  const typeIcon = TYPE_ICONS[record.type] ?? "maintenance";
  const days = daysUntil(record.scheduledDate);
  const isOverdue =
    days !== null && days < 0 && record.status !== "completed" && record.status !== "cancelled";

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent layout="sections" className="max-w-2xl">
        {/* Header */}
        <DialogHeader className="border-b border-separator p-5 pb-4">
          <div className="flex items-start gap-3">
            <IconTile name={typeIcon} tone={isOverdue ? "danger" : "neutral"} />
            <div className="min-w-0 flex-1">
              <DialogTitle className="text-lg font-bold text-text-title">
                {record.title}
              </DialogTitle>
              <DialogDescription className="mt-1.5 flex flex-wrap items-center gap-2">
                <MaintenanceTypeChip type={record.type} />
                <StatusBadge
                  tone={(status?.color ?? "tone-neutral").replace("tone-", "") as StatusTone}
                  label={status?.label}
                />
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <DialogBody className="space-y-4 p-4">
          {/* Vehicle */}
          <div className="rounded-xl border border-border p-4 dark:border-surface-card-hover">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-lg bg-surface-field">
                <VehicleImage
                  vehicle={record.vehicle}
                  alt={`${record.vehicle.brand} ${record.vehicle.model}`}
                  className="h-full w-full object-cover"
                />
              </div>
              <div>
                <p className="h-data-1">
                  {record.vehicle.brand} {record.vehicle.model}
                </p>
                <p className="h-meta mt-0.5">
                  <PlateBadge plate={record.vehicle.plate} compact className="me-1.5" />
                  {record.vehicle.year} · {record.vehicle.category.name}
                </p>
              </div>
            </div>
          </div>

          {/* Dates */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-surface-card p-3">
              <p className="h-eyebrow flex items-center gap-1.5">
                <AppIcon name="calendar" size="sm" /> Date prévue
              </p>
              <p className="h-data-2 mt-1.5 tabular-nums">
                {formatDate(record.scheduledDate)}
              </p>
              {days !== null &&
                record.status !== "completed" &&
                record.status !== "cancelled" && (
                  <StatusBadge
                    tone={urgencyClass(days).replace("tone-", "") as StatusTone}
                    label={urgencyLabel(days)}
                    className="mt-1.5"
                  />
                )}
            </div>
            <div className="rounded-xl bg-surface-card p-3">
              <p className="h-eyebrow flex items-center gap-1.5">
                <AppIcon name="success" size="sm" /> Date de réalisation
              </p>
              <p className="h-data-2 mt-1.5 tabular-nums">
                {record.completedDate ? formatDate(record.completedDate) : "—"}
              </p>
            </div>
          </div>

          {/* Description */}
          {record.description && (
            <div className="rounded-xl bg-surface-card p-3">
              <p className="h-eyebrow">Description</p>
              <p className="h-data-2 mt-1.5 font-normal leading-relaxed text-ink-mute">
                {record.description}
              </p>
            </div>
          )}

          {/* Details grid */}
          <div className="grid grid-cols-2 gap-3">
            {record.providerName && (
              <div className="rounded-xl bg-surface-card p-3">
                <p className="h-eyebrow">Prestataire</p>
                <p className="h-data-2 mt-1.5">{record.providerName}</p>
              </div>
            )}
            {record.costHT && (
              <div className="rounded-xl bg-surface-card p-3">
                <p className="h-eyebrow">Coût HT</p>
                <p className="h-amount-md mt-1.5">{formatMAD(record.costHT)}</p>
              </div>
            )}
            {record.mileageAtService && (
              <div className="rounded-xl bg-surface-card p-3">
                <p className="h-eyebrow">Kilométrage</p>
                <p className="h-data-2 mt-1.5 tabular-nums">
                  {formatNumber(record.mileageAtService)} km
                </p>
              </div>
            )}
          </div>

          <Separator />

          {/* Timeline */}
          <div>
            <p className="h-eyebrow mb-3">Historique</p>
            <div className="space-y-3">
              <div className="flex items-start gap-3">
                <div className="mt-1 h-2 w-2 rounded-full bg-warning" />
                <div>
                  <p className="h-data-2">Tâche planifiée</p>
                  <p className="h-meta">{formatDate(record.scheduledDate)}</p>
                </div>
              </div>
              {isOverdue && (
                <div className="flex items-start gap-3">
                  <div className="mt-1 h-2 w-2 rounded-full bg-danger-strong" />
                  <div>
                    <p className="h-data-2 text-danger">Échéance dépassée</p>
                    <p className="h-meta">Maintenance en retard</p>
                  </div>
                </div>
              )}
              {record.completedDate && (
                <div className="flex items-start gap-3">
                  <div className="mt-1 h-2 w-2 rounded-full bg-success-strong" />
                  <div>
                    <p className="h-data-2">Tâche terminée</p>
                    <p className="h-meta">{formatDate(record.completedDate)}</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          <Separator />

          {/* Primary Actions */}
          <div className="space-y-2">
            {record.status === "scheduled" && (
              <Button
                size="sm"
                className="w-full gap-1.5 bg-warning-solid text-on-warning hover:bg-warning-solid/85"
                onClick={() => onStatusChange("in_progress")}
              >
                <AppIcon name="maintenance" size="sm" /> Démarrer
              </Button>
            )}
            {(record.status === "scheduled" || record.status === "in_progress") && (
              <Button
                size="sm"
                variant="outline"
                className="w-full gap-1.5 text-success hover:bg-success/10 dark:text-success"
                onClick={() => onStatusChange("completed")}
              >
                <AppIcon name="success" size="sm" /> Marquer comme terminée
              </Button>
            )}
            {(record.status === "scheduled" || record.status === "in_progress") && (
              <Button
                variant="outline"
                size="sm"
                className="w-full gap-1.5"
                onClick={() => onStatusChange("scheduled")}
              >
                <AppIcon name="calendar" size="sm" /> Reprogrammer
              </Button>
            )}
          </div>

        </DialogBody>
          {/* Footer actions */}
          <DialogFooter className="flex-row flex-wrap items-center">
            <Button
              variant="destructive-outline"
              size="sm"
              className="gap-1.5"
              onClick={onDelete}
            >
              <AppIcon name="delete" size="sm" /> Supprimer
            </Button>
            <div className="flex-1" />
            <Button variant="ghost" size="sm" onClick={onClose}>
              Fermer
            </Button>
            <Button variant="ink" size="sm" className="gap-1.5" onClick={onEdit}>
              <AppIcon name="edit" size="sm" /> Modifier
            </Button>
          </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ============================================================
   Filter Sidebar Content (shared desktop/mobile)
   ============================================================ */

function FilterContent({
  search,
  setSearch,
  statusFilter,
  setStatusFilter,
  typeFilter,
  setTypeFilter,
  vehicleFilter,
  setVehicleFilter,
  vehicles,
  filteredCount,
  filteredCost,
  onReset,
}: {
  search: string;
  setSearch: (v: string) => void;
  statusFilter: string;
  setStatusFilter: (v: string) => void;
  typeFilter: string;
  setTypeFilter: (v: string) => void;
  vehicleFilter: string;
  setVehicleFilter: (v: string) => void;
  vehicles: { id: string; label: string }[];
  filteredCount: number;
  filteredCost: number;
  onReset: () => void;
}) {
  const hasFilters =
    statusFilter !== "all" || typeFilter !== "all" || vehicleFilter !== "all" || search !== "";

  return (
    <div className="space-y-4">
      {/* Search */}
      <div>
        <label htmlFor="maintenance-search" className="h-eyebrow mb-2 block">Rechercher</label>
        <div className="relative">
          <AppIcon
            name="search"
            size="sm"
            tone="neutral"
            className="absolute start-3 top-1/2 -translate-y-1/2"
          />
          <Input
            id="maintenance-search"
            aria-label="Rechercher une maintenance (titre, véhicule, prestataire)"
            placeholder="Titre, véhicule, prestataire..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="ps-9"
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              aria-label="Effacer la recherche"
              className="absolute end-3 top-1/2 -translate-y-1/2 text-text-faint hover:text-text-subtitle"
            >
              <AppIcon name="close" size="sm" />
            </button>
          )}
        </div>
      </div>

      {/* Statut */}
      <div>
        <label htmlFor="maintenance-status-filter" className="h-eyebrow mb-2.5 block">Statut</label>
        <div className="space-y-1">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger id="maintenance-status-filter" aria-label="Filtrer par statut" className="w-full">
              <SelectValue placeholder="Tous les statuts" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous les statuts</SelectItem>
              {Object.entries(MAINTENANCE_STATUS).map(([k, v]) => (
                <SelectItem key={k} value={k}>
                  {v.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Type */}
      <div>
        <label htmlFor="maintenance-type-filter" className="h-eyebrow mb-2 block">Type de maintenance</label>
        <Select value={typeFilter} onValueChange={setTypeFilter}>
          <SelectTrigger id="maintenance-type-filter" aria-label="Filtrer par type de maintenance" className="w-full">
            <SelectValue placeholder="Tous les types" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous les types</SelectItem>
            {Object.entries(MAINTENANCE_TYPES).map(([k, v]) => (
              <SelectItem key={k} value={k}>
                {v.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Véhicule */}
      <div>
        <label htmlFor="maintenance-vehicle-filter" className="h-eyebrow mb-2 block">Véhicule</label>
        <Select value={vehicleFilter} onValueChange={setVehicleFilter}>
          <SelectTrigger id="maintenance-vehicle-filter" aria-label="Filtrer par véhicule" className="w-full">
            <SelectValue placeholder="Tous les véhicules" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous les véhicules</SelectItem>
            {vehicles.map((v) => (
              <SelectItem key={v.id} value={v.id}>
                {v.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Separator />

      {/* Coût total filtré */}
      <div className="rounded-xl bg-surface-card p-4">
        <p className="h-meta">Coût total filtré</p>
        <p className="h-amount-lg mt-1 tabular-nums">{formatMAD(filteredCost)}</p>
        <p className="h-meta mt-0.5">
          {filteredCount} tâche{filteredCount > 1 ? "s" : ""}
        </p>
      </div>

      {/* Reset */}
      {hasFilters && (
        <Button
          variant="ghost"
          size="sm"
          className="w-full gap-1.5 text-text-faint"
          onClick={onReset}
        >
          <AppIcon name="close" size="sm" /> Réinitialiser les filtres
        </Button>
      )}
    </div>
  );
}

/* ============================================================
   Mobile Grouped Cards
   ============================================================ */

type MobileTab = "a_faire" | "en_cours" | "historique";

/** Groupes de la liste mobile. `alert: true` marque le groupe
    « EN RETARD » — son en-tête porte alors le point rouge qui a
    remplacé la bannière d'alerte. */
function groupRecords(
  records: MaintenanceRecord[],
  tab: MobileTab
): { label: string; records: MaintenanceRecord[]; alert?: boolean }[] {
  if (tab === "historique") {
    return [{ label: "TERMINÉES", records }];
  }

  const overdue = records.filter((r) => {
    const d = daysUntil(r.scheduledDate);
    return d !== null && d < 0 && r.status !== "completed" && r.status !== "cancelled";
  });
  const thisWeek = records.filter((r) => {
    if (r.status !== "scheduled") return false;
    const d = daysUntil(r.scheduledDate);
    return d !== null && d >= 0 && d <= 7;
  });
  const later = records.filter((r) => {
    if (r.status !== "scheduled") return false;
    const d = daysUntil(r.scheduledDate);
    return d !== null && d > 7;
  });

  const groups: { label: string; records: MaintenanceRecord[]; alert?: boolean }[] = [];
  if (overdue.length > 0) groups.push({ label: "EN RETARD", records: overdue, alert: true });
  const inProgress = records.filter(r => r.status === "in_progress" && !overdue.includes(r));
  if (inProgress.length > 0) groups.push({ label: "EN COURS", records: inProgress });
  if (thisWeek.length > 0) groups.push({ label: "PLANIFIÉE CETTE SEMAINE", records: thisWeek });
  if (later.length > 0) groups.push({ label: "ULTÉRIEUREMENT", records: later });
  const unscheduled = records.filter(r => r.status === "scheduled" && daysUntil(r.scheduledDate) === null);
  if (unscheduled.length > 0) groups.push({ label: "SANS ÉCHÉANCE", records: unscheduled });
  return groups;
}

/* ============================================================
   MAIN COMPONENT — MaintenanceView
   ============================================================ */

export function MaintenanceView({ createForVehicle }: { createForVehicle?: string } = {}) {
  const [records, setRecords] = useState<MaintenanceRecord[]>([]);
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  // Desktop filters (desktop unchanged)
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [vehicleFilter, setVehicleFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("tous");

  // Mobile filter & tab
  const [mobileTab, setMobileTab] = useState<MobileTab>("a_faire");
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  // Detail & form state
  const [selected, setSelected] = useState<MaintenanceRecord | null>(null);
  const [showForm, setShowForm] = useState(Boolean(createForVehicle));
  const [formVehicleId, setFormVehicleId] = useState(createForVehicle);
  // Restitution du focus (a11y) : le formulaire est démonté à la fermeture,
  // Radix ne peut donc pas restituer le focus tout seul — on mémorise le
  // déclencheur à l'ouverture et on y revient.
  const formTriggerRef = useRef<HTMLElement | null>(null);
  const captureFormTrigger = () => { formTriggerRef.current = document.activeElement as HTMLElement | null; };
  const closeForm = () => { setShowForm(false); requestAnimationFrame(() => formTriggerRef.current?.focus()); };
  const [editing, setEditing] = useState<MaintenanceRecord | null>(null);

  /* ---- Data loading ---- */


  const fetchMaintenanceAndVehicles = useCallback(async (signal?: { cancelled: boolean }) => {
    try {
      const [resRes, vehRes] = await Promise.all([
        fetch("/api/maintenance"),
        fetch("/api/vehicles"),
      ]);
      if (signal?.cancelled) return;
      if (!resRes.ok) throw new Error("Maintenance indisponible");
      const data = await resRes.json();
      if (signal?.cancelled) return;
      setRecords(data);
      setLoadError(false);
      if (vehRes.ok) setVehicles(await vehRes.json());
    } catch {
      if (!signal?.cancelled) setLoadError(true);
    } finally {
      if (!signal?.cancelled) setLoading(false);
    }
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    await fetchMaintenanceAndVehicles();
  }, [fetchMaintenanceAndVehicles]);

  useEffect(() => {
    const signal = { cancelled: false };
    /* Les setState de fetchMaintenanceAndVehicles arrivent tous après un
       `await` : aucun rendu en cascade au montage. Le drapeau `signal`
       protège les mises à jour différées, il ne s'agit pas d'un setState
       synchrone dans l'effet (faux positif de react-hooks/set-state-in-effect). */
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchMaintenanceAndVehicles(signal);
    return () => {
      signal.cancelled = true;
    };
  }, [fetchMaintenanceAndVehicles]);

  /* ---- Derived data ---- */

  // Stats (before search/type/vehicle filters — only status-based)
  const stats = useMemo(() => {
    const scheduled = records.filter((r) => r.status === "scheduled").length;
    const inProgress = records.filter((r) => r.status === "in_progress").length;
    const completed = records.filter((r) => r.status === "completed").length;
    const overdue = records.filter((r) => {
      const d = daysUntil(r.scheduledDate);
      return d !== null && d < 0 && r.status !== "completed" && r.status !== "cancelled";
    }).length;
    return { scheduled, inProgress, completed, overdue };
  }, [records]);

  // Vehicle list for filter dropdown
  const vehicleOptions = useMemo(() => {
    const seen = new Map<string, string>();
    records.forEach((r) => {
      if (!seen.has(r.vehicleId)) {
        seen.set(r.vehicleId, `${r.vehicle.brand} ${r.vehicle.model} · ${r.vehicle.plate}`);
      }
    });
    return Array.from(seen.entries()).map(([id, label]) => ({ id, label }));
  }, [records]);

  // Desktop filtered records
  const desktopFiltered = useMemo(() => {
    let data = [...records];

    // Search
    if (search) {
      const s = search.toLowerCase();
      data = data.filter(
        (r) =>
          r.title.toLowerCase().includes(s) ||
          r.vehicle.brand.toLowerCase().includes(s) ||
          r.vehicle.model.toLowerCase().includes(s) ||
          r.vehicle.plate.toLowerCase().includes(s) ||
          r.providerName?.toLowerCase().includes(s)
      );
    }

    // Status
    if (statusFilter !== "all") data = data.filter((r) => r.status === statusFilter);

    // Type
    if (typeFilter !== "all") data = data.filter((r) => r.type === typeFilter);

    // Vehicle
    if (vehicleFilter !== "all") data = data.filter((r) => r.vehicleId === vehicleFilter);

    // Tab
    if (activeTab === "en_retard") {
      data = data.filter((r) => {
        const d = daysUntil(r.scheduledDate);
        return d !== null && d < 0 && r.status !== "completed" && r.status !== "cancelled";
      });
    } else if (activeTab === "en_cours") {
      data = data.filter((r) => r.status === "in_progress");
    } else if (activeTab === "planifiees") {
      data = data.filter((r) => r.status === "scheduled");
    } else if (activeTab === "terminees") {
      data = data.filter((r) => r.status === "completed");
    }

    return data;
  }, [records, search, statusFilter, typeFilter, vehicleFilter, activeTab]);

  // Mobile filtered records (simple: search + mobile tab)
  const mobileFiltered = useMemo(() => {
    let data = [...records];

    if (search) {
      const s = search.toLowerCase();
      data = data.filter(
        (r) =>
          r.title.toLowerCase().includes(s) ||
          r.vehicle.brand.toLowerCase().includes(s) ||
          r.vehicle.model.toLowerCase().includes(s) ||
          r.vehicle.plate.toLowerCase().includes(s)
      );
    }

    if (typeFilter !== "all") data = data.filter((r) => r.type === typeFilter);
    if (vehicleFilter !== "all") data = data.filter((r) => r.vehicleId === vehicleFilter);

    switch (mobileTab) {
      case "a_faire":
        data = data.filter(
          (r) => r.status === "scheduled" || r.status === "in_progress"
        );
        break;
      case "en_cours":
        data = data.filter((r) => r.status === "in_progress");
        break;
      case "historique":
        data = data.filter((r) => r.status === "completed");
        break;
    }

    return data;
  }, [records, search, typeFilter, vehicleFilter, mobileTab]);

  const mobileGroups = useMemo(
    () => groupRecords(mobileFiltered, mobileTab),
    [mobileFiltered, mobileTab]
  );

  // Totaux de navigation avant le filtrage de la liste.
  const aFaireCount = useMemo(
    () => records.filter((r) => r.status === "scheduled" || r.status === "in_progress").length,
    [records]
  );
  const overdueMobileRecords = useMemo(
    () =>
      records.filter((r) => {
        const d = daysUntil(r.scheduledDate);
        return d !== null && d < 0 && r.status !== "completed" && r.status !== "cancelled";
      }),
    [records]
  );
  const overdueCount = overdueMobileRecords.length;

  // Filtered cost total
  const filteredCost = useMemo(
    () => desktopFiltered.reduce((sum, r) => sum + (r.costHT || 0), 0),
    [desktopFiltered]
  );

  /* ---- Actions ---- */

  const handleDelete = async (id: string) => {
    if (!confirm("Supprimer cet enregistrement de maintenance ?")) return;
    const res = await fetch(`/api/maintenance/${id}`, { method: "DELETE" });
    if (res.ok) {
      toast.success("Enregistrement supprimé");
      setSelected(null);
      loadData();
      emitCountersRefresh();
    } else {
      const err = await res.json().catch(() => ({}));
      toast.error(err.error || `Suppression refusée (HTTP ${res.status})`);
    }
  };

  const handleStatusChange = async (r: MaintenanceRecord, newStatus: string) => {
    const body: any = { status: newStatus };
    if (newStatus === "completed") body.completedDate = new Date().toISOString();
    const res = await fetch(`/api/maintenance/${r.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (res.ok) {
      toast.success("Statut mis à jour");
      const updated = await res.json();
      setSelected(updated);
      loadData();
      emitCountersRefresh();
    } else {
      const err = await res.json().catch(() => ({}));
      toast.error(err.error || `Mise à jour refusée (HTTP ${res.status})`);
    }
  };

  const resetFilters = () => {
    setSearch("");
    setStatusFilter("all");
    setTypeFilter("all");
    setVehicleFilter("all");
  };

  /* ---- RENDER ---- */

  const headerSubtitle = "Planning et historique des interventions sur la flotte";

  /* Handlers d'en-tête — partagés par les versions desktop et mobile des
     deux boutons : AUCUNE logique n'est dupliquée ni modifiée. */
  const handleCheckAdBlue = async () => {
    const res = await fetch("/api/maintenance/check-adblue", { method: "POST" });
    if (res.ok) {
      const data = await res.json();
      if (data.created > 0) {
        toast.success(
          `${data.created} maintenance(s) AdBlue générée(s) automatiquement`
        );
        loadData();
      } else {
        toast.info(
          `Aucune maintenance AdBlue à planifier (${data.checked} véhicules vérifiés)`
        );
      }
    }
  };
  const openNewRecord = () => {
    captureFormTrigger();
    setFormVehicleId(undefined);
    setEditing(null);
    setShowForm(true);
  };

  /* Actions d'en-tête — DESKTOP : présentation inchangée. */
  const headerActions = <>
    <Button
      variant="outline"
      onClick={handleCheckAdBlue}
      className="flex-1 gap-2 text-info hover:bg-info/10 dark:text-info sm:flex-none"
    >
      <AppIcon name="adblue" size="sm" /> Vérifier AdBlue
    </Button>
    <Button
      onClick={openNewRecord}
      className="h-11 flex-1 gap-2 px-5 font-semibold sm:flex-none"
      variant="brand"
    >
      <AppIcon name="add" size="sm" /> Planifier une maintenance
    </Button>
  </>;

  const mobileHeaderActions = <>
    <Button variant="brand" onClick={openNewRecord}>
      <AppIcon name="add" size="sm" tone="current" /> Planifier une maintenance
    </Button>
    <Button variant="outline" onClick={handleCheckAdBlue}>
      <AppIcon name="adblue" size="sm" tone="current" /> Vérifier AdBlue
    </Button>
  </>;

  return (
    <PageShell
      header={<>
        <div className="contents lg:hidden">
          <AppHeader variant="page" title="Maintenance" subtitle={headerSubtitle} mobileActions={mobileHeaderActions} className="max-lg:mt-1" />
        </div>
        <div className="hidden lg:contents">
          <PageHeaderBanner title="Maintenance" subtitle={headerSubtitle} actions={headerActions} />
        </div>
      </>}
    >

      {/* ───────────────── KPI ROW ───────────────── */}

      {/* Desktop: 4 KPI cards */}
      <div className="dispatch-metrics hidden grid-cols-4 gap-3 md:grid">
        <StatCard
          label="Planifiées"
          value={stats.scheduled}
          icon="clock"
          tone="warning"
        />
        <StatCard
          label="En cours"
          value={stats.inProgress}
          icon="maintenance"
          tone="info"
        />
        <StatCard
          label="Terminées"
          value={stats.completed}
          icon="success"
          tone="success"
        />
        <StatCard
          label="En retard"
          value={stats.overdue}
          icon="warning"
          tone="danger"
          pulse
        />
      </div>

      {/* Mobile : plus de rangée de puces de statut (défilement
          horizontal) — les onglets ci-dessous portent les compteurs. */}

      {/* ───────────────── 3-COLUMN LAYOUT (DESKTOP) ───────────────── */}
      <div className="dispatch-workshop hidden gap-3 lg:flex">
        {/* ─── Left Filter Sidebar [240px] ─── */}
        <div className="w-[240px] shrink-0">
          <Card className="sticky top-3 p-4">
            <div className="mb-3 flex items-center gap-2">
              <AppIcon name="filter" size="sm" tone="neutral" />
              <h3 className="h-data-2 font-semibold">Filtres</h3>
            </div>
            <FilterContent
              search={search}
              setSearch={setSearch}
              statusFilter={statusFilter}
              setStatusFilter={setStatusFilter}
              typeFilter={typeFilter}
              setTypeFilter={setTypeFilter}
              vehicleFilter={vehicleFilter}
              setVehicleFilter={setVehicleFilter}
              vehicles={vehicleOptions}
              filteredCount={desktopFiltered.length}
              filteredCost={filteredCost}
              onReset={resetFilters}
            />
          </Card>
        </div>

        {/* ─── Center Table View ─── */}
        <div className="min-w-0 flex-1">
          <Card className="maintenance-table min-w-0 p-0">
            {/* Tabs header */}
            <div className="flex flex-wrap items-center gap-1 border-b border-line px-4 pb-0 pt-4">
              {[
                { key: "tous", label: "Tous", count: records.length, tone: "neutral" as StatusTone },
                { key: "en_retard", label: "En retard", count: stats.overdue, tone: "danger" as StatusTone },
                { key: "planifiees", label: "Planifiées", count: stats.scheduled, tone: "warning" as StatusTone },
                { key: "en_cours", label: "En cours", count: stats.inProgress, tone: "info" as StatusTone },
                { key: "terminees", label: "Terminées", count: stats.completed, tone: "success" as StatusTone },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  aria-pressed={activeTab === tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={cn(
                    "relative flex items-center gap-1.5 px-3 pb-3 pt-2 text-sm font-medium transition-colors",
                    activeTab === tab.key
                      ? "text-text-title"
                      : "text-text-faint hover:text-text-subtitle"
                  )}
                >
                  {tab.label}
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-xs font-semibold tabular-nums",
                      `tone-${tab.tone}`
                    )}
                  >
                    {tab.count}
                  </span>
                  {activeTab === tab.key && (
                    <motion.span
                      layoutId="maintenance-tab-indicator"
                      transition={{ duration: motionDuration("fast"), ease: MOTION_EASE }}
                      className="absolute -bottom-px inset-x-0 h-0.5 rounded-full bg-ink"
                    />
                  )}
                </button>
              ))}
            </div>

            <div className="px-5 pt-2">
              {!loading && !loadError && <SectionResults label={`${desktopFiltered.length} intervention${desktopFiltered.length === 1 ? "" : "s"}`} />}
            </div>
            {/* Table content */}
            {loading ? (
              <div className="space-y-3 p-5">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-16 rounded-xl" />
                ))}
              </div>
            ) : loadError ? (
              <div className="p-5"><SectionLoadError title="Maintenance indisponible" onRetry={loadData} /></div>
            ) : desktopFiltered.length === 0 ? (
              <div className="p-5">
                <EmptyState
                  icon="maintenance"
                  title={activeTab === "en_retard" ? "Aucune maintenance en retard" : "Aucune maintenance trouvée"}
                  description="Essayez de modifier vos filtres ou votre recherche"
                  action={
                    (search || statusFilter !== "all" || typeFilter !== "all" || vehicleFilter !== "all") ? (
                      <Button variant="outline" size="sm" onClick={resetFilters}>
                        Réinitialiser les filtres
                      </Button>
                    ) : undefined
                  }
                />
              </div>
            ) : (
              <Table stickyHeader className="min-w-[885px] table-fixed"
                containerClassName="max-h-[65dvh] overflow-auto overscroll-contain"
                scrollRegionLabel="Tableau des maintenances">
                  <colgroup>
                    <col className="w-[150px]" />
                    <col className="w-[130px]" />
                    <col className="w-[135px]" />
                    <col className="w-[105px]" />
                    <col className="w-[120px]" />
                    <col className="w-[95px]" />
                    <col className="w-[110px]" />
                    <col className="w-10" />
                  </colgroup>
                  <thead>
                    <tr className="border-b border-line text-start">
                      <th className="px-5 py-3 h-eyebrow">Tâche</th>
                      <th className="px-4 py-3 h-eyebrow">Véhicule</th>
                      <th className="px-4 py-3 h-eyebrow">Catégorie</th>
                      <th className="px-4 py-3 h-eyebrow">Date prévue</th>
                      <th className="px-4 py-3 h-eyebrow">Prestataire</th>
                      <th className="px-4 py-3 h-eyebrow text-end">Coût HT</th>
                      <th className="px-4 py-3 h-eyebrow">Statut</th>
                      <th className="w-10 px-4 py-3" />
                    </tr>
                  </thead>
                  <tbody>
                    {desktopFiltered.map((r) => (
                      <DesktopRow
                        key={r.id}
                        record={r}
                        onClick={() => setSelected(r)}
                      />
                    ))}
                  </tbody>
              </Table>
            )}
          </Card>
        </div>
      </div>

      {/* ───────────────── MOBILE LAYOUT ───────────────── */}
      <div className="space-y-3 lg:hidden">
        {/* Mobile Segmented Control Tabs — le seul filtre mobile.
            Compteur réel dans chaque onglet + point rouge sur « À faire »
            s'il y a des retards. Aucune barre de défilement possible. */}
        <div className="grid grid-cols-3 gap-2">
          {(
            [
              { key: "a_faire", label: "À faire", count: aFaireCount, dot: overdueCount > 0 },
              { key: "en_cours", label: "En cours", count: stats.inProgress, dot: false },
              { key: "historique", label: "Historique", count: stats.completed, dot: false },
            ] as const
          ).map((t) => (
            <button
              key={t.key}
              type="button"
              aria-pressed={mobileTab === t.key}
              onClick={() => setMobileTab(t.key)}
              className={cn(
                "relative flex h-11 flex-col items-center justify-center rounded-xl border text-xs transition-colors",
                mobileTab === t.key
                  ? "border-line-strong bg-surface-card font-semibold text-ink"
                  : "border-border bg-surface-card text-text-subtitle hover:bg-surface-hover dark:bg-surface-card"
              )}
            >
              <span className="flex items-center gap-1.5">
                <span className="truncate">{t.label}</span>
                <span className={cn("font-semibold tabular-nums", mobileTab === t.key ? "text-ink" : "text-text-subtitle")}>{t.count}</span>
                {t.dot && <>
                  <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-danger" />
                  <span className="sr-only">{overdueCount} en retard</span>
                </>}
              </span>
            </button>
          ))}
        </div>

        {/* Recherche + bouton filtre — même finition que la Flotte :
            surface blanche, filet #E5E5E5, 44 px, rayon 12 px. */}
        <div className="flex items-center gap-2">
          <div className="relative min-w-0 flex-1">
            <AppIcon
              name="search"
              size="sm"
              tone="neutral"
              className="absolute start-3 top-1/2 -translate-y-1/2"
            />
            <Input
              placeholder="Rechercher..."
              aria-label="Rechercher une maintenance"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-11 rounded-xl border border-line bg-surface-card ps-9 shadow-none hover:bg-surface-hover dark:border-surface-card-hover dark:bg-surface-card dark:hover:bg-surface-card"
            />
            {search && (
              <button
                onClick={() => setSearch("")}
                aria-label="Effacer la recherche"
                className="absolute end-3 top-1/2 -translate-y-1/2 text-text-faint"
              >
                <AppIcon name="close" size="sm" />
              </button>
            )}
          </div>
          <Button
            variant="outline"
            size="icon"
            aria-label="Filtres"
            className="h-11 w-11 shrink-0 rounded-xl border border-line bg-surface-card text-ink shadow-none hover:bg-surface-hover dark:border-surface-card-hover dark:bg-surface-card dark:text-foreground dark:hover:bg-surface-card-hover"
            onClick={() => setMobileFilterOpen(true)}
          >
            <AppIcon name="filter" size="sm" tone="current" />
          </Button>
        </div>

        {!loading && !loadError && <SectionResults label={`${mobileFiltered.length} intervention${mobileFiltered.length === 1 ? "" : "s"}`}
          onReset={search || typeFilter !== "all" || vehicleFilter !== "all" ? resetFilters : undefined} />}
        {/* Mobile Content */}
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-24 rounded-card" />
            ))}
          </div>
        ) : loadError ? (
          <SectionLoadError title="Maintenance indisponible" onRetry={loadData} />
        ) : mobileFiltered.length === 0 ? (
          <EmptyState
            icon={mobileTab === "en_cours" ? "maintenance" : "search"}
            title={
              mobileTab === "en_cours"
                ? "Aucune maintenance en cours"
                : "Aucune tâche trouvée"
            }
            description={
              mobileTab === "en_cours"
                ? "Toutes les interventions sont soit planifiées, soit terminées."
                : "Essayez de modifier vos critères de recherche."
            }
            action={
              search ? (
                <Button variant="outline" size="sm" onClick={() => setSearch("")}>
                  Effacer la recherche
                </Button>
              ) : undefined
            }
          />
        ) : (
          mobileGroups.map((group) => (
            <div key={group.label} className="space-y-3">
              <h3 className="h-eyebrow flex items-center gap-1.5 px-1 pt-1">
                {group.alert && (
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 shrink-0 rounded-full bg-danger"
                  />
                )}
                {group.label}
                <span className="tabular-nums text-ck-muted">
                  ({group.records.length})
                </span>
              </h3>
              {group.records.map((r) => (
                <MobileCard
                  key={r.id}
                  record={r}
                  onClick={() => setSelected(r)}
                />
              ))}
            </div>
          ))
        )}

        {/* Bouton flottant « Planifier » masqué sur mobile (spec 7) :
            l'AppHeader porte déjà l'action principale. */}
      </div>

      {/* ───────────────── DETAIL SHEET/DRWAER (shared) ───────────────── */}
      <DetailSheet
        record={selected}
        open={!!selected}
        onClose={() => setSelected(null)}
        onStatusChange={(s) => selected && handleStatusChange(selected, s)}
        onDelete={() => selected && handleDelete(selected.id)}
        onEdit={() => {
          if (selected) {
            captureFormTrigger();
            setEditing(selected);
            setSelected(null);
            setShowForm(true);
          }
        }}
      />

      {/* ───────────────── MOBILE FILTER BOTTOM SHEET ───────────────── */}
      <Sheet open={mobileFilterOpen} onOpenChange={setMobileFilterOpen}>
        <SheetContent
          side="bottom"
          className="max-h-[85vh] overflow-y-auto rounded-t-2xl p-0"
        >
          <SheetHeader className="border-b border-separator px-5 py-4">
            <div className="flex items-center justify-between">
              <SheetTitle className="h-data-1 font-semibold">Filtres</SheetTitle>
            </div>
          </SheetHeader>
          <div className="p-5">
            <FilterContent
              search={search}
              setSearch={setSearch}
              statusFilter={statusFilter}
              setStatusFilter={setStatusFilter}
              typeFilter={typeFilter}
              setTypeFilter={setTypeFilter}
              vehicleFilter={vehicleFilter}
              setVehicleFilter={setVehicleFilter}
              vehicles={vehicleOptions}
              filteredCount={mobileFiltered.length}
              filteredCost={mobileFiltered.reduce((sum, record) => sum + (record.costHT || 0), 0)}
              onReset={resetFilters}
            />
          </div>
          <div className="sticky bottom-0 border-t border-separator bg-surface-card p-4 dark:bg-surface-sheet">
            <Button
              variant="brand"
              className="w-full"
              onClick={() => setMobileFilterOpen(false)}
            >
              Appliquer les filtres
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      {/* ───────────────── FORM DIALOG ───────────────── */}
      {showForm && (
        <MaintenanceFormDialog
          record={editing}
          initialVehicleId={formVehicleId}
          vehicles={vehicles}
          onClose={closeForm}
          onSaved={() => {
            setShowForm(false);
            loadData();
            emitCountersRefresh();
          }}
        />
      )}
    </PageShell>
  );
}

/* ============================================================
   Form Dialog (unchanged from original — preserves all logic)
   ============================================================ */

function MaintenanceFormDialog({
  record,
  initialVehicleId,
  vehicles,
  onClose,
  onSaved,
}: {
  record: MaintenanceRecord | null;
  initialVehicleId?: string;
  vehicles: any[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const isEdit = !!record;

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaving(true);
    const formData = new FormData(e.currentTarget);
    const data = Object.fromEntries(formData.entries());

    try {
      const url = isEdit ? `/api/maintenance/${record!.id}` : "/api/maintenance";
      const method = isEdit ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (res.ok) {
        toast.success(isEdit ? "Maintenance modifiée" : "Maintenance planifiée");
        onSaved();
      } else {
        const err = await res.json();
        toast.error(err.error || "Erreur");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent layout="sections" className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {isEdit ? "Modifier la maintenance" : "Planifier une maintenance"}
          </DialogTitle>
          <DialogDescription>
            Renseignez les détails de l'intervention
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} data-dialog-form="">
          <DialogBody className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="vehicleId">Véhicule *</Label>
            <Select name="vehicleId" defaultValue={record?.vehicleId ?? initialVehicleId ?? ""}>
              <SelectTrigger id="vehicleId" className="w-full">
                <SelectValue placeholder="Sélectionner..." />
              </SelectTrigger>
              <SelectContent>
                {vehicles.map((v) => (
                  <SelectItem key={v.id} value={v.id}>
                    {v.brand} {v.model} · {v.plate}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="type">Type d'intervention *</Label>
              <Select name="type" defaultValue={record?.type || "oil_change"}>
                <SelectTrigger id="type" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(MAINTENANCE_TYPES).map(([k, v]) => (
                    <SelectItem key={k} value={k}>
                      {v.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="status">Statut</Label>
              <Select name="status" defaultValue={record?.status || "scheduled"}>
                <SelectTrigger id="status" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(MAINTENANCE_STATUS).map(([k, v]) => (
                    <SelectItem key={k} value={k}>
                      {v.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="title">Titre *</Label>
            <Input
              id="title"
              name="title"
              required
              defaultValue={record?.title}
              placeholder="Vidange moteur"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              name="description"
              defaultValue={record?.description || ""}
              placeholder="Détails de l'intervention..."
              rows={3}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="scheduledDate">Date prévue *</Label>
              <Input
                id="scheduledDate"
                name="scheduledDate"
                type="date"
                required
                defaultValue={
                  record
                    ? new Date(record.scheduledDate).toISOString().split("T")[0]
                    : new Date().toISOString().split("T")[0]
                }
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="completedDate">Date de réalisation</Label>
              <Input
                id="completedDate"
                name="completedDate"
                type="date"
                defaultValue={
                  record?.completedDate
                    ? new Date(record.completedDate).toISOString().split("T")[0]
                    : ""
                }
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="costHT">Coût HT (MAD)</Label>
              <Input
                id="costHT"
                name="costHT"
                type="number"
                inputMode="decimal"
                defaultValue={record?.costHT || ""}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="mileageAtService">Kilométrage</Label>
              <Input
                id="mileageAtService"
                name="mileageAtService"
                type="number"
                inputMode="numeric"
                defaultValue={record?.mileageAtService || ""}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="providerName">Prestataire</Label>
              <Input
                id="providerName"
                name="providerName"
                defaultValue={record?.providerName || ""}
                placeholder="Garage..."
              />
            </div>
          </div>

          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Annuler
            </Button>
            <Button type="submit" disabled={saving} variant="brand">
              {saving
                ? "Enregistrement..."
                : isEdit
                ? "Enregistrer"
                : "Planifier"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}