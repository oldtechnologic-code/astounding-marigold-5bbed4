"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowDownUp,
  CalendarDays,
  CalendarRange,
  CarFront,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleX,
  Eye,
  FileText,
  List,
  Mail,
  Pencil,
  Phone,
  Plus,
  Search,
  SlidersHorizontal,
  UserRound,
  Wallet,
  X,
} from "lucide-react";
import { useInitialSearch } from "@/hooks/use-initial-search";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageShell } from "@/components/ui/PageShell";
import { AppHeader, PageHeaderBanner } from "@/components/shared/app-header";
import { useNavigationReady } from "@/components/shared/navigation-readiness";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { formatMAD, formatNumber, formatDate, formatDateTime, daysBetween } from "@/lib/format";
import { RESERVATION_STATUS, PAYMENT_STATUS, PAYMENT_METHOD } from "@/lib/constants";
import { IndicatorIcon } from "@/components/shared/icon-tile";
import { VehicleImage } from "@/components/shared/vehicle-image";
import { toast } from "@/lib/sonner-util";
import { emitCountersRefresh } from "@/lib/refresh-bus";
import { createdAtLabel, isFreshReservation, timeAgoLabel } from "@/lib/notifications";
import { InspectionFormDialog } from "@/components/views/inspection-form";
import { ContractSignDialog } from "@/components/views/contract-sign-dialog";
import { TasrihPreDeclarationPanel } from "@/components/views/tasrih-pre-declaration-panel";
import { WhatsAppSignatureActions } from "@/components/views/whatsapp-signature-button";
import { parseBookingOptions } from "@/lib/reservation-options";
import { alerteDepartDejaPasse, champsDatesReservation } from "@/lib/reservation-dates";
import { AppIcon } from "@/components/shared/app-icon";
import { EmptyState } from "@/components/shared/empty-state";
import { Amount, TypeIcon } from "@/components/shared/semantic-colors";

interface Reservation {
  id: string;
  reference: string;
  vehicleId: string;
  clientId: string;
  startDate: string;
  endDate: string;
  actualStartDate?: string | null;
  actualEndDate?: string | null;
  dailyPriceHT: number;
  days: number;
  subtotalHT: number;
  tvaRate: number;
  tvaAmount: number;
  totalTTC: number;
  depositAmount: number;
  startMileage?: number | null;
  endMileage?: number | null;
  mileageLimit?: number | null;
  status: string;
  paymentMethod?: string | null;
  paymentStatus: string;
  paidAmount: number;
  checkoutNotes?: string | null;
  checkinNotes?: string | null;
  options?: string | null;
  clientSignature?: string | null;
  signedAt?: string | null;
  ownerSignature?: string | null;
  ownerSignedAt?: string | null;
  createdAt: string;
  updatedAt?: string;
  sinistreAlerts?: Array<{
    id: string;
    reference: string;
    immobilisationDebut: string;
    immobilisationFinPrevue?: string | null;
  }>;
  vehicle: {
    id: string;
    brand: string;
    model: string;
    plate: string;
    year: number;
    mileage: number;
    fuelType: string;
    updatedAt?: string | null;
    category: { name: string; basePriceDay: number };
  };
  client: {
    id: string;
    firstName: string;
    lastName: string;
    companyName?: string | null;
    phone: string;
    cin?: string | null;
    email?: string | null;
  };
}

const SORT_OPTIONS = {
  recent: { label: "Nouvelles d'abord", hint: "date d'enregistrement" },
  oldest: { label: "Plus anciennes d'abord", hint: "date d'enregistrement" },
  start_asc: { label: "Départ le plus proche", hint: "date de départ" },
  start_desc: { label: "Départ le plus lointain", hint: "date de départ" },
  end_asc: { label: "Retour le plus proche", hint: "date de retour" },
  amount_desc: { label: "Montant décroissant", hint: "montant TTC" },
  amount_asc: { label: "Montant croissant", hint: "montant TTC" },
  vehicle_asc: { label: "Véhicule A → Z", hint: "véhicule" },
  vehicle_desc: { label: "Véhicule Z → A", hint: "véhicule" },
  client_asc: { label: "Client A → Z", hint: "client" },
  client_desc: { label: "Client Z → A", hint: "client" },
  reference_asc: { label: "Référence croissante", hint: "référence" },
  reference_desc: { label: "Référence décroissante", hint: "référence" },
  status_asc: { label: "Statut A → Z", hint: "statut" },
  status_desc: { label: "Statut Z → A", hint: "statut" },
} as const;

type SortKey = keyof typeof SORT_OPTIONS;
type ViewMode = "list" | "calendar" | "planning";

const STATUS_VISUALS: Record<string, {
  label: string;
  dot: string;
  badge: string;
  solid?: string;
  solidDark?: string;
  calendar: string;
  bar: string;
  groupText: string;
  groupCount: string;
}> = {
  pending: {
    label: "En attente",
    dot: "bg-[#F59E0B] dark:bg-[#FBBF24]",
    badge: "border-th-warning/30 bg-th-warning-soft text-th-warning",
    solidDark: "dark:border-amber-500 dark:bg-[#F59E0B] dark:text-[#3b2600]",
    calendar: "border-th-warning/30 bg-th-warning-soft text-th-warning hover:bg-amber-200 dark:hover:bg-th-warning-soft",
    bar: "bg-[#F59E0B] dark:bg-[#FBBF24]",
    groupText: "text-th-warning",
    groupCount: "bg-th-warning-soft text-th-warning",
  },
  confirmed: {
    label: "Confirmée",
    dot: "bg-[#10B981] dark:bg-[#34D399]",
    badge: "border-th-success/30 bg-th-success-soft text-th-success",
    solidDark: "dark:border-emerald-600 dark:bg-emerald-700 dark:text-white",
    calendar: "border-th-success/30 bg-th-success-soft text-th-success hover:bg-emerald-200 dark:hover:bg-th-success-soft",
    bar: "bg-[#10B981] dark:bg-[#34D399]",
    groupText: "text-th-success",
    groupCount: "bg-th-success-soft text-th-success",
  },
  active: {
    label: "En cours",
    dot: "bg-info-strong",
    badge: "border-th-info/30 bg-th-brand-soft text-th-info",
    solidDark: "dark:border-blue-600 dark:bg-blue-600 dark:text-white",
    calendar: "border-th-info/30 bg-th-brand-soft text-th-info hover:bg-blue-200 dark:hover:bg-th-brand-soft",
    bar: "bg-info-strong",
    groupText: "text-th-info",
    groupCount: "bg-th-brand-soft text-th-info",
  },
  completed: {
    label: "Terminée",
    dot: "bg-[#94A3B8] dark:bg-[#D6D3D1]",
    badge: "border-th-line/60 bg-th-hover text-th-ink",
    solidDark: "dark:border-[#57534E] dark:bg-[#57534E] dark:text-white",
    calendar: "border-th-line/60 bg-th-hover text-th-ink hover:bg-th-hover",
    bar: "bg-[#94A3B8] dark:bg-[#D6D3D1]",
    groupText: "text-th-muted",
    groupCount: "bg-th-hover text-th-muted",
  },
  cancelled: {
    label: "Annulée",
    dot: "bg-[#94A3B8] dark:bg-[#D6D3D1]",
    badge: "border-th-line/60 bg-th-hover text-th-ink",
    solidDark: "dark:border-[#57534E] dark:bg-[#57534E] dark:text-white",
    calendar: "border-th-line/60 bg-th-hover text-th-ink hover:bg-th-hover",
    bar: "bg-[#94A3B8] dark:bg-[#D6D3D1]",
    groupText: "text-th-muted",
    groupCount: "bg-th-hover text-th-muted",
  },
  no_show: {
    label: "Absent",
    dot: "bg-rose-500",
    badge: "border-th-danger/30 bg-th-danger-soft text-th-danger",
    solid: "border-rose-600 bg-rose-600 text-white",
    calendar: "border-th-danger/30 bg-th-danger-soft text-th-danger hover:bg-rose-200 dark:hover:bg-th-danger-soft",
    bar: "bg-rose-500",
    groupText: "text-th-danger",
    groupCount: "bg-th-danger-soft text-th-danger",
  },
};

const KPI_STATUS_KEYS = ["pending", "confirmed", "active", "completed"] as const;
// Le premier segment « Toutes » est l'état PAR DÉFAUT (statusFilter =
// "all") : l'onglet actif du segmented control est ainsi TOUJOURS
// visible — avant, aucun onglet n'apparaissait actif à l'ouverture.
const SEGMENTS = [
  { key: "all", label: "Toutes" },
  { key: "pending", label: "À traiter" },
  { key: "active", label: "En cours" },
  { key: "confirmed", label: "À venir" },
  { key: "completed", label: "Historique" },
] as const;

function sortReservations(list: Reservation[], sort: SortKey): Reservation[] {
  const ts = (value: string) => new Date(value).getTime();
  const direction = sort.endsWith("_desc") ? -1 : 1;
  return [...list].sort((a, b) => {
    switch (sort) {
      case "oldest": return ts(a.createdAt) - ts(b.createdAt);
      case "start_asc": return ts(a.startDate) - ts(b.startDate);
      case "start_desc": return ts(b.startDate) - ts(a.startDate);
      case "end_asc": return ts(a.endDate) - ts(b.endDate);
      case "amount_desc": return b.totalTTC - a.totalTTC;
      case "amount_asc": return a.totalTTC - b.totalTTC;
      case "vehicle_asc":
      case "vehicle_desc": return `${a.vehicle.brand} ${a.vehicle.model}`.localeCompare(`${b.vehicle.brand} ${b.vehicle.model}`, "fr-FR") * direction;
      case "client_asc":
      case "client_desc": return clientName(a).localeCompare(clientName(b), "fr-FR") * direction;
      case "reference_asc":
      case "reference_desc": return a.reference.localeCompare(b.reference, "fr-FR") * direction;
      case "status_asc":
      case "status_desc": return (STATUS_VISUALS[a.status]?.label || a.status).localeCompare(STATUS_VISUALS[b.status]?.label || b.status, "fr-FR") * direction;
      case "recent":
      default: return ts(b.createdAt) - ts(a.createdAt);
    }
  });
}

function clientName(r: Reservation) {
  return r.client.companyName || `${r.client.firstName} ${r.client.lastName}`;
}

function fuelLabel(value: string) {
  const labels: Record<string, string> = {
    diesel: "Diesel",
    essence: "Essence",
    gasoline: "Essence",
    hybrid: "Hybride",
    electric: "Électrique",
  };
  return labels[value.toLocaleLowerCase("fr-FR")] || value;
}

function reservationDays(r: Reservation) {
  return r.days || daysBetween(r.startDate, r.endDate);
}

function StatusPill({ status, className }: { status: string; className?: string }) {
  const visual = STATUS_VISUALS[status] || STATUS_VISUALS.completed;
  return (
    <Badge
      variant="outline"
      className={cn("inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-semibold", visual.badge, className)}
    >
      <span aria-hidden="true" className={cn("size-1.5 rounded-full", visual.dot)} />
      {visual.label}
    </Badge>
  );
}

function StatusFilterChip({
  status,
  count,
  active,
  onClick,
}: {
  status: typeof KPI_STATUS_KEYS[number];
  count: number;
  active: boolean;
  onClick: () => void;
}) {
  const visual = STATUS_VISUALS[status];
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "inline-flex h-10 shrink-0 items-center gap-2 rounded-full border px-3.5 text-sm font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-th-faint focus-visible:ring-offset-2",
        active
          ? // Règle DS « chips » : chip-active-bg / chip-active-text + anneau
            // de marque léger. Le sombre conserve son aplat de statut.
            cn(
              "border-transparent bg-th-chip-active-bg text-th-chip-active-text ring-1 ring-th-brand/30 dark:ring-0",
              visual.solidDark,
            )
          : "border-th-line bg-th-surface text-th-ink hover:border-th-line-strong hover:bg-th-hover",
      )}
    >
      <span className={cn("size-2 rounded-full", active ? cn("bg-th-brand/60 dark:bg-th-surface/90", status === "pending" && "dark:bg-[#6b3b00]") : visual.dot, status === "pending" && !active && "animate-pulse")} />
      <span>{visual.label}</span>
      <span className={cn("min-w-5 rounded-full px-1.5 text-center text-xs tabular-nums", active ? "bg-th-brand/15 text-th-chip-active-text dark:bg-black/10 dark:text-white" : "bg-th-hover text-th-ink")}>{count}</span>
    </button>
  );
}

function localDate(value: string | Date) {
  const date = typeof value === "string" ? new Date(value) : new Date(value);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function addDays(value: Date, days: number) {
  const date = new Date(value);
  date.setDate(date.getDate() + days);
  return date;
}

function startOfMondayWeek(value: Date) {
  const day = new Date(value.getFullYear(), value.getMonth(), value.getDate());
  const offset = (day.getDay() + 6) % 7;
  day.setDate(day.getDate() - offset);
  return day;
}

function dateDiffInDays(start: Date, end: Date) {
  return Math.round((end.getTime() - start.getTime()) / 86_400_000);
}

function titleCase(value: string) {
  return value ? value.charAt(0).toLocaleUpperCase("fr-FR") + value.slice(1) : value;
}

function SortableHead({
  label,
  active,
  direction,
  onClick,
  className,
}: {
  label: string;
  active: boolean;
  direction?: "asc" | "desc";
  onClick: () => void;
  className?: string;
}) {
  return (
    <TableHead className={className} aria-sort={active ? (direction === "asc" ? "ascending" : "descending") : "none"}>
      <button type="button" onClick={onClick} className="inline-flex items-center gap-1.5 text-left transition-colors hover:text-th-ink" aria-label={`Trier par ${label}`}>
        {label}
        <ArrowDownUp className={cn("size-3.5", active ? "text-th-ink" : "text-th-faint", active && direction === "asc" && "rotate-180")} />
      </button>
    </TableHead>
  );
}

function PeriodTimeline({ status, days }: { status: string; days: number }) {
  const maxDays = 30;
  const width = Math.min(100, Math.max(18, (days / maxDays) * 100));
  const visual = STATUS_VISUALS[status] || STATUS_VISUALS.completed;
  return (
    <div className="mt-2 flex items-center gap-2" aria-label={`Durée ${days} jours`}>
      <div className="h-1.5 w-24 overflow-hidden rounded-full bg-th-hover">
        <div className={cn("h-full rounded-full", visual.bar)} style={{ width: `${width}%` }} />
      </div>
      <span className="rounded-full bg-type-date-bg px-2 py-0.5 text-[10px] font-semibold text-type-date-fg">{days}j</span>
    </div>
  );
}

function ActionIconButton({
  title,
  onClick,
  children,
  variant = "ghost",
  className,
}: {
  title: string;
  onClick: (event: React.MouseEvent<HTMLButtonElement>) => void;
  children: React.ReactNode;
  variant?: "ghost" | "destructive-outline";
  className?: string;
}) {
  return (
    <Button
      type="button"
      variant={variant}
      size="icon"
      aria-label={title}
      title={title}
      onClick={onClick}
      className={cn("size-8 rounded-lg", className)}
    >
      {children}
    </Button>
  );
}

function ReservationTable({
  reservations,
  loading,
  sortBy,
  onSort,
  onOpen,
  onStatusChange,
  onEdit,
}: {
  reservations: Reservation[];
  loading: boolean;
  sortBy: SortKey;
  onSort: (sort: SortKey) => void;
  onOpen: (r: Reservation) => void;
  onStatusChange: (r: Reservation, status: string) => void;
  onEdit: (r: Reservation) => void;
}) {
  const requestSort = (key: "vehicle" | "client" | "reference" | "startDate" | "createdAt" | "amount" | "status") => {
    if (key === "createdAt") onSort(sortBy === "recent" ? "oldest" : "recent");
    if (key === "startDate") onSort(sortBy === "start_asc" ? "start_desc" : "start_asc");
    if (key === "amount") onSort(sortBy === "amount_desc" ? "amount_asc" : "amount_desc");
    if (key === "vehicle") onSort(sortBy === "vehicle_asc" ? "vehicle_desc" : "vehicle_asc");
    if (key === "client") onSort(sortBy === "client_asc" ? "client_desc" : "client_asc");
    if (key === "reference") onSort(sortBy === "reference_asc" ? "reference_desc" : "reference_asc");
    if (key === "status") onSort(sortBy === "status_asc" ? "status_desc" : "status_asc");
  };

  if (loading) {
    return (
      <Card className="hidden overflow-hidden rounded-xl lg:block">
        <div className="space-y-0 divide-y divide-th-line">
          {Array.from({ length: 7 }).map((_, i) => <div key={i} className="h-[74px] animate-pulse bg-th-surface" />)}
        </div>
      </Card>
    );
  }

  return (
    <Card className="hidden overflow-hidden rounded-xl lg:block">
      <Table containerClassName="max-h-[calc(100dvh_-_360px)] min-h-[320px] overflow-auto">
        <TableHeader className="sticky top-0 z-20 bg-th-surface [&_tr]:bg-th-surface [&_tr:hover]:bg-th-surface">
          <TableRow className="h-11 border-b border-th-line hover:bg-th-surface">
            <SortableHead label="Véhicule" active={sortBy === "vehicle_asc" || sortBy === "vehicle_desc"} direction={sortBy === "vehicle_desc" ? "desc" : "asc"} onClick={() => requestSort("vehicle")} />
            <SortableHead label="Client" active={sortBy === "client_asc" || sortBy === "client_desc"} direction={sortBy === "client_desc" ? "desc" : "asc"} onClick={() => requestSort("client")} />
            <SortableHead label="Référence" active={sortBy === "reference_asc" || sortBy === "reference_desc"} direction={sortBy === "reference_desc" ? "desc" : "asc"} onClick={() => requestSort("reference")} />
            <SortableHead label="Période" active={sortBy === "start_asc" || sortBy === "start_desc"} direction={sortBy === "start_desc" ? "desc" : "asc"} onClick={() => requestSort("startDate")} />
            <SortableHead label="Créée le" active={sortBy === "recent" || sortBy === "oldest"} direction={sortBy === "oldest" ? "asc" : "desc"} onClick={() => requestSort("createdAt")} />
            <SortableHead label="Montant" active={sortBy === "amount_desc" || sortBy === "amount_asc"} direction={sortBy === "amount_asc" ? "asc" : "desc"} onClick={() => requestSort("amount")} className="text-right" />
            <SortableHead label="Statut" active={sortBy === "status_asc" || sortBy === "status_desc"} direction={sortBy === "status_desc" ? "desc" : "asc"} onClick={() => requestSort("status")} />
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {reservations.map((r) => {
            const pending = r.status === "pending";
            const client = clientName(r);
            return (
              <TableRow
                key={r.id}
                tabIndex={0}
                aria-label={`Ouvrir la réservation ${r.reference}`}
                onClick={() => onOpen(r)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    onOpen(r);
                  }
                }}
                className={cn("h-[76px] cursor-pointer border-b border-th-line bg-th-surface outline-none hover:bg-th-app focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-th-faint", pending && "border-l-4 border-l-[#F59E0B] bg-th-warning-soft hover:bg-th-warning-soft/70")}
              >
                <TableCell>
                  <div className="flex items-center gap-3">
                    <div className="size-12 shrink-0 overflow-hidden rounded-lg bg-th-hover">
                      <VehicleImage vehicle={r.vehicle} alt={`${r.vehicle.brand} ${r.vehicle.model}`} className="h-full w-full object-cover" />
                    </div>
                    <div className="min-w-0">
                      <p className="max-w-40 truncate text-[13px] font-semibold text-th-ink">{r.vehicle.brand} {r.vehicle.model}</p>
                      <p className="mt-1 font-mono text-[11px] tracking-wide text-th-muted">{r.vehicle.plate}</p>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex max-w-44 items-center gap-2 text-[13px] font-medium text-th-ink">
                    <TypeIcon type="client" />
                    <span className="truncate">{client}</span>
                  </div>
                </TableCell>
                <TableCell><span className="font-mono text-[11px] font-semibold tracking-wide text-faint">{r.reference}</span></TableCell>
                <TableCell>
                  <p className="text-xs font-medium text-th-ink">{formatDate(r.startDate)} <span className="text-th-muted">→</span> {formatDate(r.endDate)}</p>
                  <PeriodTimeline status={r.status} days={reservationDays(r)} />
                </TableCell>
                <TableCell>
                  <p className="whitespace-nowrap text-xs font-medium text-faint">{formatDate(r.createdAt)}</p>
                  <p className="mt-1 whitespace-nowrap text-[10px] text-faint">{timeAgoLabel(r.createdAt)}</p>
                </TableCell>
                <TableCell className="text-right">
                  <p className="whitespace-nowrap text-sm"><Amount variant="neutral">{formatMAD(r.totalTTC)}</Amount></p>
                  <p className="mt-1 whitespace-nowrap text-[10px]"><Amount variant="muted">HT {formatMAD(r.subtotalHT)} + TVA {formatMAD(r.tvaAmount)}</Amount></p>
                </TableCell>
                <TableCell><StatusPill status={r.status} /></TableCell>
                <TableCell>
                  <div className="flex items-center justify-end gap-0.5" onClick={(event) => event.stopPropagation()}>
                    <ActionIconButton title="Voir le détail" onClick={() => onOpen(r)}><Eye className="size-4" /></ActionIconButton>
                    {pending && <ActionIconButton title="Confirmer" onClick={() => onStatusChange(r, "confirmed")} className="text-th-success hover:bg-th-success-soft"><Check className="size-4" /></ActionIconButton>}
                    {pending && <ActionIconButton title="Refuser" variant="destructive-outline" onClick={() => onStatusChange(r, "cancelled")}><X className="size-4" /></ActionIconButton>}
                    <ActionIconButton title="Modifier" onClick={() => onEdit(r)}><Pencil className="size-4" /></ActionIconButton>
                    <ActionIconButton title="Télécharger le contrat PDF" onClick={() => window.open(`/api/reservations/${r.id}/contract`, "_blank", "noopener,noreferrer")}><FileText className="size-4" /></ActionIconButton>
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      <div className="flex items-center justify-between border-t border-th-line px-4 py-3 text-xs text-th-muted">
        <span>{reservations.length} réservation{reservations.length > 1 ? "s" : ""}</span>
        <span>Montants exprimés en MAD · TTC</span>
      </div>
    </Card>
  );
}

function MobileReservationCard({
  reservation: r,
  onOpen,
  onStatusChange,
}: {
  reservation: Reservation;
  onOpen: () => void;
  onStatusChange: (r: Reservation, status: string) => void;
}) {
  const touchX = useRef<number | null>(null);
  const [swipeOpen, setSwipeOpen] = useState(false);
  const pending = r.status === "pending";
  const client = clientName(r);
  const hasPaidAmount = typeof r.paidAmount === "number" && Number.isFinite(r.paidAmount);
  const hasDepositAmount = typeof r.depositAmount === "number" && Number.isFinite(r.depositAmount);
  const remainingToPay = hasPaidAmount && Number.isFinite(r.totalTTC)
    ? Math.max(0, r.totalTTC - r.paidAmount)
    : null;

  const handleSwipeEnd = (x: number) => {
    if (touchX.current === null) return;
    const delta = touchX.current - x;
    if (delta > 50 && pending) setSwipeOpen(true);
    if (delta < -45) setSwipeOpen(false);
    touchX.current = null;
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.1 }} className="relative overflow-hidden rounded-xl">
      {pending && (
        <div className="absolute inset-y-0 right-0 z-0 flex w-28 items-stretch gap-1 p-1">
          <button type="button" onClick={() => onStatusChange(r, "cancelled")} aria-label="Refuser la réservation" className="flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-lg bg-rose-600 text-[10px] font-semibold text-white"><X className="size-4" />Refuser</button>
          <button type="button" onClick={() => onStatusChange(r, "confirmed")} aria-label="Confirmer la réservation" className="flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-lg bg-emerald-600 dark:bg-emerald-700 text-[10px] font-semibold text-white"><Check className="size-4" />OK</button>
        </div>
      )}
      <Card
        onClick={() => { if (swipeOpen) setSwipeOpen(false); else onOpen(); }}
        onTouchStart={(event) => { touchX.current = event.touches[0]?.clientX ?? null; }}
        onTouchEnd={(event) => handleSwipeEnd(event.changedTouches[0]?.clientX ?? 0)}
        className={cn("relative z-10 cursor-pointer rounded-xl border border-th-line/60 bg-th-surface shadow-sm dark:shadow-none transition-transform duration-200", pending && "border-l-4 border-l-[#F59E0B] bg-th-warning-soft", swipeOpen && pending && "-translate-x-28")}
      >
        <CardContent className="p-3.5">
          <div
            role="button"
            tabIndex={0}
            aria-label={`Ouvrir la réservation ${r.reference}`}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                if (swipeOpen) setSwipeOpen(false); else onOpen();
              }
            }}
            className="rounded-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
          <div className="flex gap-3">
            <div className="size-16 shrink-0 overflow-hidden rounded-lg bg-th-hover">
              <VehicleImage vehicle={r.vehicle} alt={`${r.vehicle.brand} ${r.vehicle.model}`} className="h-full w-full object-cover" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-[14px] font-bold leading-5 text-th-ink">{r.vehicle.brand} {r.vehicle.model}</p>
                  <p className="mt-0.5 font-mono text-[10px] tracking-wide text-th-muted">{r.vehicle.plate}</p>
                </div>
                <StatusPill status={r.status} className="mt-0.5 px-2 text-[10px]" />
              </div>
              <div className="mt-2 flex min-w-0 items-center gap-1.5 text-xs font-medium text-th-ink"><TypeIcon type="client" /><span className="truncate">{client}</span></div>
              <p className="mt-1 font-mono text-[10px] tracking-wide text-faint">{r.reference}</p>
            </div>
          </div>
          <div className="mt-3 flex items-center gap-2 text-xs text-th-ink">
            <TypeIcon type="date" />
            <span className="min-w-0 truncate">{formatDate(r.startDate)} <span className="text-th-muted">→</span> {formatDate(r.endDate)}</span>
            <span className="ml-auto shrink-0 rounded-full bg-type-date-bg px-2 py-1 text-[10px] font-semibold text-type-date-fg">{reservationDays(r)}j</span>
          </div>
          <div className="mt-3 flex items-end justify-between gap-3 border-t border-th-line/80 pt-3">
            <div className="min-w-0">
              <p className="truncate text-[10px] text-faint">{createdAtLabel(r.createdAt)}</p>
              <p className="mt-0.5 text-[10px] text-faint">{timeAgoLabel(r.createdAt)}</p>
            </div>
            <div className="shrink-0 text-right">
              <p className="text-[10px] font-medium uppercase tracking-wide text-th-muted">Total TTC</p>
              <Amount variant="neutral" className="text-xl leading-6 tracking-tight">{formatMAD(r.totalTTC)}</Amount>
              <Amount variant="muted" className="block text-[10px]">HT {formatMAD(r.subtotalHT)} + TVA {formatMAD(r.tvaAmount)}</Amount>
            </div>
          </div>
          {(hasPaidAmount || remainingToPay !== null || hasDepositAmount) && (
            <div className="mt-3 grid grid-cols-3 gap-2 border-t border-th-line/80 pt-2">
              {hasPaidAmount && (
                <div className="min-w-0">
                  <p className="text-[10px] text-faint">Payé</p>
                  {/* Vert = encaissé : uniquement si un montant est réellement
                      payé ; 0 MAD reste neutre. */}
                  <Amount variant={r.paidAmount > 0 ? "positive" : "neutral"} className="block truncate text-[10px]">{formatMAD(r.paidAmount)}</Amount>
                </div>
              )}
              {remainingToPay !== null && (
                <div className="min-w-0">
                  <p className="text-[10px] text-faint">Reste à payer</p>
                  <Amount variant="negative" className="block truncate text-[10px]">{formatMAD(remainingToPay)}</Amount>
                </div>
              )}
              {hasDepositAmount && (
                <div className="min-w-0 rounded-md bg-type-legal-bg px-1.5 py-1">
                  {/* Caution retenue (pas encaissée) : cyan type-legal — le
                      vert reste réservé aux montants encaissés. */}
                  <p className="text-[10px] text-type-legal-fg">Caution</p>
                  <Amount variant="neutral" className="block truncate text-[10px] text-type-legal-fg">{formatMAD(r.depositAmount)}</Amount>
                </div>
              )}
            </div>
          )}
          </div>
          {pending && (
            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-th-warning/30 pt-3">
              <Button type="button" variant="destructive-outline" className="h-11 gap-1.5 rounded-lg" onClick={(event) => { event.stopPropagation(); onStatusChange(r, "cancelled"); }}><X className="size-4" />Refuser</Button>
              <Button type="button" className="h-11 gap-1.5 rounded-lg bg-emerald-600 dark:bg-emerald-700 text-white hover:bg-emerald-700" onClick={(event) => { event.stopPropagation(); onStatusChange(r, "confirmed"); }}><Check className="size-4" />Confirmer</Button>
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}

function CalendarMonthView({
  reservations,
  month,
  onMonthChange,
  onOpen,
}: {
  reservations: Reservation[];
  month: Date;
  onMonthChange: (date: Date) => void;
  onOpen: (r: Reservation) => void;
}) {
  const monthStart = new Date(month.getFullYear(), month.getMonth(), 1);
  const weekdayOffset = (monthStart.getDay() + 6) % 7;
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const weekCount = Math.ceil((weekdayOffset + daysInMonth) / 7);
  const gridStart = addDays(monthStart, -weekdayOffset);
  const days = Array.from({ length: weekCount * 7 }, (_, i) => addDays(gridStart, i));
  const weekdays = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
  const visible = reservations.filter((r) => r.status !== "cancelled" && r.status !== "no_show");

  return (
    <Card className="hidden overflow-hidden rounded-xl lg:block">
      <CardHeader className="flex flex-row items-center justify-between gap-3 border-b border-th-line px-5 py-4">
        <div>
          <CardTitle className="text-sm font-bold">Calendrier des locations</CardTitle>
          <p className="mt-1 text-xs text-th-muted">Les périodes sont colorées selon le statut de réservation.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" size="icon" aria-label="Mois précédent" onClick={() => onMonthChange(new Date(month.getFullYear(), month.getMonth() - 1, 1))}><ChevronLeft className="size-4" /></Button>
          <p className="min-w-36 text-center text-sm font-semibold text-th-ink">{titleCase(month.toLocaleDateString("fr-FR", { month: "long", year: "numeric" }))}</p>
          <Button type="button" variant="outline" size="icon" aria-label="Mois suivant" onClick={() => onMonthChange(new Date(month.getFullYear(), month.getMonth() + 1, 1))}><ChevronRight className="size-4" /></Button>
        </div>
      </CardHeader>
      <div className="grid grid-cols-7 border-b border-th-line bg-th-app/80">
        {weekdays.map((weekday) => <div key={weekday} className="px-3 py-2.5 text-center text-[10px] font-bold uppercase tracking-[0.12em] text-th-muted">{weekday}</div>)}
      </div>
      <div>
        {Array.from({ length: weekCount }, (_, weekIndex) => {
          const weekDays = days.slice(weekIndex * 7, weekIndex * 7 + 7);
          const weekStart = weekDays[0];
          const weekEnd = weekDays[6];
          const segments = visible
            .filter((r) => localDate(r.startDate) <= weekEnd && localDate(r.endDate) >= weekStart)
            .map((r) => {
              const start = Math.max(0, dateDiffInDays(weekStart, localDate(r.startDate)));
              const end = Math.min(6, dateDiffInDays(weekStart, localDate(r.endDate)));
              return { reservation: r, start, end, lane: 0 };
            })
            .sort((a, b) => a.start - b.start || b.end - a.end);
          const laneEnds: number[] = [];
          for (const segment of segments) {
            let lane = laneEnds.findIndex((lastEnd) => lastEnd < segment.start);
            if (lane === -1) lane = laneEnds.length;
            laneEnds[lane] = segment.end;
            segment.lane = lane;
          }
          return (
            <div key={`${weekStart.toISOString()}-${weekIndex}`} className="relative border-b border-th-line last:border-b-0" style={{ paddingBottom: `${Math.max(segments.length ? laneEnds.length * 29 : 12, 14)}px` }}>
              <div className="grid grid-cols-7">
                {weekDays.map((day) => {
                  const isCurrentMonth = day.getMonth() === month.getMonth();
                  const today = new Date();
                  const isToday = day.toDateString() === today.toDateString();
                  return (
                    <div key={day.toISOString()} className={cn("h-[48px] border-r border-th-line px-2 py-1.5 last:border-r-0", !isCurrentMonth && "bg-th-app/50")}>
                      <span className={cn("inline-flex size-7 items-center justify-center rounded-full text-xs font-medium", isToday ? "bg-th-brand font-bold text-white" : isCurrentMonth ? "text-th-ink" : "text-th-faint")}>{day.getDate()}</span>
                    </div>
                  );
                })}
              </div>
              <div className="pointer-events-none absolute inset-x-0 top-[49px] grid grid-cols-7 gap-y-1 px-1" style={{ gridAutoRows: "24px" }}>
                {segments.map((segment) => {
                  const r = segment.reservation;
                  const visual = STATUS_VISUALS[r.status] || STATUS_VISUALS.completed;
                  return (
                    <button
                      key={`${r.id}-${weekIndex}`}
                      type="button"
                      title={`${r.vehicle.brand} ${r.vehicle.model} · ${r.reference}`}
                      onClick={() => onOpen(r)}
                      className={cn("pointer-events-auto mx-0.5 flex min-w-0 items-center overflow-hidden rounded-md border px-2 text-left text-[10px] font-semibold transition-colors", visual.calendar)}
                      style={{ gridColumn: `${segment.start + 1} / ${segment.end + 2}`, gridRowStart: segment.lane + 1 }}
                    >
                      <span className="truncate">{r.vehicle.brand} {r.vehicle.model}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-th-line px-5 py-3">
        {KPI_STATUS_KEYS.map((status) => <span key={status} className="inline-flex items-center gap-2 text-xs text-th-ink"><span className={cn("size-2 rounded-full", STATUS_VISUALS[status].dot)} />{STATUS_VISUALS[status].label}</span>)}
      </div>
    </Card>
  );
}

function PlanningWeekView({
  reservations,
  weekDate,
  onWeekChange,
  onOpen,
}: {
  reservations: Reservation[];
  weekDate: Date;
  onWeekChange: (date: Date) => void;
  onOpen: (r: Reservation) => void;
}) {
  const weekStart = startOfMondayWeek(weekDate);
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const rows = reservations
    .filter((r) => r.status !== "cancelled" && r.status !== "no_show" && localDate(r.startDate) <= days[6] && localDate(r.endDate) >= days[0])
    .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());
  const periodLabel = `${formatDate(days[0])} — ${formatDate(days[6])}`;

  return (
    <Card className="hidden overflow-hidden rounded-xl lg:block">
      <CardHeader className="flex flex-row items-center justify-between gap-3 border-b border-th-line px-5 py-4">
        <div>
          <CardTitle className="text-sm font-bold">Planning de flotte</CardTitle>
          <p className="mt-1 text-xs text-th-muted">Vue hebdomadaire · chaque ligne représente une réservation.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" size="icon" aria-label="Semaine précédente" onClick={() => onWeekChange(addDays(weekStart, -7))}><ChevronLeft className="size-4" /></Button>
          <p className="min-w-36 text-center text-sm font-semibold text-th-ink">{periodLabel}</p>
          <Button type="button" variant="outline" size="icon" aria-label="Semaine suivante" onClick={() => onWeekChange(addDays(weekStart, 7))}><ChevronRight className="size-4" /></Button>
          <Popover>
            <PopoverTrigger asChild><Button type="button" variant="outline" size="icon" aria-label="Choisir une date"><CalendarDays className="size-4" /></Button></PopoverTrigger>
            <PopoverContent align="end" className="w-auto border-th-line/60 bg-th-surface p-2">
              <Calendar mode="single" selected={weekDate} onSelect={(date) => date && onWeekChange(date)} />
            </PopoverContent>
          </Popover>
        </div>
      </CardHeader>
      <div className="overflow-x-auto">
        <div className="min-w-[1020px]">
          <div className="grid grid-cols-[220px_repeat(7,minmax(0,1fr))] border-b border-th-line bg-th-app/80">
            <div className="px-4 py-3 text-[10px] font-bold uppercase tracking-[0.12em] text-th-muted">Véhicule · réservation</div>
            {days.map((day) => <div key={day.toISOString()} className="border-l border-th-line px-2 py-2 text-center"><p className="text-[10px] font-semibold uppercase text-th-muted">{day.toLocaleDateString("fr-FR", { weekday: "short" })}</p><p className="mt-0.5 text-xs font-bold text-th-ink">{day.getDate()} {day.toLocaleDateString("fr-FR", { month: "short" })}</p></div>)}
          </div>
          {rows.length ? rows.map((r) => {
            const start = Math.max(0, dateDiffInDays(days[0], localDate(r.startDate)));
            const end = Math.min(6, dateDiffInDays(days[0], localDate(r.endDate)));
            const span = Math.max(1, end - start + 1);
            const startRatio = start / 7;
            const spanRatio = span / 7;
            const visual = STATUS_VISUALS[r.status] || STATUS_VISUALS.completed;
            return (
              <div key={r.id} className="relative grid min-h-[64px] grid-cols-[220px_repeat(7,minmax(0,1fr))] border-b border-th-line last:border-b-0">
                <div className="z-[1] flex min-w-0 items-center gap-2.5 bg-th-surface px-3 py-2">
                  <div className="size-9 shrink-0 overflow-hidden rounded-md bg-th-hover"><VehicleImage vehicle={r.vehicle} alt="" className="h-full w-full object-cover" /></div>
                  <div className="min-w-0"><p className="truncate text-xs font-semibold text-th-ink">{r.vehicle.brand} {r.vehicle.model}</p><p className="truncate font-mono text-[10px] text-th-muted">{r.reference}</p></div>
                </div>
                {days.map((day) => <div key={day.toISOString()} className="border-l border-th-line bg-th-surface" />)}
                <button
                  type="button"
                  onClick={() => onOpen(r)}
                  title={`${r.reference} · ${formatDate(r.startDate)} au ${formatDate(r.endDate)}`}
                  className={cn("absolute top-1/2 z-[2] flex h-8 -translate-y-1/2 items-center gap-2 overflow-hidden rounded-lg border px-2.5 text-left text-[11px] font-semibold shadow-sm dark:shadow-none", visual.calendar)}
                  style={{
                    left: `calc(${(startRatio * 100).toFixed(4)}% + ${(220 * (1 - startRatio)).toFixed(2)}px)`,
                    width: `calc(${(spanRatio * 100).toFixed(4)}% - ${(220 * spanRatio + 8).toFixed(2)}px)`,
                  }}
                >
                  <span className={cn("size-1.5 shrink-0 rounded-full", visual.dot)} />
                  <span className="truncate">{r.vehicle.brand} {r.vehicle.model} · {clientName(r)}</span>
                </button>
              </div>
            );
          }) : (
            <div className="px-5 py-14 text-center text-sm text-th-muted">Aucune location planifiée sur cette semaine.</div>
          )}
        </div>
      </div>
      <div className="flex items-center gap-5 border-t border-th-line px-5 py-3">
        {KPI_STATUS_KEYS.map((status) => <span key={status} className="inline-flex items-center gap-2 text-xs text-th-ink"><span className={cn("size-2 rounded-full", STATUS_VISUALS[status].dot)} />{STATUS_VISUALS[status].label}</span>)}
      </div>
    </Card>
  );
}

function ReservationEmptyState({ onReset, hasFilters }: { onReset: () => void; hasFilters: boolean }) {
  return (
    <Card className="rounded-xl border-dashed border-th-line bg-th-surface py-12 text-center shadow-sm dark:shadow-none">
      <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-th-hover text-th-muted"><Search className="size-5" /></div>
      <h3 className="mt-4 text-sm font-bold text-th-ink">Aucune réservation trouvée</h3>
      <p className="mx-auto mt-1 max-w-sm text-sm text-th-muted">Modifiez vos filtres ou votre recherche pour afficher les réservations correspondantes.</p>
      {hasFilters && <Button type="button" variant="outline" className="mt-5" onClick={onReset}>Effacer les filtres</Button>}
    </Card>
  );
}

export function ReservationsView({
  initialSearch,
  createForVehicle,
  onCreateForVehicleHandled,
  createFormIntent,
  onCreateFormIntentHandled,
}: {
  initialSearch?: { query: string; nonce: number };
  createForVehicle?: { vehicleId: string; nonce: number } | null;
  onCreateForVehicleHandled?: () => void;
  /**
   * Ouverture directe du formulaire de création, demandée depuis n'importe
   * quelle section (bouton « + » de la barre de navigation mobile). Appliquée
   * une seule fois par `nonce`, comme `createForVehicle`.
   */
  createFormIntent?: { nonce: number } | null;
  onCreateFormIntentHandled?: () => void;
} = {}) {
  const [allReservations, setAllReservations] = useState<Reservation[]>([]);
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [clients, setClients] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  useNavigationReady(!loading);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<SortKey>("recent");
  const [search, setSearch] = useInitialSearch(initialSearch);
  const [selected, setSelected] = useState<Reservation | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Reservation | null>(null);
  const [formVehicleId, setFormVehicleId] = useState("");
  const intentHandledRef = useRef<number | null>(null);
  const createFormHandledRef = useRef<number | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [planningWeek, setPlanningWeek] = useState(() => new Date());

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadError(false);
    // Les sources secondaires ne doivent pas masquer l'échec (ou le succès)
    // du chargement principal des réservations.
    const [reservationsResult, vehiclesResult, clientsResult] = await Promise.allSettled([
      fetch("/api/reservations?sort=recent").then(async (response) => {
        if (!response.ok) throw new Error("Réservations indisponibles");
        const data = await response.json();
        if (!Array.isArray(data)) throw new Error("Réponse réservations invalide");
        return data as Reservation[];
      }),
      fetch("/api/vehicles").then(async (response) => response.ok ? response.json() : null),
      fetch("/api/clients").then(async (response) => response.ok ? response.json() : null),
    ]);
    if (reservationsResult.status === "fulfilled") {
      setAllReservations(reservationsResult.value);
    } else {
      setLoadError(true);
    }
    if (vehiclesResult.status === "fulfilled" && Array.isArray(vehiclesResult.value)) setVehicles(vehiclesResult.value);
    if (clientsResult.status === "fulfilled" && Array.isArray(clientsResult.value)) setClients(clientsResult.value);
    setLoading(false);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => { void loadData(); }, 120);
    return () => window.clearTimeout(timer);
  }, [loadData]);

  useEffect(() => {
    if (!createForVehicle || intentHandledRef.current === createForVehicle.nonce) return;
    intentHandledRef.current = createForVehicle.nonce;
    setEditing(null);
    setFormVehicleId(createForVehicle.vehicleId);
    setShowForm(true);
    onCreateForVehicleHandled?.();
  }, [createForVehicle, onCreateForVehicleHandled]);

  // Demande d'ouverture du formulaire vide (bouton « + » mobile) : même
  // chemin que le bouton desktop « Nouvelle réservation » → `openForm()`.
  useEffect(() => {
    if (!createFormIntent || createFormHandledRef.current === createFormIntent.nonce) return;
    createFormHandledRef.current = createFormIntent.nonce;
    setEditing(null);
    setFormVehicleId("");
    setShowForm(true);
    onCreateFormIntentHandled?.();
  }, [createFormIntent, onCreateFormIntentHandled]);

  const reservations = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase("fr-FR");
    const filtered = allReservations.filter((r) => {
      const matchesStatus = statusFilter === "all" || r.status === statusFilter;
      if (!matchesStatus) return false;
      if (!normalizedSearch) return true;
      return [
        r.reference,
        r.vehicle.plate,
        r.vehicle.brand,
        r.vehicle.model,
        r.client.firstName,
        r.client.lastName,
        r.client.companyName,
      ].some((value) => value?.toLocaleLowerCase("fr-FR").includes(normalizedSearch));
    });
    return sortReservations(filtered, sortBy);
  }, [allReservations, search, sortBy, statusFilter]);

  const statusCounts = useMemo(() => {
    const counts: Record<(typeof KPI_STATUS_KEYS)[number], number> = { pending: 0, confirmed: 0, active: 0, completed: 0 };
    allReservations.forEach((r) => {
      if (KPI_STATUS_KEYS.includes(r.status as (typeof KPI_STATUS_KEYS)[number])) counts[r.status as (typeof KPI_STATUS_KEYS)[number]] += 1;
    });
    return counts;
  }, [allReservations]);
  const pendingCount = statusCounts.pending;
  const newCount = allReservations.filter((r) => isFreshReservation(r.createdAt)).length;
  const totalRevenue = allReservations.reduce((sum, r) => sum + (r.status === "cancelled" ? 0 : Number(r.totalTTC) || 0), 0);

  const handleDelete = async (id: string) => {
    if (!confirm("Supprimer cette réservation ?")) return;
    const response = await fetch(`/api/reservations/${id}`, { method: "DELETE" });
    if (response.ok) {
      toast.success("Réservation supprimée");
      setSelected(null);
      await loadData();
      emitCountersRefresh();
    } else {
      const error = await response.json().catch(() => ({}));
      toast.error(error.error || `Suppression refusée (HTTP ${response.status})`);
    }
  };

  const handleStatusChange = async (r: Reservation, newStatus: string) => {
    if (newStatus === "cancelled" && r.status === "pending" && !confirm("Refuser cette demande de réservation ?")) return;
    const response = await fetch(`/api/reservations/${r.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus }),
    });
    if (response.ok) {
      toast.success(newStatus === "confirmed" ? "Réservation confirmée" : newStatus === "cancelled" ? "Réservation refusée" : "Statut mis à jour");
      const updated = await response.json();
      setSelected((current) => current?.id === r.id ? updated : current);
      await loadData();
      emitCountersRefresh();
    } else {
      const error = await response.json().catch(() => ({}));
      toast.error(error.error || "Erreur lors de la mise à jour");
    }
  };

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("all");
    setSortBy("recent");
  };

  const openForm = (reservation: Reservation | null = null, vehicleId = "") => {
    setEditing(reservation);
    setFormVehicleId(vehicleId || reservation?.vehicleId || "");
    setShowForm(true);
  };

  const headerSubtitle = `${allReservations.length} réservation${allReservations.length === 1 ? "" : "s"} · ${newCount} nouvelle${newCount === 1 ? "" : "s"} (48h) · Triées par ${SORT_OPTIONS[sortBy].hint}`;
  const headerActions = <Button onClick={() => openForm()} className="hidden h-11 gap-2 rounded-xl bg-th-brand px-5 font-semibold text-white hover:bg-[#1A365D] dark:hover:bg-[#1D4ED8] lg:inline-flex">
    <Plus className="size-4" /> Nouvelle réservation
  </Button>;

  return (
    <PageShell
      // Les puces restent collantes sous la barre mobile, désormais dans main.
      className="reservations-ui -m-3 min-h-full  p-3 pb-8 text-th-ink lg:pb-3 max-lg:[&>div.sticky]:top-[calc(3.5rem+env(safe-area-inset-top,0px))]"
      header={<>
        <div className="contents lg:hidden">
          <AppHeader
            variant="page"
            title="Réservations"
            typeIcon="date"
            subtitle={headerSubtitle}
            // Mobile (< 768 px) : sous-titre sur 2 lignes max (line-clamp-2 +
            // break-words) — plus de « … ». Desktop : line-clamp-1 historique
            // (md:line-clamp-1, puis lg:line-clamp-none dans AppHeader).
            subtitleClassName="line-clamp-2 break-words md:line-clamp-1"
            // Compense uniquement le gap-3 de PageShell (AppHeader attend gap-4).
            className="max-lg:mt-1"
          />
        </div>
        <div className="hidden lg:contents">
          <PageHeaderBanner title="Réservations" subtitle={headerSubtitle} actions={headerActions} />
        </div>
      </>}
    >

      {/* KPIs — barre compacte et collante sur mobile, total CA en desktop. */}
      <div className="sticky top-0 z-30 -mx-3 space-y-3 bg-th-app px-3 pb-3 pt-2 lg:hidden">
        {pendingCount > 0 && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-th-warning/30 bg-th-warning-soft px-3 py-2.5 text-th-warning shadow-sm dark:shadow-none">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="relative flex size-2.5 shrink-0"><span className="absolute inline-flex size-full animate-ping rounded-full bg-amber-500 opacity-50" /><span className="relative inline-flex size-2.5 rounded-full bg-[#F59E0B]" /></span>
              <p className="truncate text-xs font-semibold">{pendingCount} réservation{pendingCount > 1 ? "s" : ""} en attente nécessitent votre attention</p>
            </div>
            <Button type="button" size="sm" className="h-8 shrink-0 rounded-lg bg-amber-500 px-3 text-xs font-bold text-th-warning hover:bg-amber-400" onClick={() => setStatusFilter("pending")}>Traiter</Button>
          </div>
        )}
        <div className="-mx-3 flex gap-2 overflow-x-auto px-3 pb-0.5 scrollbar-hide" aria-label="Filtres par statut">
          {KPI_STATUS_KEYS.map((status) => (
            <StatusFilterChip key={status} status={status} count={statusCounts[status]} active={statusFilter === status} onClick={() => setStatusFilter(statusFilter === status ? "all" : status)} />
          ))}
        </div>
      </div>

      <div className="hidden items-center justify-between gap-3 lg:flex lg:flex-wrap xl:flex-nowrap">
        <div className="flex min-w-0 flex-wrap items-center gap-2.5">
          {KPI_STATUS_KEYS.map((status) => (
            <StatusFilterChip key={status} status={status} count={statusCounts[status]} active={statusFilter === status} onClick={() => setStatusFilter(statusFilter === status ? "all" : status)} />
          ))}
        </div>
        <div className="ms-auto flex shrink-0 items-center gap-3 rounded-xl border border-th-line/60 bg-th-surface px-4 py-2.5 shadow-sm dark:shadow-none">
          <span className="flex size-9 items-center justify-center rounded-lg bg-th-success-soft text-th-success"><Wallet className="size-[18px]" /></span>
          <div><p className="text-[10px] font-bold uppercase tracking-[0.12em] text-th-muted">Total CA</p><p className="text-sm font-extrabold tabular-nums text-th-ink">{formatMAD(totalRevenue)}</p></div>
        </div>
      </div>

      {/* Outils de recherche / affichage. */}
      <div className="hidden items-center gap-3 rounded-xl border border-th-line/60 bg-th-surface p-2 shadow-sm dark:shadow-none lg:flex lg:flex-wrap xl:flex-nowrap">
        <Tabs value={viewMode} onValueChange={(value) => setViewMode(value as ViewMode)} className="shrink-0">
          <TabsList className="h-10 rounded-lg bg-th-hover p-1">
            <TabsTrigger value="list" className="h-8 gap-1.5 rounded-md px-3 text-xs data-[state=active]:bg-th-surface data-[state=active]:shadow-sm dark:data-[state=active]:shadow-none"><List className="size-3.5" />Liste</TabsTrigger>
            <TabsTrigger value="calendar" className="h-8 gap-1.5 rounded-md px-3 text-xs data-[state=active]:bg-th-surface data-[state=active]:shadow-sm dark:data-[state=active]:shadow-none"><CalendarDays className="size-3.5" />Calendrier</TabsTrigger>
            <TabsTrigger value="planning" className="h-8 gap-1.5 rounded-md px-3 text-xs data-[state=active]:bg-th-surface data-[state=active]:shadow-sm dark:data-[state=active]:shadow-none"><CalendarRange className="size-3.5" />Planning</TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="relative min-w-[9rem] flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-th-muted" />
          <Input value={search} onChange={(event) => setSearch(event.target.value)} aria-label="Rechercher un client, véhicule, référence…" placeholder="Rechercher un client, véhicule, référence…" className="h-10 border-0 bg-th-app pl-9 shadow-none placeholder:text-th-muted focus-visible:ring-1 focus-visible:ring-th-line-strong" />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="h-10 w-40 shrink-0 border-th-line/60 bg-th-surface text-xs xl:w-44"><SelectValue placeholder="Tous les statuts" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous les statuts</SelectItem>
            {Object.entries(RESERVATION_STATUS).map(([key, value]) => <SelectItem key={key} value={key}>{value.label}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={sortBy} onValueChange={(value) => setSortBy(value as SortKey)}>
          <SelectTrigger className="h-10 w-48 shrink-0 border-th-line/60 bg-th-surface text-xs lg:ms-auto xl:ms-0 xl:w-52"><ArrowDownUp className="mr-1 size-3.5 text-th-muted" /><span className="text-th-muted">Trier :</span><SelectValue /></SelectTrigger>
          <SelectContent>{Object.entries(SORT_OPTIONS).map(([key, value]) => <SelectItem key={key} value={key}>Trier : {value.label}</SelectItem>)}</SelectContent>
        </Select>
      </div>

      <div className="flex gap-2 lg:hidden">
        <div className="relative min-w-0 flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-th-muted" />
          <Input value={search} onChange={(event) => setSearch(event.target.value)} aria-label="Rechercher une réservation…" placeholder="Rechercher une réservation…" className="h-11 rounded-xl border-th-line/60 bg-th-surface pl-9 shadow-sm dark:shadow-none placeholder:text-th-muted" />
        </div>
        <Button type="button" variant="outline" size="icon" aria-label="Ouvrir les filtres" onClick={() => setFiltersOpen(true)} className="size-11 shrink-0 rounded-xl border-th-line/60 bg-th-surface shadow-sm dark:shadow-none"><SlidersHorizontal className="size-4" /><span className="sr-only">Filtres</span></Button>
      </div>

      <div className="grid grid-cols-5 gap-1 rounded-xl bg-th-hover p-1 lg:hidden" role="group" aria-label="Filtrer les réservations">
        {SEGMENTS.map((segment) => (
          <button key={segment.key} type="button" aria-pressed={statusFilter === segment.key} onClick={() => setStatusFilter(segment.key)} className={cn("min-h-10 rounded-lg px-0.5 text-[10px] font-semibold transition-colors sm:text-xs", statusFilter === segment.key ? "bg-th-surface text-th-ink shadow-sm dark:shadow-none" : "text-th-muted hover:text-th-ink")}>{segment.label}</button>
        ))}
      </div>

      {loadError && allReservations.length > 0 && (
        <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl border border-th-line bg-th-surface px-4 py-3 text-th-ink">
          <TypeIcon type="alert" />
          <span className="min-w-0 flex-1 text-sm">Impossible de charger les réservations. Vérifie ta connexion puis réessaie.</span>
          <Button type="button" variant="outline" className="h-11" onClick={() => void loadData()}>Réessayer</Button>
        </div>
      )}

      {loading && allReservations.length === 0 ? (
        <>
          <ReservationTable reservations={[]} loading sortBy={sortBy} onSort={setSortBy} onOpen={setSelected} onStatusChange={handleStatusChange} onEdit={openForm} />
          <div className="space-y-3 lg:hidden">{Array.from({ length: 4 }).map((_, i) => <Card key={i} className="h-44 animate-pulse rounded-xl bg-th-surface" />)}</div>
        </>
      ) : loadError && allReservations.length === 0 ? (
        <div role="alert">
          <EmptyState
            icon="alert"
            title="Impossible de charger les réservations"
            description="Vérifie ta connexion puis réessaie."
            action={<Button type="button" className="h-11 bg-th-brand text-white" onClick={() => void loadData()}>Réessayer</Button>}
          />
        </div>
      ) : reservations.length === 0 ? (
        <ReservationEmptyState onReset={clearFilters} hasFilters={statusFilter !== "all" || search.trim().length > 0} />
      ) : (
        <>
          {viewMode === "list" && (
            <>
              <ReservationTable reservations={reservations} loading={loading} sortBy={sortBy} onSort={setSortBy} onOpen={setSelected} onStatusChange={handleStatusChange} onEdit={openForm} />
              <div className="space-y-3 lg:hidden">
                {[
                  { key: "pending", label: "EN ATTENTE", rows: reservations.filter((r) => r.status === "pending") },
                  { key: "active", label: "EN COURS AUJOURD'HUI", rows: reservations.filter((r) => r.status === "active") },
                  { key: "confirmed", label: "À VENIR", rows: reservations.filter((r) => r.status === "confirmed") },
                  { key: "history", label: "HISTORIQUE", rows: reservations.filter((r) => ["completed", "cancelled", "no_show"].includes(r.status)) },
                ].filter((group) => group.rows.length > 0).map((group) => {
                  const groupVisual = STATUS_VISUALS[group.key === "history" ? "completed" : group.key] ?? STATUS_VISUALS.completed;
                  return (
                    <section key={group.key} aria-labelledby={`reservation-group-${group.key}`}>
                      <div className="mb-2 flex items-center justify-between px-0.5">
                        <h2 id={`reservation-group-${group.key}`} className={cn("flex items-center gap-1.5 text-[10px] font-extrabold tracking-[0.14em]", groupVisual.groupText)}>
                          <span aria-hidden="true" className={cn("size-1.5 rounded-full", groupVisual.dot)} />
                          {group.label}
                        </h2>
                        <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-semibold tabular-nums", groupVisual.groupCount)}>{group.rows.length}</span>
                      </div>
                      <div className="space-y-3">
                        {group.rows.map((r) => <MobileReservationCard key={r.id} reservation={r} onOpen={() => setSelected(r)} onStatusChange={handleStatusChange} />)}
                      </div>
                    </section>
                  );
                })}
              </div>
            </>
          )}
          {viewMode === "calendar" && <CalendarMonthView reservations={reservations} month={calendarMonth} onMonthChange={setCalendarMonth} onOpen={setSelected} />}
          {viewMode === "planning" && <PlanningWeekView reservations={reservations} weekDate={planningWeek} onWeekChange={setPlanningWeek} onOpen={setSelected} />}
        </>
      )}

      <Sheet open={filtersOpen} onOpenChange={setFiltersOpen}>
        <SheetContent side="bottom" className="max-h-[88vh] rounded-t-2xl border-t border-th-line/60 bg-th-surface p-0">
          <SheetHeader className="border-b border-th-line px-5 py-4 text-left">
            <SheetTitle className="text-sm font-bold text-th-ink">Filtres des réservations</SheetTitle>
            <SheetDescription className="text-xs text-th-muted">Affinez la liste par statut et par ordre d'affichage.</SheetDescription>
          </SheetHeader>
          <div className="space-y-4 overflow-y-auto px-4 py-4">
            <div className="space-y-2">
              <Label className="text-xs font-semibold text-th-ink">Statut</Label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="h-11 w-full border-th-line/60 bg-th-surface"><SelectValue placeholder="Tous les statuts" /></SelectTrigger>
                <SelectContent><SelectItem value="all">Tous les statuts</SelectItem>{Object.entries(RESERVATION_STATUS).map(([key, value]) => <SelectItem key={key} value={key}>{value.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="text-xs font-semibold text-th-ink">Trier par</Label>
              <Select value={sortBy} onValueChange={(value) => setSortBy(value as SortKey)}>
                <SelectTrigger className="h-11 w-full border-th-line/60 bg-th-surface"><SelectValue /></SelectTrigger>
                <SelectContent>{Object.entries(SORT_OPTIONS).map(([key, value]) => <SelectItem key={key} value={key}>{value.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          <SheetFooter className="border-t border-th-line bg-th-surface px-5 py-4">
            <div className="grid grid-cols-2 gap-2">
              <Button type="button" variant="outline" className="h-11" onClick={clearFilters}>Effacer</Button>
              <Button type="button" className="h-11 bg-th-brand text-white hover:bg-[#1A365D] dark:hover:bg-[#1D4ED8]" onClick={() => setFiltersOpen(false)}>Afficher {reservations.length} résultat{reservations.length > 1 ? "s" : ""}</Button>
            </div>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {showForm && (
        <ReservationFormDialog
          reservation={editing}
          initialVehicleId={formVehicleId}
          vehicles={vehicles}
          clients={clients}
          onClose={() => setShowForm(false)}
          onSaved={() => { setShowForm(false); void loadData(); emitCountersRefresh(); }}
        />
      )}

      {selected && (
        <ReservationDetailDialog
          key={`${selected.id}-${selected.updatedAt || selected.createdAt}`}
          reservation={selected}
          onClose={() => setSelected(null)}
          onEdit={() => { setEditing(selected); setSelected(null); setShowForm(true); }}
          onDelete={() => handleDelete(selected.id)}
          onStatusChange={(status) => handleStatusChange(selected, status)}
          onUpdated={() => {
            void (async () => {
              const response = await fetch(`/api/reservations/${selected.id}`);
              if (response.ok) setSelected(await response.json());
            })();
            void loadData();
          }}
        />
      )}

      {/* Le bouton flottant mobile « Nouvelle réservation » a été retiré :
          sur mobile, la création passe par le menu de choix du « + » de la
          barre de navigation inférieure (cf. src/app/page.tsx). Le bouton
          desktop de l'en-tête (`hidden lg:inline-flex`) est inchangé. */}
    </PageShell>
  );
}

function ReservationStatusTimeline({ status }: { status: string }) {
  const steps = [
    { key: "pending", label: "En attente" },
    { key: "confirmed", label: "Confirmée" },
    { key: "active", label: "En cours" },
    { key: "completed", label: "Terminée" },
  ];
  const currentIndex = steps.findIndex((step) => step.key === status);
  const cancelled = status === "cancelled" || status === "no_show";

  if (cancelled) {
    return <div className="flex items-center gap-2 rounded-xl border border-th-line/60 bg-th-app px-4 py-3 text-xs font-semibold text-th-ink"><CircleX className="size-4 text-th-muted" />Réservation {STATUS_VISUALS[status]?.label.toLocaleLowerCase("fr-FR") || "clôturée"}</div>;
  }

  return (
    <div className="rounded-xl border border-th-line/60 bg-th-surface px-4 py-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <p className="text-xs font-bold text-th-ink">Suivi de la réservation</p>
        <span className="text-[10px] font-medium text-th-muted">Étape {Math.max(1, currentIndex + 1)} sur 4</span>
      </div>
      <div className="grid grid-cols-4 gap-1">
        {steps.map((step, index) => {
          const done = index < currentIndex || status === "completed";
          const current = index === currentIndex;
          return (
            <div key={step.key} className="relative flex min-w-0 flex-col items-center gap-2 text-center">
              {index < steps.length - 1 && <span className={cn("absolute left-1/2 top-3 h-0.5 w-full", index < currentIndex ? "bg-emerald-400" : "bg-th-hover")} />}
              <span className={cn("relative z-[1] flex size-6 items-center justify-center rounded-full border-2 bg-th-surface", done ? "border-emerald-500 bg-emerald-500 dark:bg-emerald-700 text-white" : current ? "border-amber-500 text-th-warning" : "border-th-line/60 text-th-faint")}>
                {done ? <Check className="size-3.5" /> : <span className={cn("size-1.5 rounded-full", current ? "bg-amber-500" : "bg-th-hover")} />}
              </span>
              <span className={cn("max-w-full truncate text-[9px] font-semibold sm:text-[10px]", current ? "text-th-ink" : done ? "text-th-success" : "text-th-muted")}>{step.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ReservationDetailDialog({
  reservation: initialReservation,
  onClose,
  onEdit,
  onDelete,
  onStatusChange,
  onUpdated,
}: {
  reservation: Reservation;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onStatusChange: (status: string) => void;
  onUpdated?: () => void;
}) {
  const [r, setR] = useState<Reservation>(initialReservation);
  const [inspections, setInspections] = useState<any[]>([]);
  const [showInspectionForm, setShowInspectionForm] = useState<null | "checkout" | "checkin">(null);
  const [showSignDialog, setShowSignDialog] = useState(false);
  const [sendingLink, setSendingLink] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  // Recharger la réservation depuis l'API
  const refreshReservation = async () => {
    try {
      const res = await fetch(`/api/reservations/${initialReservation.id}`);
      if (res.ok) {
        const updated = await res.json();
        setR(updated);
        onUpdated?.();
      }
    } catch {}
  };

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`/api/reservations/${initialReservation.id}/inspection`);
        if (res.ok) setInspections(await res.json());
      } catch {}
    })();
  }, [initialReservation.id, reloadKey]);

  const checkout = inspections.find((i) => i.type === "checkout");
  const checkin = inspections.find((i) => i.type === "checkin");

  // Détermine quels états des lieux sont possibles
  const canCheckout = !checkout && ["confirmed", "active"].includes(r.status);
  const canCheckin = !checkin && r.status === "active";

  const handleInspectionSaved = () => {
    setShowInspectionForm(null);
    setReloadKey((k) => k + 1);
    // Recharger la réservation (statut peut avoir changé)
    refreshReservation();
  };

  // Envoyer le lien de signature au client via le site public
  const handleSendSignLink = async () => {
    setSendingLink(true);
    try {
      const res = await fetch(`/api/reservations/${r.id}/send-signature-link`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        toast.success("Lien de signature envoyé au client par email");
      } else {
        toast.error(data?.error || "Échec de l'envoi du lien");
      }
    } catch {
      toast.error("Impossible d'envoyer le lien de signature");
    } finally {
      setSendingLink(false);
    }
  };

  return (
    <Sheet open onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="right" className="w-full gap-0 overflow-y-auto border-l border-th-line/60 bg-th-surface p-0 scrollbar-thin sm:max-w-[620px]">
        <SheetHeader className="border-b border-th-line px-5 py-4 pr-14 text-left">
          <div className="flex min-w-0 items-start justify-between gap-3">
            <div className="min-w-0">
              <SheetTitle className="truncate text-xl font-bold text-th-ink">Réservation</SheetTitle>
              <SheetDescription className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-th-muted">
                <span className="font-mono font-semibold text-th-ink">{r.reference}</span>
                <span aria-hidden="true">·</span>
                <span>{createdAtLabel(r.createdAt)}</span>
              </SheetDescription>
            </div>
            <StatusPill status={r.status} />
          </div>
        </SheetHeader>

        <div className="space-y-4 px-5 py-5">
          <div className="overflow-hidden rounded-xl border border-th-line/60 bg-th-surface shadow-[0_1px_2px_rgba(15,23,42,0.06)] dark:shadow-none">
            <div className="relative h-48 overflow-hidden bg-gradient-to-br from-th-hover to-th-line sm:h-56">
              <VehicleImage vehicle={r.vehicle} alt={`${r.vehicle.brand} ${r.vehicle.model}`} className="h-full w-full object-cover" fallback={<CarFront className="size-14 text-th-muted" />} />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/5 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4 text-white">
                <div className="min-w-0">
                  <p className="truncate text-xl font-bold tracking-tight">{r.vehicle.brand} {r.vehicle.model}</p>
                  <p className="mt-1 font-mono text-xs tracking-[0.12em] text-white/80">{r.vehicle.plate}</p>
                </div>
                <span className="shrink-0 rounded-md border border-white/30 bg-th-surface/15 px-2 py-1 text-xs font-semibold backdrop-blur">{r.vehicle.year}</span>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
              <span className="text-xs font-medium text-th-muted">{r.vehicle.category.name} · {fuelLabel(r.vehicle.fuelType)}</span>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-th-ink"><CarFront className="size-3.5" /> {formatNumber(r.vehicle.mileage)} km</span>
            </div>
          </div>

          <ReservationStatusTimeline status={r.status} />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Card className="rounded-xl border-th-line/60 p-4 shadow-none">
              <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.12em] text-th-muted"><UserRound className="size-3.5" /> Client</div>
              <p className="mt-2 truncate text-sm font-bold text-th-ink">{r.client.companyName || `${r.client.firstName} ${r.client.lastName}`}</p>
              <a href={`tel:${r.client.phone}`} className="mt-1.5 flex items-center gap-1.5 text-xs text-th-ink hover:text-th-ink"><Phone className="size-3.5" />{r.client.phone}</a>
              {r.client.email && <a href={`mailto:${r.client.email}`} className="mt-1 flex items-center gap-1.5 truncate text-xs text-th-muted hover:text-th-ink"><Mail className="size-3.5 shrink-0" /><span className="truncate">{r.client.email}</span></a>}
              {r.client.cin && <p className="mt-1.5 font-mono text-[10px] text-th-muted">CIN · {r.client.cin}</p>}
            </Card>
            <Card className="rounded-xl border-th-line/60 p-4 shadow-none">
              <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.12em] text-th-muted"><CalendarDays className="size-3.5" /> Période de location</div>
              <p className="mt-2 text-sm font-bold text-th-ink">{formatDate(r.startDate)} → {formatDate(r.endDate)}</p>
              <p className="mt-1 text-xs text-th-muted">{formatDateTime(r.startDate)} au {formatDateTime(r.endDate)}</p>
              <span className="mt-2 inline-flex rounded-full bg-th-hover px-2 py-1 text-[10px] font-semibold text-th-ink">{reservationDays(r)} jours</span>
            </Card>
          </div>

        {/* Période */}
        <Card className="p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="h-eyebrow">Départ</p>
              <p className="h-data-2 mt-1.5 tabular-nums">{formatDateTime(r.startDate)}</p>
            </div>
            <div className="flex-1 mx-4" />
            <div className="text-center">
              <p className="h-amount-xl tabular-nums">{r.days}</p>
              <p className="h-eyebrow mt-0.5">jours</p>
            </div>
            <div className="flex-1 mx-4" />
            <div className="text-right">
              <p className="h-eyebrow">Retour</p>
              <p className="h-data-2 mt-1.5 tabular-nums">{formatDateTime(r.endDate)}</p>
            </div>
          </div>
        </Card>

        {/* Pricing */}
        <Card className="bg-gradient-primary-soft dark:bg-surface-card-hover">
          <CardContent className="space-y-2 p-4">
            <div className="flex justify-between text-sm">
              <span className="h-meta">Tarif journalier HT</span>
              <Amount variant="muted" className="text-sm">{formatMAD(r.dailyPriceHT)}</Amount>
            </div>
            <div className="flex justify-between text-sm">
              <span className="h-meta">Sous-total HT ({r.days} jours)</span>
              <Amount variant="muted" className="text-sm">{formatMAD(r.subtotalHT)}</Amount>
            </div>
            <div className="flex justify-between text-sm">
              <span className="h-meta flex items-center gap-1">
                <AppIcon name="tax" size="sm" /> TVA (20%)
              </span>
              <Amount variant="muted" className="text-sm">{formatMAD(r.tvaAmount)}</Amount>
            </div>
            <div className="pt-2.5 flex items-baseline justify-between gap-3">
              <span className="h-eyebrow">Total TTC</span>
              <Amount variant="neutral" className="text-[26px] leading-8">{formatMAD(r.totalTTC)}</Amount>
            </div>
            <div className="flex justify-between rounded-md bg-type-legal-bg px-2 py-1 text-xs">
              {/* Caution retenue (pas encaissée) : cyan type-legal. */}
              <span className="h-meta text-type-legal-fg">Caution</span>
              <Amount variant="neutral" className="text-type-legal-fg">{formatMAD(r.depositAmount)}</Amount>
            </div>
            {r.paidAmount > 0 && r.paidAmount < r.totalTTC && (
              <div className="flex justify-between text-xs">
                <span className="font-medium text-type-alert-fg">Reste à payer</span>
                <Amount variant="negative" className="text-sm">{formatMAD(r.totalTTC - r.paidAmount)}</Amount>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Notes */}
        {(r.checkoutNotes || r.checkinNotes || r.options) && (
          <div className="space-y-2">
            {r.options && (() => {
              const opts = parseBookingOptions(r.options);
              return (
                <div className="rounded-lg p-3 bg-surface-card">
                  <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    <AppIcon name="document" size="sm" /> Options
                  </p>
                  {opts.labels.length > 0 ? (
                    <ul className="mt-1 space-y-0.5 text-sm">
                      {opts.options.length > 0
                        ? opts.options.map((o, i) => (
                            <li key={i} className="flex justify-between gap-3">
                              <span>{o.label}</span>
                              <span className="text-muted-foreground">
                                {o.pricePerDayHT ? `${o.pricePerDayHT} MAD/j` : ""}
                                {o.totalHT ? ` · ${o.totalHT} MAD HT` : ""}
                              </span>
                            </li>
                          ))
                        : opts.labels.map((l, i) => <li key={i}>{l}</li>)}
                    </ul>
                  ) : (
                    <p className="mt-1 text-sm text-muted-foreground">Aucune option</p>
                  )}

                  {/* Lieux transmis par le site public (encodés dans options) */}
                  {(opts.pickupLocation || opts.dropoffLocation) && (
                    <div className="mt-2 space-y-0.5 pt-2 text-sm">
                      {opts.pickupLocation && (
                        <p><span className="text-muted-foreground">Prise en charge :</span> {opts.pickupLocation}</p>
                      )}
                      {opts.dropoffLocation && (
                        <p><span className="text-muted-foreground">Restitution :</span> {opts.dropoffLocation}</p>
                      )}
                    </div>
                  )}

                  {opts.optionsHT !== null && opts.optionsHT > 0 && (
                    <p className="mt-2 text-xs text-muted-foreground">
                      Options : {opts.optionsHT} MAD HT
                      {opts.source === "website" ? " · réservation reçue du site web" : ""}
                    </p>
                  )}
                </div>
              );
            })()}
            {r.checkoutNotes && (
              <div className="rounded-lg p-3 bg-surface-card">
                <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <AppIcon name="document" size="sm" /> État des lieux de départ
                </p>
                <p className="mt-1 text-sm">{r.checkoutNotes}</p>
              </div>
            )}
            {r.checkinNotes && (
              <div className="rounded-lg p-3 bg-surface-card">
                <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <AppIcon name="document" size="sm" /> État des lieux de retour
                </p>
                <p className="mt-1 text-sm">{r.checkinNotes}</p>
              </div>
            )}
          </div>
        )}

        {/* Section États des lieux */}
        <div className="rounded-lg p-4 bg-surface-field/20">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-semibold">
              <AppIcon name="checklist-done" tone="brand" size="sm" /> États des lieux
            </h3>
            <span className="text-xs text-muted-foreground">
              {inspections.length}/2 complétés
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {/* État des lieux de départ */}
            <div className={cn(
              "rounded-md p-3 bg-surface-card",
              checkout ? "bg-success/10" : ""
            )}>
              <div className="flex items-center justify-between">
                <p className="flex items-center gap-1.5 text-xs font-semibold">
                  <AppIcon name="document" size="sm" /> Départ (retrait)
                </p>
                {checkout ? (
                  <AppIcon name="success" tone="success" size="sm" />
                ) : (
                  <AppIcon name="clock" tone="neutral" size="sm" />
                )}
              </div>
              {checkout ? (
                <div className="mt-2 space-y-1 text-xs">
                  <p className="text-muted-foreground">
                    {formatDate(checkout.inspectedAt)} · {checkout.inspectedBy}
                  </p>
                  <p>Kilométrage : <span className="font-medium">{formatNumber(checkout.mileage)} km</span></p>
                  <p>Carburant : <span className="font-medium">{checkout.fuelLevel}/8</span></p>
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 gap-1 text-[11px]"
                      onClick={() => window.open(`/api/reservations/${r.id}/inspection-pdf?inspectionId=${checkout.id}`, "_blank")}
                    >
                      <AppIcon name="document" size="sm" /> PV PDF
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="mt-2">
                  <Button
                    size="sm"
                    variant={canCheckout ? "ink" : "ghost"}
                    disabled={!canCheckout}
                    className="gap-1.5 w-full text-xs"
                    onClick={() => setShowInspectionForm("checkout")}
                  >
                    <AppIcon name="add" size="sm" /> Faire l'état des lieux de départ
                  </Button>
                  {!canCheckout && (
                    <p className="mt-1 text-[10px] text-muted-foreground">Disponible après confirmation</p>
                  )}
                </div>
              )}
            </div>

            {/* État des lieux de retour */}
            <div className={cn(
              "rounded-md p-3 bg-surface-card",
              checkin ? "bg-success/10" : ""
            )}>
              <div className="flex items-center justify-between">
                <p className="flex items-center gap-1.5 text-xs font-semibold">
                  <AppIcon name="document" size="sm" /> Retour (restitution)
                </p>
                {checkin ? (
                  <AppIcon name="success" tone="success" size="sm" />
                ) : (
                  <AppIcon name="clock" tone="neutral" size="sm" />
                )}
              </div>
              {checkin ? (
                <div className="mt-2 space-y-1 text-xs">
                  <p className="text-muted-foreground">
                    {formatDate(checkin.inspectedAt)} · {checkin.inspectedBy}
                  </p>
                  <p>Kilométrage : <span className="font-medium">{formatNumber(checkin.mileage)} km</span></p>
                  <p>Carburant : <span className="font-medium">{checkin.fuelLevel}/8</span></p>
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 gap-1 text-[11px]"
                      onClick={() => window.open(`/api/reservations/${r.id}/inspection-pdf?inspectionId=${checkin.id}`, "_blank")}
                    >
                      <AppIcon name="document" size="sm" /> PV PDF
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="mt-2">
                  <Button
                    size="sm"
                    variant={canCheckin ? "ink" : "ghost"}
                    disabled={!canCheckin}
                    className="gap-1.5 w-full text-xs"
                    onClick={() => setShowInspectionForm("checkin")}
                  >
                    <AppIcon name="add" size="sm" /> Faire l'état des lieux de retour
                  </Button>
                  {!canCheckin && (
                    <p className="mt-1 text-[10px] text-muted-foreground">Disponible quand la location est active</p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Actions secondaires ; les décisions principales restent dans le pied fixe du tiroir. */}
        <div className="flex flex-wrap gap-2">
          {r.status === "confirmed" && (
            <Button size="sm" className="gap-1.5" onClick={() => onStatusChange("active")}>
              <AppIcon name="success" size="sm" /> Démarrer la location
            </Button>
          )}
          {r.status === "active" && (
            <Button size="sm" className="gap-1.5 bg-success hover:bg-success" onClick={() => onStatusChange("completed")}>
              <AppIcon name="success" size="sm" /> Clôturer la location
            </Button>
          )}
          {/* Contrat PDF */}
          <Button
            size="sm"
            variant="outline"
            className="gap-1.5 text-primary hover:bg-primary/5"
            onClick={() => window.open(`/api/reservations/${r.id}/contract`, "_blank")}
          >
            <AppIcon name="document" size="sm" /> Contrat PDF
          </Button>
          {/* Signature électronique du contrat (badge basé sur signedAt, qui
              est dans le payload ; clientSignature est omise globalement) */}
          <Button
            size="sm"
            variant={r.signedAt ? "outline" : "default"}
            className={cn(
              "gap-1.5",
              r.signedAt
                ? "text-success hover:bg-success/10"
                : ""
            )}
            onClick={() => setShowSignDialog(true)}
          >
            {r.signedAt ? (
              <>
                <AppIcon name="success" size="sm" /> Signé
              </>
            ) : (
              <>
                <AppIcon name="signature" size="sm" /> Faire signer
              </>
            )}
          </Button>
          {/* Envoyer le lien de signature au client (site public) */}
          <Button
            size="sm"
            variant="outline"
            className="gap-1.5 text-info hover:bg-info/10 dark:hover:bg-info/15"
            onClick={handleSendSignLink}
            disabled={sendingLink}
          >
            {sendingLink ? (
              <>
                <AppIcon name="loading" size="sm" className="animate-spin" /> Envoi en cours…
              </>
            ) : (
              <>
                <AppIcon name="send" size="sm" /> Envoyer le lien
              </>
            )}
          </Button>
          {/* Envoyer le lien de signature par WhatsApp + copier le lien
              (lien généré côté serveur ; masqué si contrat déjà signé) */}
          <WhatsAppSignatureActions
            reservationId={r.id}
            clientFirstName={r.client.firstName}
            clientPhone={r.client.phone}
            signedAt={r.signedAt}
          />
          {/* Générer facture */}
          <Button
            size="sm"
            variant="outline"
            className="gap-1.5 text-success hover:bg-success/10 dark:hover:bg-success/15"
            onClick={async () => {
              const res = await fetch("/api/invoices/from-reservation", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ reservationId: r.id }),
              });
              if (res.ok) {
                const invoice = await res.json();
                toast.success(`Facture ${invoice.number} créée`);
                window.open(`/api/invoices/${invoice.id}/pdf`, "_blank");
              } else {
                toast.error("Erreur lors de la création de la facture");
              }
            }}
          >
            <AppIcon name="receipt" size="sm" /> Générer facture
          </Button>
          {/* Reçu de caution (prise) */}
          {r.depositAmount > 0 && (
            <Button
              size="sm"
              variant="outline"
              className="gap-1.5 text-warning hover:bg-warning-bg dark:hover:bg-warning/15"
              onClick={() => window.open(`/api/reservations/${r.id}/deposit-receipt?action=take`, "_blank")}
            >
              <AppIcon name="security" size="sm" /> Reçu caution (prise)
            </Button>
          )}
          {/* Reçu de caution (restitution) */}
          {r.depositAmount > 0 && (r.status === "completed" || r.status === "active") && (
            <Button
              size="sm"
              variant="outline"
              className="gap-1.5 text-info hover:bg-info/10 dark:hover:bg-info/15"
              onClick={() => window.open(`/api/reservations/${r.id}/deposit-receipt?action=return`, "_blank")}
            >
              <AppIcon name="security" size="sm" /> Reçu caution (retour)
            </Button>
          )}
        </div>

        {/* Déclaration préalable Tasrih-Saeq (saisie manuelle sur le portail) */}
        <div className="mt-4 rounded-xl p-4 bg-surface-card">
          <TasrihPreDeclarationPanel reservationId={r.id} />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-th-line pt-3">
          <Button variant="destructive-outline" size="sm" className="gap-1.5" onClick={onDelete}>
            <AppIcon name="delete" size="sm" /> Supprimer
          </Button>
          <Button variant="outline" size="sm" className="gap-1.5" onClick={onEdit}>
            <AppIcon name="edit" size="sm" /> Modifier la réservation
          </Button>
        </div>
      </div>
      <SheetFooter className="sticky bottom-0 z-10 border-t border-th-line/60 bg-th-surface/95 px-5 py-4 pb-[calc(1rem_+_env(safe-area-inset-bottom))] dark:bg-th-surface/95">
        {r.status === "pending" ? (
          <div className="grid grid-cols-[0.8fr_1.5fr] gap-2">
            <Button type="button" variant="destructive-outline" className="h-11 gap-1.5" onClick={() => onStatusChange("cancelled")}><X className="size-4" />Annuler</Button>
            <Button type="button" className="h-11 gap-1.5 bg-emerald-600 dark:bg-emerald-700 font-semibold text-white hover:bg-emerald-700" onClick={() => onStatusChange("confirmed")}><Check className="size-4" />Confirmer la réservation</Button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <Button type="button" variant="outline" className="h-11" onClick={onClose}>Fermer</Button>
            {r.status === "confirmed" ? (
              <Button type="button" className="h-11 gap-1.5 bg-blue-600 text-white hover:bg-blue-700" onClick={() => onStatusChange("active")}><Check className="size-4" />Démarrer la location</Button>
            ) : r.status === "active" ? (
              <Button type="button" className="h-11 gap-1.5 bg-emerald-600 dark:bg-emerald-700 text-white hover:bg-emerald-700" onClick={() => onStatusChange("completed")}><Check className="size-4" />Clôturer la location</Button>
            ) : (
              <Button type="button" className="h-11 gap-1.5 bg-th-brand text-white hover:bg-[#1A365D] dark:hover:bg-[#1D4ED8]" onClick={onEdit}><Pencil className="size-4" />Modifier</Button>
            )}
          </div>
        )}
      </SheetFooter>
      </SheetContent>

      {/* Formulaire d'état des lieux */}
      {showInspectionForm && (
        <InspectionFormDialog
          reservationId={r.id}
          type={showInspectionForm}
          vehicle={{
            brand: r.vehicle.brand,
            model: r.vehicle.model,
            plate: r.vehicle.plate,
            mileage: r.vehicle.mileage,
            fuelType: r.vehicle.fuelType,
          }}
          clientName={r.client.companyName || `${r.client.firstName} ${r.client.lastName}`}
          defaultMileage={showInspectionForm === "checkout" ? (r.vehicle.mileage || 0) : (r.startMileage || r.vehicle.mileage || 0)}
          onClose={() => setShowInspectionForm(null)}
          onSaved={handleInspectionSaved}
        />
      )}

      {/* Dialog de signature du contrat */}
      {showSignDialog && (
        <ContractSignDialog
          reservationId={r.id}
          reservationRef={r.reference}
          clientName={r.client.companyName || `${r.client.firstName} ${r.client.lastName}`}
          clientFirstName={r.client.firstName}
          clientPhone={r.client.phone}
          existingClientSignature={r.clientSignature}
          signedAt={r.signedAt}
          existingOwnerSignature={r.ownerSignature}
          ownerSignedAt={r.ownerSignedAt}
          onClose={() => setShowSignDialog(false)}
          onSigned={() => {
            setShowSignDialog(false);
            refreshReservation();
          }}
        />
      )}
    </Sheet>
  );
}

function ReservationFormDialog({
  reservation,
  initialVehicleId,
  vehicles,
  clients,
  onClose,
  onSaved,
}: {
  reservation: Reservation | null;
  initialVehicleId?: string;
  vehicles: any[];
  clients: any[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [vehicleId, setVehicleId] = useState(reservation?.vehicleId || initialVehicleId || "");
  // Les deux dates partent du MÊME relevé de l'horloge de Casablanca, effectué
  // une seule fois à l'ouverture du dialog (`useState` paresseux). Ce
  // composant n'est pas rendu côté serveur (monté sur clic) : aucune valeur
  // figée au build ni divergence d'hydratation possible. Rien ne les réécrit
  // ensuite — une date corrigée par l'agent reste celle qu'il a saisie, et une
  // réservation existante revient telle quelle (voir `@/lib/reservation-dates`).
  const [dates, setDates] = useState(() => champsDatesReservation(reservation));
  const startDate = dates.depart;
  const endDate = dates.retour;
  const majDate = (champ: "depart" | "retour") => (e: React.ChangeEvent<HTMLInputElement>) =>
    setDates((actuelles) => ({ ...actuelles, [champ]: e.target.value }));
  const isEdit = !!reservation;
  // Départ déjà passé : un simple signalement, jamais un blocage ni un
  // `min` — une prise en charge convenue par téléphone se régularise après.
  const departPasse = isEdit ? null : alerteDepartDejaPasse(startDate);

  const preview = (() => {
    if (!vehicleId || !startDate || !endDate) return null;
    const s = new Date(startDate);
    const e = new Date(endDate);
    if (isNaN(s.getTime()) || isNaN(e.getTime()) || e <= s) return null;
    const days = Math.max(1, Math.ceil((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24)));
    const vehicle = vehicles.find((v) => v.id === vehicleId);
    if (!vehicle) return null;
    const cat = vehicle.category;
    let dailyPriceHT = cat.basePriceDay;
    if (days >= 7 && cat.price7plusDays) dailyPriceHT = cat.price7plusDays;
    else if (days >= 3 && cat.price3to6Days) dailyPriceHT = cat.price3to6Days;
    const subtotalHT = dailyPriceHT * days;
    const tvaAmount = Math.round(subtotalHT * 0.20);
    const totalTTC = subtotalHT + tvaAmount;
    const depositAmount = Math.round(dailyPriceHT * 2);
    return { dailyPriceHT, days, subtotalHT, tvaAmount, totalTTC, depositAmount };
  })();

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaving(true);
    const formData = new FormData(e.currentTarget);
    const data = Object.fromEntries(formData.entries());

    try {
      const url = isEdit ? `/api/reservations/${reservation!.id}` : "/api/reservations";
      const method = isEdit ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (res.ok) {
        toast.success(isEdit ? "Réservation modifiée" : "Réservation créée");
        onSaved();
      } else {
        const err = await res.json();
        toast.error(err.error || "Erreur lors de l'enregistrement");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] w-[95vw] sm:w-auto overflow-y-auto scrollbar-thin">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Modifier la réservation" : "Nouvelle réservation"}</DialogTitle>
          <DialogDescription>
            La TVA Maroc 20% et le tarif dégressif sont calculés automatiquement
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4">
          {/* Véhicule + Client */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="vehicleId">Véhicule *</Label>
              <Select name="vehicleId" value={vehicleId} onValueChange={setVehicleId}>
                <SelectTrigger id="vehicleId"><SelectValue placeholder="Sélectionner..." /></SelectTrigger>
                <SelectContent>
                  {vehicles.map((v) => (
                    <SelectItem key={v.id} value={v.id}>
                      {v.brand} {v.model} · {v.plate} ({v.category.name})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="clientId">Client *</Label>
              <Select name="clientId" defaultValue={reservation?.clientId || ""}>
                <SelectTrigger id="clientId"><SelectValue placeholder="Sélectionner..." /></SelectTrigger>
                <SelectContent>
                  {clients.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.companyName || `${c.firstName} ${c.lastName}`} {c.cin ? `· CIN ${c.cin}` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Dates — une seule colonne sur mobile (champs pleine largeur) */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="startDate">Date de départ *</Label>
              <Input
                id="startDate"
                name="startDate"
                type="datetime-local"
                required
                value={startDate}
                onChange={majDate("depart")}
              />
              {/* Sous le champ, jamais à sa place : le pré-remplissage reste
                  une proposition, et l'avertissement d'heure passée ne bloque
                  pas l'envoi. Même emplacement pour les deux messages → aucune
                  hauteur gagnée/perdue à 375 px quand l'agent change la date. */}
              {!isEdit && (departPasse ? (
                <p
                  role="status"
                  className="tone-warning flex items-start gap-1.5 rounded-lg border px-2 py-1.5 text-xs leading-snug"
                >
                  <AppIcon name="warning" className="mt-px" />
                  <span>
                    Heure de départ déjà passée (il est {departPasse.horloge} au Maroc).
                    Enregistrez quand même : rien n'est corrigé automatiquement.
                  </span>
                </p>
              ) : (
                <p className="text-xs text-th-muted">
                  Pré-rempli sur aujourd'hui, heure du Maroc — modifiable.
                </p>
              ))}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="endDate">Date de retour *</Label>
              <Input
                id="endDate"
                name="endDate"
                type="datetime-local"
                required
                value={endDate}
                onChange={majDate("retour")}
              />
            </div>
          </div>

          {/* Statut + Paiement — une colonne sur mobile */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="status">Statut</Label>
              <Select name="status" defaultValue={reservation?.status || "confirmed"}>
                <SelectTrigger id="status"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(RESERVATION_STATUS).map(([k, v]) => (
                    <SelectItem key={k} value={k}>{v.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="paymentStatus">Paiement</Label>
              <Select name="paymentStatus" defaultValue={reservation?.paymentStatus || "unpaid"}>
                <SelectTrigger id="paymentStatus"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(PAYMENT_STATUS).map(([k, v]) => (
                    <SelectItem key={k} value={k}>{v.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="paymentMethod">Méthode</Label>
              <Select name="paymentMethod" defaultValue={reservation?.paymentMethod || ""}>
                <SelectTrigger><SelectValue placeholder="—" /></SelectTrigger>
                <SelectContent>
                  {Object.entries(PAYMENT_METHOD).map(([k, v]) => (
                    <SelectItem key={k} value={k}>{v}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Aperçu pricing */}
          {preview && (
            <Card className="bg-gradient-primary-soft dark:bg-surface-card-hover">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <AppIcon name="wallet" size="sm" /> Aperçu tarification (calculé)
                </div>
                <div className="mt-2 space-y-1.5 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Tarif/jour ht ({preview.days} jour(s))</span>
                    <span className="font-medium">{formatMAD(preview.dailyPriceHT)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Sous-total HT</span>
                    <span className="font-medium">{formatMAD(preview.subtotalHT)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="flex items-center gap-1 text-muted-foreground">
                      <AppIcon name="tax" size="sm" /> TVA 20%
                    </span>
                    <span className="font-medium">{formatMAD(preview.tvaAmount)}</span>
                  </div>
                  <div className="pt-1.5 flex justify-between">
                    <span className="font-semibold">Total TTC</span>
                    <span className="text-lg font-bold">{formatMAD(preview.totalTTC)}</span>
                  </div>
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Caution suggérée</span>
                    <span>{formatMAD(preview.depositAmount)}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="options">Options (siège bébé, GPS, etc.)</Label>
            <Input id="options" name="options" defaultValue={reservation?.options || ""} placeholder="Siège bébé, GPS..." />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Annuler</Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Enregistrement..." : isEdit ? "Enregistrer" : "Créer la réservation"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
