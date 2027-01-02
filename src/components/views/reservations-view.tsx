"use client";

import "./reservations-mobile.css";
import { WorkspaceCommandBar, WorkspaceMetricStrip, WorkspacePageHeader, WorkspaceSearch } from "@/components/shared/workspace-register";
import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import {
  ArrowDownUp,
  CalendarDays,
  CalendarRange,
  CarFront,
  Clock3,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleX,
  Eye,
  FileText,
  List,
  Mail,
  MessageCircle,
  MoreHorizontal,
  Pencil,
  Phone,
  Plus,
  SlidersHorizontal,
  TriangleAlert,
  UserRound,
  X,
} from "lucide-react";
import { useInitialSearch } from "@/hooks/use-initial-search";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageShell } from "@/components/ui/PageShell";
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
  SheetTrigger,
} from "@/components/ui/sheet";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { FormSection, FormSummary } from "@/components/ui/form-section";
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { formatMAD, formatNumber, formatDate, daysBetween } from "@/lib/format";
import {
  computeBookingPrice,
  dailyRateForDuration,
  effectiveVehicleRates,
  suggestedDeposit,
} from "@/lib/booking-price";
import { CLIENT_KYC_STATUS, RESERVATION_STATUS, PAYMENT_STATUS, PAYMENT_METHOD } from "@/lib/constants";
import { VehicleImage } from "@/components/shared/vehicle-image";
import { toast } from "@/lib/sonner-util";
import { emitCountersRefresh } from "@/lib/refresh-bus";
import { isFreshReservation } from "@/lib/notifications";
import { localizedCreatedAt, localizedTimeAgo } from "@/lib/localized-notification-dates";
import { InspectionFormDialog } from "@/components/views/inspection-form";
import { ContractSignDialog } from "@/components/views/contract-sign-dialog";
import { TasrihPreDeclarationPanel } from "@/components/views/tasrih-pre-declaration-panel";
import { WhatsAppSignatureActions } from "@/components/views/whatsapp-signature-button";
import { parseBookingOptions } from "@/lib/reservation-options";
import { alerteDepartDejaPasse, champsDatesReservation, datesDepuisDisponibilite } from "@/lib/reservation-dates";
import { parseAvailabilityWindow, type AvailabilityDates, type AvailabilityResult } from "@/lib/rental-availability";
import { dateDuJourMaroc, FUSEAU_MAROC } from "@/lib/date-maroc";
import { toWhatsAppPhone } from "@/lib/phone";
import { reservationRoadProgress, sortActiveByReturn } from "@/lib/reservation-road";
import { DEFAULT_DISPATCH_FILTERS, isLateDispatchDeparture, isLateDispatchReturn, matchesDispatchFilters, mobileReservationGroup, rentalProgress, reservationBalance, type MobileReservationGroup } from "@/lib/reservation-dispatch";
import {
  displaySecondDriverName,
  parseStoredSecondDriver,
  type ReservationSecondDriver,
} from "@/lib/second-driver";
import { useI18n , localizeApiError } from "@/lib/i18n";
import { AppIcon } from "@/components/shared/app-icon";
import { EmptyState } from "@/components/shared/empty-state";
import { Amount, TypeIcon } from "@/components/shared/semantic-colors";
import { PlateBadge } from "@/components/cockpit/ck-primitives";
import { Skeleton } from "@/components/ui/skeleton";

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
  /** Option « Deuxième conducteur » — null pour les anciennes réservations. */
  secondDriver?: ReservationSecondDriver | null;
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
    categoryId?: string;
    category: { id?: string; name: string; basePriceDay: number };
  };
  client: {
    id: string;
    firstName: string;
    lastName: string;
    companyName?: string | null;
    phone: string;
    cin?: string | null;
    passportNumber?: string | null;
    kycStatus?: string | null;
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
const VIEW_MODES = ["list", "calendar", "planning"] as const;
type ViewMode = (typeof VIEW_MODES)[number];

const STATUS_VISUALS: Record<string, {
  label: string;
  dot: string;
  calendar: string;
}> = {
  // Aplats = aplats canoniques (tokens `ck-*`) + `text-on-{famille}` ;
  // textes et lavis = tokens sémantiques (thème clair/sombre natif).
  // Le statut est rendu par le `StatusBadge` unique (phase 3), alimenté
  // par le mapping canonique `RESERVATION_STATUS`. Ces visuals servent
  // uniquement de classes statiques pour les barres, compteurs et légendes.
  pending: {
    label: "En attente",
    dot: "bg-ck-warning",
    calendar: "border-ck-warning-line bg-ck-warning-soft text-ck-warning hover:bg-ck-warning-soft",
  },
  confirmed: {
    label: "Confirmée",
    dot: "bg-ck-reserved",
    calendar: "border-ck-reserved-line bg-ck-reserved-soft text-ck-reserved hover:bg-ck-reserved-soft",
  },
  active: {
    label: "En cours",
    dot: "bg-ck-info",
    calendar: "border-ck-info-line bg-ck-info-soft text-ck-info hover:bg-ck-info-soft",
  },
  completed: {
    label: "Terminée",
    dot: "bg-ck-success",
    calendar: "border-ck-line/60 bg-ck-hover text-ck-ink hover:bg-ck-hover",
  },
  cancelled: {
    label: "Annulée",
    dot: "bg-ck-muted",
    calendar: "border-ck-line/60 bg-ck-hover text-ck-ink hover:bg-ck-hover",
  },
  no_show: {
    label: "Absent",
    dot: "bg-ck-danger",
    calendar: "border-ck-danger-line bg-ck-danger-soft text-ck-danger hover:bg-ck-danger-soft",
  },
};

const KPI_STATUS_KEYS = ["pending", "confirmed", "active", "completed"] as const;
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

function clientName(r: { client: Pick<Reservation["client"], "firstName" | "lastName" | "companyName"> }) {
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
  const { t } = useI18n();
  return (
    <TableHead className={className} aria-sort={active ? (direction === "asc" ? "ascending" : "descending") : "none"}>
      <button type="button" onClick={onClick} className="inline-flex items-center gap-1.5 text-start transition-[color,background-color,border-color] duration-[var(--ck-dur-2)] ease-[var(--ck-ease)] hover:text-ck-ink" aria-label={t("reservations.sort_by").replace("{label}", label)}>
        {label}
        <ArrowDownUp className={cn("size-3.5", active ? "text-ck-ink" : "text-ck-subtle", active && direction === "asc" && "rotate-180")} />
      </button>
    </TableHead>
  );
}

const dispatchLocale = { fr: "fr-MA-u-nu-latn", ar: "ar-MA-u-nu-latn" } as const;
const dispatchDates = Object.fromEntries(Object.entries(dispatchLocale).map(([lang, locale]) => [lang, {
  full: new Intl.DateTimeFormat(locale, { timeZone: FUSEAU_MAROC, day: "2-digit", month: "2-digit", year: "numeric" }),
  short: new Intl.DateTimeFormat(locale, { timeZone: FUSEAU_MAROC, day: "2-digit", month: "short" }),
}]));
const dispatchTimes = new Intl.DateTimeFormat("fr-MA-u-nu-latn", {
  timeZone: FUSEAU_MAROC, hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});

function dispatchDate(value: string, lang: "fr" | "ar", short = false) {
  const date = new Date(value);
  return Number.isFinite(+date) ? dispatchDates[lang][short ? "short" : "full"].format(date) : "—";
}

function dispatchTime(value: string) {
  const date = new Date(value);
  return Number.isFinite(+date) ? dispatchTimes.format(date) : "—";
}

function RentalPeriod({ reservation: r, now, progress = false }: { reservation: Reservation; now: Date; progress?: boolean }) {
  const { t, lang } = useI18n();
  const days = reservationDays(r);
  const day = progress ? rentalProgress(r, days, now) : null;
  const duration = lang === "ar"
    ? new Intl.NumberFormat(dispatchLocale.ar, { style: "unit", unit: "day", unitDisplay: "short" }).format(days)
    : t("reservations.days").replace("{count}", String(days));
  const dayLabel = day === null ? null : t("dispatch.reservations.progress").replace("{day}", formatNumber(day)).replace("{days}", formatNumber(days));
  return (
    <div className="rental-period">
      <time dateTime={r.startDate} aria-label={`${t("ui.depart")} : ${dispatchDate(r.startDate, lang)} ${dispatchTime(r.startDate)}`}>
        <bdi>{dispatchDate(r.startDate, lang)}</bdi><bdi>{dispatchTime(r.startDate)}</bdi>
      </time>
      <div className="rental-period-track">
        <span>{dayLabel ?? duration}</span>
        <div className="rental-period-line" aria-hidden="true">{day !== null && <i style={{ inlineSize: `${day / days * 100}%` }} />}</div>
      </div>
      <time dateTime={r.endDate} aria-label={`${t("ui.retour")} : ${dispatchDate(r.endDate, lang)} ${dispatchTime(r.endDate)}`}>
        <bdi>{dispatchDate(r.endDate, lang)}</bdi><bdi>{dispatchTime(r.endDate)}</bdi>
      </time>
    </div>
  );
}

function dispatchPhoneLabel(raw: string) {
  const normalized = toWhatsAppPhone(raw);
  if (!normalized?.match(/^212[67]\d{8}$/)) return raw;
  return `+212 ${normalized[3]} ${normalized.slice(4).match(/\d{2}/g)?.join(" ")}`;
}

function DispatchStatus({ reservation: r, now, mobileGroup }: { reservation: Reservation; now: Date; mobileGroup?: MobileReservationGroup }) {
  const { t, lang } = useI18n();
  const lateReturn = (mobileGroup === undefined || mobileGroup === "late") && isLateDispatchReturn(r, now);
  const lateDeparture = isLateDispatchDeparture(r, now) || (mobileGroup === "late" && r.status === "pending");
  const late = lateReturn || lateDeparture;
  const labels: Record<string, string> = {
    pending: "dispatch.reservations.to_confirm",
    confirmed: "reservations.segment.confirmed",
    active: "rstatus.active",
    completed: "rstatus.completed",
  };
  const futureActive = r.status === "active" && mobileGroup !== undefined && Date.parse(r.actualStartDate || r.startDate) > +now;
  const label = futureActive ? (lang === "ar" ? "مغادرة مجدولة" : "Départ prévu") : late ? t(lateReturn ? "dispatch.reservations.late" : "dispatch.reservations.late_departure") : labels[r.status] ? t(labels[r.status]) : RESERVATION_STATUS[r.status as keyof typeof RESERVATION_STATUS] ? t(`rstatus.${r.status}`) : r.status;
  return <span className="rental-dispatch-status" data-tone={late ? "late" : r.status}>
    {late ? <TriangleAlert aria-hidden="true" size={13} /> : <i aria-hidden="true" />}{label}
  </span>;
}

function DispatchAmount({ reservation: r }: { reservation: Reservation }) {
  const { t } = useI18n();
  const balance = reservationBalance(r.totalTTC, r.paidAmount);
  return <div className="rental-dispatch-amount">
    <strong><bdi>{formatMAD(r.totalTTC)}</bdi></strong><small> TTC</small>
    {!!balance && <span>{t("dispatch.reservations.balance")} <bdi>{formatMAD(balance)}</bdi></span>}
  </div>;
}

function ReservationDispatchMenu({ reservation: r, onOpen, onStatusChange, onEdit, showContact = true }: {
  reservation: Reservation;
  onOpen: () => void;
  onStatusChange: (r: Reservation, status: string) => void;
  onEdit?: () => void;
  showContact?: boolean;
}) {
  const { t, lang } = useI18n();
  const dial = toWhatsAppPhone(r.client.phone);
  return <DropdownMenu modal={false}>
    <DropdownMenuTrigger asChild>
      <Button type="button" variant={showContact ? "ghost" : "outline"} size="icon" className="rental-dispatch-menu-trigger"
        aria-label={t("reservations.more").replace("{reference}", `\u2068${r.reference}\u2069`)}>
        <MoreHorizontal aria-hidden="true" />
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end">
      <DropdownMenuItem onSelect={onOpen}><Eye /> {t("ui.voir_le_detail")}</DropdownMenuItem>
      {onEdit && <DropdownMenuItem onSelect={onEdit}><Pencil /> {t("common.edit")}</DropdownMenuItem>}
      {dial && showContact && <DropdownMenuItem asChild><a href={`tel:+${dial}`}><Phone /> {t("dispatch.reservations.call")}</a></DropdownMenuItem>}
      {dial && <DropdownMenuItem asChild><a href={`https://wa.me/${dial}`} target="_blank" rel="noopener noreferrer"><MessageCircle /> WhatsApp</a></DropdownMenuItem>}
      <DropdownMenuItem asChild><a href={`/api/reservations/${r.id}/contract?lang=${lang}`} target="_blank" rel="noopener noreferrer"><FileText /> {t("ui.telecharger_le_contrat_pdf")}</a></DropdownMenuItem>
      {r.status === "pending" && <>
        <DropdownMenuItem onSelect={() => onStatusChange(r, "confirmed")}><Check /> {t("ui.confirmer_la_reservation")}</DropdownMenuItem>
        <DropdownMenuItem variant="destructive" onSelect={() => onStatusChange(r, "cancelled")}><X /> {t("ui.refuser_la_reservation")}</DropdownMenuItem>
      </>}
    </DropdownMenuContent>
  </DropdownMenu>;
}

function ReservationTable({ reservations, loading, sortBy, onSort, onOpen, onStatusChange, onEdit, now }: {
  reservations: Reservation[];
  loading: boolean;
  sortBy: SortKey;
  onSort: (sort: SortKey) => void;
  onOpen: (r: Reservation) => void;
  onStatusChange: (r: Reservation, status: string) => void;
  onEdit: (r: Reservation) => void;
  now: Date;
}) {
  const { t, lang } = useI18n();
  const headings: { label: string; ascending: SortKey; descending: SortKey }[] = [
    { label: t("ui.reference"), ascending: "reference_asc", descending: "reference_desc" },
    { label: t("ui.statut"), ascending: "status_asc", descending: "status_desc" },
    { label: t("ui.client"), ascending: "client_asc", descending: "client_desc" },
    { label: t("ui.vehicule"), ascending: "vehicle_asc", descending: "vehicle_desc" },
    { label: t("ui.periode"), ascending: "start_asc", descending: "start_desc" },
    { label: t("ui.total_ttc"), ascending: "amount_asc", descending: "amount_desc" },
  ];
  if (loading) return <Card className="reservation-table hidden min-w-0 xl:block">{Array.from({ length: 8 }, (_, index) => <Skeleton key={index} className="h-16 rounded-none" />)}</Card>;
  return (
    <Card className="reservation-table rental-dispatch-table hidden min-w-0 xl:block">
      <Table stickyHeader className="min-w-[58rem] table-fixed" scrollRegionLabel={t("reservations.table")}>
        <colgroup>{[16, 12, 16, 18, 18, 12, 8].map((width, index) => <col key={index} style={{ width: `${width}%` }} />)}</colgroup>
        <TableHeader>
          <TableRow>{headings.map(({label, ascending, descending}) => <SortableHead key={ascending} label={label}
            active={sortBy === ascending || sortBy === descending} direction={sortBy === descending ? "desc" : "asc"}
            onClick={() => onSort(sortBy === ascending ? descending : ascending)} />)}
            <TableHead className="text-end">{t("ui.actions")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>{reservations.map(r => {
          const dial = toWhatsAppPhone(r.client.phone);
          const open = () => onOpen(r);
          return <TableRow key={r.id} className="rental-dispatch-row" onClick={open}>
            <TableCell>
              <button type="button" className="rental-dispatch-reference" onClick={event => { event.stopPropagation(); open(); }}
                aria-label={t("reservations.open").replace("{reference}", `\u2068${r.reference}\u2069`)}><bdi dir="ltr">{r.reference}</bdi></button>
              <small title={localizedCreatedAt(r.createdAt, lang)}>{dispatchDate(r.createdAt, lang)} · {localizedTimeAgo(r.createdAt, lang)}</small>
            </TableCell>
            <TableCell><button type="button" className="rental-dispatch-status-trigger" onClick={event => { event.stopPropagation(); open(); }}><DispatchStatus reservation={r} now={now} /></button></TableCell>
            <TableCell>
              <bdi className="font-semibold">{clientName(r)}</bdi>
              {r.client.phone && <small><bdi dir="ltr">{dispatchPhoneLabel(r.client.phone)}</bdi></small>}
              {r.client.kycStatus && CLIENT_KYC_STATUS[r.client.kycStatus as keyof typeof CLIENT_KYC_STATUS] && <small>{t("clients.kyc_label").replace("{status}", t(`clients.kyc.${r.client.kycStatus}`))}</small>}
            </TableCell>
            <TableCell>
              <div className="rental-table-vehicle">
                <div className="reservation-record-photo"><VehicleImage vehicle={r.vehicle} alt="" className="h-full w-full object-contain" /></div>
                <div className="min-w-0"><bdi className="font-semibold">{r.vehicle.brand} {r.vehicle.model}</bdi><PlateBadge plate={r.vehicle.plate} compact /></div>
              </div>
            </TableCell>
            <TableCell><RentalPeriod reservation={r} now={now} /></TableCell>
            <TableCell><DispatchAmount reservation={r} /></TableCell>
            <TableCell>
              <div className="rental-row-actions" onClick={event => event.stopPropagation()}>
                {dial && <Button asChild variant="ghost" size="icon"><a href={`tel:+${dial}`} aria-label={t("dispatch.reservations.call")}><Phone /></a></Button>}
                <ReservationDispatchMenu reservation={r} onOpen={open} onStatusChange={onStatusChange} onEdit={() => onEdit(r)} showContact={false} />
              </div>
            </TableCell>
          </TableRow>;
        })}</TableBody>
      </Table>
    </Card>
  );
}

function MobileReservationCard({ reservation: r, onOpen, onMovement, onStatusChange, onEdit, now, group, primary }: {
  reservation: Reservation;
  onOpen: () => void;
  onMovement: () => void;
  onStatusChange: (r: Reservation, status: string) => void;
  onEdit: () => void;
  now: Date;
  group: MobileReservationGroup;
  primary: boolean;
}) {
  const { t, lang } = useI18n();
  const dial = toWhatsAppPhone(r.client.phone);
  const year = dateDuJourMaroc(now).slice(0, 4);
  const dateLabel = (value: string) => {
    const date = new Date(value);
    return dispatchDate(value, lang, Number.isFinite(+date) && dateDuJourMaroc(date).slice(0, 4) === year);
  };
  const movement = r.status === "confirmed" ? "ui.depart"
    : r.status === "active" && Date.parse(r.actualStartDate || r.startDate) <= +now ? "ui.retour" : null;
  const progress = reservationRoadProgress(r, now);
  const late = group === "late";
  const finished = r.status === "completed";
  const upcoming = r.status === "confirmed" || r.status === "pending" || (r.status === "active" && Date.parse(r.startDate) > +now);
  const statusDate = finished ? (r.actualEndDate || r.endDate) : upcoming ? r.startDate : r.endDate;
  const formattedStatusDate = `${dateLabel(statusDate)} ${dispatchTime(statusDate)}`;
  const lateFrom = Date.parse(upcoming ? r.startDate : r.endDate);
  const lateHours = Number.isFinite(lateFrom) ? Math.max(1, Math.floor((+now - lateFrom) / 3_600_000)) : null;
  const lateDuration = lateHours === null ? "" : lateHours >= 24
    ? `${Math.floor(lateHours / 24)} ${lang === "ar" ? "يوم" : "j"}`
    : `${lateHours} h`;
  const targetDate = new Date(statusDate);
  const dayDifference = Number.isFinite(+targetDate)
    ? (Date.parse(`${dateDuJourMaroc(targetDate)}T00:00:00Z`) - Date.parse(`${dateDuJourMaroc(now)}T00:00:00Z`)) / 86_400_000
    : NaN;
  const relativeDate = dayDifference === 0 ? (lang === "ar" ? "اليوم" : "aujourd’hui")
    : dayDifference === 1 ? (lang === "ar" ? "غداً" : "demain") : dateLabel(statusDate);
  const roadLabel = late ? (lang === "ar" ? `متأخر ${lateDuration}`.trim() : lateDuration ? `En retard de ${lateDuration}` : "En retard")
    : finished ? (lang === "ar" ? `أُعيدت في ${formattedStatusDate}` : `Rendue le ${formattedStatusDate}`)
    : upcoming ? `${t("ui.depart")} ${relativeDate} ${dispatchTime(statusDate)}` : `${t("ui.retour")} ${relativeDate} ${dispatchTime(statusDate)}`;
  return <article className="reservation-mobile-card" data-road-state={late ? "late" : finished ? "completed" : "normal"}>
    <button type="button" className="rental-ticket-open" onClick={onOpen}
      aria-label={t("reservations.open").replace("{reference}", `⁨${r.reference}⁩`)} />
    <div className="rental-ticket-content">
      <div className="reservation-mobile-identity">
        <span className="reservation-record-photo"><VehicleImage vehicle={r.vehicle} alt="" className="h-full w-full object-cover" /></span>
        <div className="reservation-mobile-name"><strong className="reservation-mobile-vehicle"><bdi>{r.vehicle.brand} {r.vehicle.model}</bdi></strong></div>
        <PlateBadge plate={r.vehicle.plate} compact className="reservation-mobile-plate" />
        <div className="reservation-mobile-client"><strong><bdi>{clientName(r)}</bdi></strong><span aria-hidden="true"> · </span><bdi className="reservation-mobile-reference">{r.reference}</bdi></div>
      </div>
      {(r.status !== "active" || upcoming || late) && <DispatchStatus reservation={r} now={now} mobileGroup={group} />}
      <div className="reservation-mobile-road" aria-label={`${t("ui.depart")} : ${dateLabel(r.startDate)} ${dispatchTime(r.startDate)} ; ${roadLabel}`}>
        <div className="reservation-mobile-road-track" aria-hidden="true">
          {progress !== null && <>
            <span className="reservation-mobile-road-progress" style={{ width: `${progress * 100}%` }} />
            <svg className="reservation-mobile-road-car" style={{ left: `clamp(12px, ${progress * 100}%, calc(100% - 12px))` }} viewBox="0 0 36 18" fill="none">
              <path d="M2 11 8 9l6-6h10l6 6 4 2v4H2z" fill="currentColor"/><path d="m15 5-4 4h7V5zm5 0v4h7l-4-4z" fill="white"/><circle cx="9" cy="15" r="3" fill="#110D30" stroke="white" strokeWidth="1.5"/><circle cx="27" cy="15" r="3" fill="#110D30" stroke="white" strokeWidth="1.5"/>
            </svg>
          </>}
        </div>
        <div className="reservation-mobile-period">
          <time dateTime={r.startDate}><bdi>{dateLabel(r.startDate)} {dispatchTime(r.startDate)}</bdi></time>
          <time dateTime={statusDate}><bdi>{roadLabel}</bdi></time>
        </div>
      </div>
      <div className="rental-ticket-footer">
        <DispatchAmount reservation={r} />
        <div className="rental-ticket-actions">
          {dial && <Button asChild variant="outline" size="icon"><a href={`tel:+${dial}`} aria-label={t("dispatch.reservations.call")}><Phone /></a></Button>}
          <ReservationDispatchMenu reservation={r} onOpen={onOpen} onStatusChange={onStatusChange} onEdit={onEdit} showContact={false} />
          {movement && <Button type="button" variant="outline" data-primary={primary} onClick={onMovement}>{t(movement)}</Button>}
        </div>
      </div>
    </div>
  </article>;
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
  const { t: trUi, lang } = useI18n();
  const monthStart = new Date(month.getFullYear(), month.getMonth(), 1);
  const weekdayOffset = (monthStart.getDay() + 6) % 7;
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const weekCount = Math.ceil((weekdayOffset + daysInMonth) / 7);
  const gridStart = addDays(monthStart, -weekdayOffset);
  const days = Array.from({ length: weekCount * 7 }, (_, i) => addDays(gridStart, i));
  const weekdays = lang === "ar" ? days.slice(0, 7).map(day => day.toLocaleDateString("ar-MA-u-nu-latn", { weekday: "short" })) : ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
  const visible = reservations.filter((r) => r.status !== "cancelled" && r.status !== "no_show");

  return (
    <Card className="dispatch-reservation-calendar overflow-hidden rounded-xl">
      <CardHeader className="flex flex-row items-center justify-between gap-3 border-b border-ck-line px-5 py-4">
        <div>
          <CardTitle className="text-sm font-bold">{trUi("ui.calendrier_des_locations")}</CardTitle>
          <p className="mt-1 text-xs text-ck-muted">{trUi("ui.les_periodes_sont_colorees_selon_le_statut_de_reservation")}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" size="icon" aria-label={trUi("ui.mois_precedent")} onClick={() => onMonthChange(new Date(month.getFullYear(), month.getMonth() - 1, 1))}><ChevronLeft className="size-4 rtl:-scale-x-100" /></Button>
          <p className="min-w-36 text-center text-sm font-semibold text-ck-ink">{titleCase(month.toLocaleDateString(lang === "ar" ? "ar-MA-u-nu-latn" : "fr-FR", { month: "long", year: "numeric" }))}</p>
          <Button type="button" variant="outline" size="icon" aria-label={trUi("ui.mois_suivant")} onClick={() => onMonthChange(new Date(month.getFullYear(), month.getMonth() + 1, 1))}><ChevronRight className="size-4 rtl:-scale-x-100" /></Button>
        </div>
      </CardHeader>
      <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={trUi("ui.grille_du_calendrier")}>
        <div className="min-w-[42rem]">
      <div className="grid grid-cols-7 border-b border-ck-line bg-ck-sunken/80">
        {weekdays.map((weekday) => <div key={weekday} className="px-3 py-2.5 text-center text-ck-micro font-bold text-ck-muted">{weekday}</div>)}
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
            <div key={`${weekStart.toISOString()}-${weekIndex}`} className="relative border-b border-ck-line last:border-b-0" style={{ paddingBottom: `${Math.max(segments.length ? laneEnds.length * 29 : 12, 14)}px` }}>
              <div className="grid grid-cols-7">
                {weekDays.map((day) => {
                  const isCurrentMonth = day.getMonth() === month.getMonth();
                  const today = new Date();
                  const isToday = day.toDateString() === today.toDateString();
                  return (
                    <div key={day.toISOString()} className={cn("h-12 border-e border-ck-line px-2 py-1.5 last:border-e-0", !isCurrentMonth && "bg-ck-sunken/50")}>
                      <span className={cn("inline-flex size-7 items-center justify-center rounded-full text-xs font-medium", isToday ? "bg-ck-ink font-bold text-ck-on-ink" : isCurrentMonth ? "text-ck-ink" : "text-ck-subtle")}>{day.getDate()}</span>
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
                      className={cn("pointer-events-auto mx-0.5 flex min-w-0 items-center overflow-hidden rounded-md border px-2 text-start text-ck-meta font-semibold transition-[color,background-color,border-color] duration-[var(--ck-dur-2)] ease-[var(--ck-ease)]", visual.calendar)}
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
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-ck-line px-5 py-3">
        {KPI_STATUS_KEYS.map((status) => <span key={status} className="inline-flex items-center gap-2 text-xs text-ck-ink"><span className={cn("size-2 shrink-0 rounded-full", STATUS_VISUALS[status].dot)} />{trUi(`rstatus.${status}`)}</span>)}
      </div>
        </div>
      </div>
    </Card>
  );
}

export type PlanningReservation = Pick<Reservation, "id" | "reference" | "startDate" | "endDate" | "status"> & {
  vehicle: Pick<Reservation["vehicle"], "id" | "brand" | "model" | "updatedAt">;
  client: Pick<Reservation["client"], "firstName" | "lastName" | "companyName">;
};

export function PlanningWeekView<T extends PlanningReservation>({
  reservations,
  weekDate,
  onWeekChange,
  onOpen,
  titleId,
}: {
  reservations: T[];
  weekDate: Date;
  onWeekChange: (date: Date) => void;
  onOpen: (r: T) => void;
  titleId?: string;
}) {
  const { t: trUi, lang } = useI18n();
  const weekStart = startOfMondayWeek(weekDate);
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const rows = reservations
    .filter((r) => r.status !== "cancelled" && r.status !== "no_show" && localDate(r.startDate) <= days[6] && localDate(r.endDate) >= days[0])
    .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());
  const periodLabel = `${formatDate(days[0])} — ${formatDate(days[6])}`;

  return (
    <Card className="dispatch-reservation-calendar overflow-hidden rounded-xl">
      <CardHeader className="flex flex-row items-center justify-between gap-3 border-b border-ck-line px-5 py-4">
        <div>
          <CardTitle id={titleId} tabIndex={titleId ? -1 : undefined} className="text-sm font-bold">{trUi("ui.planning_de_flotte")}</CardTitle>
          <p className="mt-1 text-xs text-ck-muted">{trUi("ui.vue_hebdomadaire_chaque_ligne_represente_une_reservation")}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button type="button" variant="outline" size="icon" aria-label={trUi("ui.semaine_precedente")} onClick={() => onWeekChange(addDays(weekStart, -7))}><ChevronLeft className="size-4 rtl:-scale-x-100" /></Button>
          <p className="min-w-36 text-center text-sm font-semibold text-ck-ink"><bdi dir="ltr">{periodLabel}</bdi></p>
          <Button type="button" variant="outline" size="icon" aria-label={trUi("ui.semaine_suivante")} onClick={() => onWeekChange(addDays(weekStart, 7))}><ChevronRight className="size-4 rtl:-scale-x-100" /></Button>
          <Popover>
            <PopoverTrigger asChild><Button type="button" variant="outline" size="icon" aria-label={trUi("ui.choisir_une_date")}><CalendarDays className="size-4" /></Button></PopoverTrigger>
            <PopoverContent align="end" className="w-auto border-ck-line/60 bg-ck-surface p-2">
              <Calendar mode="single" selected={weekDate} onSelect={(date) => date && onWeekChange(date)} />
            </PopoverContent>
          </Popover>
        </div>
      </CardHeader>
      <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={trUi("ui.grille_du_planning")}>
        <div className="min-w-255">
          <div className="grid grid-cols-[220px_repeat(7,minmax(0,1fr))] border-b border-ck-line bg-ck-sunken/80">
            <div className="px-4 py-3 text-ck-micro font-bold text-ck-muted">{trUi("ui.vehicule_reservation")}</div>
            {days.map((day) => <div key={day.toISOString()} className="border-s border-ck-line px-2 py-2 text-center"><p className="text-ck-micro font-semibold text-ck-muted">{day.toLocaleDateString(lang === "ar" ? "ar-MA-u-nu-latn" : "fr-FR", { weekday: "short" })}</p><p className="mt-0.5 text-xs font-bold text-ck-ink">{day.getDate()} {day.toLocaleDateString(lang === "ar" ? "ar-MA-u-nu-latn" : "fr-FR", { month: "short" })}</p></div>)}
          </div>
          {rows.length ? rows.map((r) => {
            const start = Math.max(0, dateDiffInDays(days[0], localDate(r.startDate)));
            const end = Math.min(6, dateDiffInDays(days[0], localDate(r.endDate)));
            const span = Math.max(1, end - start + 1);
            const startRatio = start / 7;
            const spanRatio = span / 7;
            const visual = STATUS_VISUALS[r.status] || STATUS_VISUALS.completed;
            const statusLabel = STATUS_VISUALS[r.status] ? trUi(`rstatus.${r.status}`) : r.status;
            return (
              <div key={r.id} className="relative grid min-h-16 grid-cols-[220px_repeat(7,minmax(0,1fr))] border-b border-ck-line last:border-b-0">
                <div className="z-[1] flex min-w-0 items-center gap-2.5 bg-ck-surface px-3 py-2">
                  <div className="size-9 shrink-0 overflow-hidden rounded-md bg-ck-hover"><VehicleImage vehicle={r.vehicle} alt="" className="h-full w-full object-cover" /></div>
                  <div className="min-w-0"><p className="truncate text-xs font-semibold text-ck-ink">{r.vehicle.brand} {r.vehicle.model}</p><p className="truncate font-mono text-ck-meta text-ck-muted">{r.reference}</p><p className="truncate text-ck-meta text-ck-muted">{statusLabel}</p></div>
                </div>
                {days.map((day) => <div key={day.toISOString()} className="border-s border-ck-line bg-ck-surface" />)}
                <button
                  type="button"
                  onClick={() => onOpen(r)}
                  title={`${r.reference} · ${statusLabel} · ${formatDate(r.startDate)} — ${formatDate(r.endDate)}`}
                  aria-label={`${r.vehicle.brand} ${r.vehicle.model} · ${clientName(r)} · ${statusLabel} · ${r.reference} · ${formatDate(r.startDate)} — ${formatDate(r.endDate)}`}
                  className={cn("absolute top-1/2 z-[2] flex h-8 -translate-y-1/2 items-center gap-2 overflow-hidden rounded-lg border px-2.5 text-start text-ck-micro font-semibold shadow-ck-1 ", visual.calendar)}
                  style={{
                    insetInlineStart: `calc(${(startRatio * 100).toFixed(4)}% + ${(220 * (1 - startRatio)).toFixed(2)}px)`,
                    width: `calc(${(spanRatio * 100).toFixed(4)}% - ${(220 * spanRatio + 8).toFixed(2)}px)`,
                  }}
                >
                  <span className={cn("size-1.5 shrink-0 rounded-full", visual.dot)} />
                  <span className="truncate">{r.vehicle.brand} {r.vehicle.model} · {clientName(r)}</span>
                </button>
              </div>
            );
          }) : (
            <div className="px-5 py-14 text-center text-sm text-ck-muted">{trUi("ui.aucune_location_planifiee_sur_cette_semaine")}</div>
          )}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-5 border-t border-ck-line px-5 py-3">
        {KPI_STATUS_KEYS.map((status) => <span key={status} className="inline-flex items-center gap-2 text-xs text-ck-ink"><span className={cn("size-2 shrink-0 rounded-full", STATUS_VISUALS[status].dot)} />{trUi(`rstatus.${status}`)}</span>)}
      </div>
    </Card>
  );
}

function ReservationEmptyState({ onReset, hasFilters }: { onReset: () => void; hasFilters: boolean }) {
  const { t: trUi } = useI18n();
  // `EmptyState` unifié (phase 3) : bordure en pointillés, icône 16 px,
  // même titre / description / action qu'avant.
  return (
    <EmptyState
      icon="search"
      title={trUi("ui.aucune_reservation_trouvee")}
      description={trUi("ui.modifiez_vos_filtres_ou_votre_recherche_pour_afficher_les_re")}
      action={hasFilters ? <Button type="button" variant="outline" className="h-11" onClick={onReset}>{trUi("ui.effacer_les_filtres")}</Button> : undefined}
    />
  );
}

export function ReservationsView({
  initialSearch,
  initialReservationId,
  onOpenInvoice,
  createForVehicle,
  onCreateForVehicleHandled,
  createFormIntent,
  onCreateFormIntentHandled,
  canCheckAvailability = false,
  canDelete = false,
}: {
  initialReservationId?: string;
  onOpenInvoice?: (id: string) => void;
  initialSearch?: { query: string; nonce: number };
  canCheckAvailability?: boolean;
  canDelete?: boolean;
  createForVehicle?: { vehicleId: string; nonce: number; dates?: AvailabilityDates } | null;
  onCreateForVehicleHandled?: () => void;
  /**
   * Ouverture directe du formulaire de création, demandée depuis n'importe
   * quelle section (bouton « + » de la barre de navigation mobile). Appliquée
   * une seule fois par `nonce`, comme `createForVehicle`.
   */
  createFormIntent?: { nonce: number } | null;
  onCreateFormIntentHandled?: () => void;
} = {}) {
  const { t: trUi , lang } = useI18n();
  const [allReservations, setAllReservations] = useState<Reservation[]>([]);
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [clients, setClients] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  useNavigationReady(!loading);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [advanced, setAdvanced] = useState(DEFAULT_DISPATCH_FILTERS);
  const [sortBy, setSortBy] = useState<SortKey>("end_asc");
  const [search, setSearch] = useInitialSearch(initialSearch);
  const [selected, setSelected] = useState<Reservation | null>(null);
  const [focusMovement, setFocusMovement] = useState(false);
  const [mobileFilter, setMobileFilter] = useState<MobileReservationGroup | "all" | "pending">("all");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Reservation | null>(null);
  const [formVehicleId, setFormVehicleId] = useState("");
  const [formDates, setFormDates] = useState<AvailabilityDates>();
  const [handledVehicleNonce, setHandledVehicleNonce] = useState<number | null>(null);
  const [handledFormNonce, setHandledFormNonce] = useState<number | null>(null);
  const acknowledgedVehicleNonce = useRef<number | null>(null);
  const acknowledgedFormNonce = useRef<number | null>(null);
  const createButtonRef = useRef<HTMLButtonElement>(null);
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
    const timer = window.setTimeout(() => { void loadData(); }, 0);
    return () => window.clearTimeout(timer);
  }, [loadData]);

  if (createForVehicle && handledVehicleNonce !== createForVehicle.nonce) {
    setHandledVehicleNonce(createForVehicle.nonce);
    setEditing(null);
    setFormVehicleId(createForVehicle.vehicleId);
    setFormDates(createForVehicle.dates);
    setShowForm(true);
  }

  useEffect(() => {
    if (!createForVehicle || handledVehicleNonce !== createForVehicle.nonce || acknowledgedVehicleNonce.current === createForVehicle.nonce) return;
    acknowledgedVehicleNonce.current = createForVehicle.nonce;
    onCreateForVehicleHandled?.();
  }, [createForVehicle, handledVehicleNonce, onCreateForVehicleHandled]);

  // Demande d'ouverture du formulaire vide (bouton « + » mobile) : même
  // chemin que le bouton desktop « Nouvelle réservation » → `openForm()`.
  if (createFormIntent && handledFormNonce !== createFormIntent.nonce) {
    setHandledFormNonce(createFormIntent.nonce);
    setEditing(null);
    setFormVehicleId("");
    setFormDates(undefined);
    setShowForm(true);
  }

  useEffect(() => {
    if (!createFormIntent || handledFormNonce !== createFormIntent.nonce || acknowledgedFormNonce.current === createFormIntent.nonce) return;
    acknowledgedFormNonce.current = createFormIntent.nonce;
    onCreateFormIntentHandled?.();
  }, [createFormIntent, handledFormNonce, onCreateFormIntentHandled]);

  const openedReservationId = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (!initialReservationId || loading || loadError || openedReservationId.current === initialReservationId) return;
    const frame = requestAnimationFrame(() => {
      openedReservationId.current = initialReservationId;
      const match = allReservations.find(reservation => reservation.id === initialReservationId);
      if (match) setSelected(match);
      else toast.error(trUi("reservations.not_available"));
    });
    return () => cancelAnimationFrame(frame);
  }, [initialReservationId, loading, loadError, allReservations]);

  const [clock, setClock] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setClock(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  const now = new Date(clock);
  const lateFilterInstant = statusFilter === "late" ? +now : 0;
  const categories = useMemo(() => Array.from(new Map(allReservations.flatMap(r => {
    const id = r.vehicle.categoryId ?? r.vehicle.category.id;
    return id ? [[id, r.vehicle.category.name] as const] : [];
  }))), [allReservations]);
  const reservations = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase("fr-FR");
    const filterTime = new Date(lateFilterInstant);
    const filtered = allReservations.filter((r) => {
      const matchesStatus = statusFilter === "late" ? isLateDispatchReturn(r, filterTime) || isLateDispatchDeparture(r, filterTime)
        : statusFilter === "all" || r.status === statusFilter;
      if (!matchesStatus || !matchesDispatchFilters(r, advanced)) return false;
      if (!normalizedSearch) return true;
      return [
        [r.client.firstName, r.client.lastName].filter(Boolean).join(" "),
        [r.vehicle.brand, r.vehicle.model].join(" "),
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
  }, [allReservations, search, sortBy, statusFilter, advanced, lateFilterInstant]);

  const statusCounts = useMemo(() => {
    const counts: Record<(typeof KPI_STATUS_KEYS)[number], number> = { pending: 0, confirmed: 0, active: 0, completed: 0 };
    allReservations.forEach((r) => {
      if (KPI_STATUS_KEYS.includes(r.status as (typeof KPI_STATUS_KEYS)[number])) counts[r.status as (typeof KPI_STATUS_KEYS)[number]] += 1;
    });
    return counts;
  }, [allReservations]);
  const newCount = allReservations.filter((r) => isFreshReservation(r.createdAt)).length;
  const totalRevenue = allReservations.reduce((sum, r) => sum + (r.status === "cancelled" ? 0 : Number(r.totalTTC) || 0), 0);

  const handleDelete = async (id: string) => {
    if (!confirm(trUi("reservations.confirm_delete"))) return;
    const response = await fetch(`/api/reservations/${id}`, { method: "DELETE" });
    if (response.ok) {
      toast.success(trUi("reservations.deleted"));
      setSelected(null);
      await loadData();
      emitCountersRefresh();
    } else {
      const error = await response.json().catch(() => ({}));
      toast.error(localizeApiError(error.error, lang) || trUi("action.http_delete").replace("{status}", String(response.status)));
    }
  };

  const handleStatusChange = async (r: Reservation, newStatus: string) => {
    if (newStatus === "cancelled" && r.status === "pending" && !confirm(trUi("reservations.confirm_reject"))) return;
    const response = await fetch(`/api/reservations/${r.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus }),
    });
    if (response.ok) {
      toast.success(newStatus === "confirmed" ? trUi("reservations.confirmed") : newStatus === "cancelled" ? trUi("reservations.rejected") : trUi("reservations.updated"));
      const updated = await response.json();
      setSelected((current) => current?.id === r.id ? updated : current);
      await loadData();
      emitCountersRefresh();
    } else {
      const error = await response.json().catch(() => ({}));
      toast.error(localizeApiError(error.error, lang) || trUi("reservations.update_error"));
    }
  };

  const clearFilters = () => {
    setSearch("");
    setMobileFilter("all");
    setStatusFilter("all");
    setSortBy("end_asc");
    setAdvanced(DEFAULT_DISPATCH_FILTERS);
  };

  const openForm = (reservation: Reservation | null = null, vehicleId = "") => {
    setEditing(reservation);
    setFormVehicleId(vehicleId || reservation?.vehicleId || "");
    setFormDates(undefined);
    setShowForm(true);
  };

  const activeAdvanced = Number(Boolean(advanced.from || advanced.to)) + Number(Boolean(advanced.category)) + Number(advanced.unpaid);
  const hasFilters = statusFilter !== "all" || search.trim().length > 0 || activeAdvanced > 0;
  const overdueCount = allReservations.filter(r => isLateDispatchReturn(r, now)).length;
  const missedCount = allReservations.filter(r => isLateDispatchDeparture(r, now)).length;
  const showTotals = (!loading && !loadError) || allReservations.length > 0;
  const filteredStatusLabel = statusFilter === "all" ? "" : statusFilter === "late" ? trUi("dispatch.reservations.late") : RESERVATION_STATUS[statusFilter as keyof typeof RESERVATION_STATUS] ? trUi(`rstatus.${statusFilter}`) : statusFilter;
  const headerActions = <Button ref={createButtonRef} type="button" variant="brand" onClick={() => openForm()} aria-label={trUi("dash.new_reservation")}>
    <Plus /> <span className="lg:hidden">{trUi("workspace.new_reservation")}</span><span className="hidden lg:inline">{trUi("dash.new_reservation")}</span>
  </Button>;
  const filterCount = Number(statusFilter !== "all") + Number(sortBy !== "end_asc") + activeAdvanced;

  const groups = [
    { key: "late", label: lang === "ar" ? "متأخرة" : "En retard", icon: Clock3 },
    { key: "today", label: lang === "ar" ? "اليوم" : "Aujourd’hui", icon: CalendarDays },
    { key: "active", label: trUi("rstatus.active"), icon: CarFront },
    { key: "upcoming", label: trUi("reservations.segment.confirmed"), icon: CalendarRange },
    { key: "history", label: trUi("ui.historique"), icon: FileText },
  ] as const;
  const grouped = { late: [], today: [], active: [], upcoming: [], history: [] } as Record<MobileReservationGroup, Reservation[]>;
  for (const r of reservations) grouped[mobileReservationGroup(r, now)].push(r);
  // Default mobile ordering follows the closest return while keeping explicit user sorts.
  const displayGroups = { ...grouped, today: [...grouped.today], active: [...grouped.active] };
  if (sortBy === "end_asc") {
    displayGroups.active.push(...displayGroups.today.filter(r => r.status === "active"));
    displayGroups.today = displayGroups.today.filter(r => r.status !== "active");
    displayGroups.active = sortActiveByReturn(displayGroups.active);
  }
  const visibleReservations = mobileFilter === "all" ? reservations
    : mobileFilter === "pending" ? reservations.filter(r => r.status === "pending") : grouped[mobileFilter];
  const activeReturns = visibleReservations.filter(r => r.status === "active" && Date.parse(r.startDate) <= +now && Number.isFinite(Date.parse(r.endDate)));
  const nearestActive = activeReturns.sort((a, b) => {
    const aEnd = Date.parse(a.endDate), bEnd = Date.parse(b.endDate);
    if ((aEnd >= +now) !== (bEnd >= +now)) return aEnd >= +now ? -1 : 1;
    return aEnd >= +now ? aEnd - bEnd : bEnd - aEnd;
  })[0]?.id;
  const pendingCount = reservations.filter(r => r.status === "pending").length;
  const showHistoryByDefault = reservations.length === grouped.history.length;
  const openMobileRecord = (r: Reservation, movement = false) => {
    setFocusMovement(movement);
    setSelected(r);
  };

  return (
    <PageShell className="workspace-register workspace-reservations min-h-full pb-8 text-ck-ink lg:pb-3"
      header={<WorkspacePageHeader title={trUi("search.group.reservations")} category={trUi("workspace.category.reservations")}
        count={showTotals ? trUi(allReservations.length === 1 ? "workspace.record_one" : "workspace.record_many").replace("{count}", formatNumber(allReservations.length)) : undefined}
        actions={headerActions} className="reservation-desktop-header" />}
    >
      <WorkspaceMetricStrip label={trUi("ui.indicateurs_des_reservations")} busy={loading} items={[
        ...(["all", "active", "confirmed", "pending", "completed"] as const).map(key => ({
          id: key,
          label: trUi(`reservations.segment.${key}`),
          value: showTotals ? formatNumber(key === "all" ? allReservations.length : statusCounts[key]) : "—",
          tone: key === "active" ? "success" as const : key === "confirmed" ? "info" as const : key === "pending" && statusCounts.pending ? "warning" as const : "neutral" as const,
          note: key === "active" && overdueCount > 0 ? <span className="rental-metric-alert">{trUi("dispatch.reservations.late_count").replace("{count}", formatNumber(overdueCount))}</span> : undefined,
          selected: statusFilter === key,
          onSelect: () => setStatusFilter(key),
          description: key === "all" && showTotals ? trUi(newCount === 1 ? "reservations.new_count_one" : "reservations.new_count").replace("{count}", String(newCount)) : undefined,
        })),
        ...(overdueCount + missedCount > 0 ? [{
          id: "late", label: trUi("dispatch.reservations.late"), value: formatNumber(overdueCount + missedCount),
          tone: "danger" as const, selected: statusFilter === "late", onSelect: () => setStatusFilter("late"),
        }] : []),
        { id: "ttc", label: trUi("ui.ttc_hors_annulations"), value: showTotals ? formatMAD(totalRevenue) : "—" },
      ]} />

      <Sheet open={filtersOpen} onOpenChange={setFiltersOpen}>
        <Tabs dir={lang === "ar" ? "rtl" : "ltr"} value={viewMode} onValueChange={(value) => setViewMode(value as ViewMode)} className="grid min-w-0 gap-2">
          <WorkspaceCommandBar className="reservation-mobile-command" label={trUi("ui.commandes_du_registre")}>
            <div className="reservation-mobile-title">
              <h1>{trUi("search.group.reservations")}</h1>
              {showTotals && <p>{trUi(allReservations.length === 1 ? "workspace.record_one" : "workspace.record_many").replace("{count}", formatNumber(allReservations.length))} · <bdi>{formatMAD(totalRevenue)} TTC</bdi></p>}
            </div>
            <WorkspaceSearch value={search} onChange={value => { setSearch(value); setMobileFilter("all"); }} label={trUi("ui.rechercher_une_reservation")}
              placeholder={trUi("workspace.search.reservations")} clearLabel={trUi("workspace.clear_search")} />
            <SheetTrigger asChild>
              <Button type="button" variant="outline" className="workspace-filter-trigger workspace-reservation-filter"
                aria-label={trUi("ui.ouvrir_les_filtres")} title={filterCount ? `${trUi("ui.filtres")} : ${filterCount}` : undefined}>
                <SlidersHorizontal /> <span className="workspace-filter-label">{trUi("ui.filtres")}</span>
                {filterCount > 0 && <span className="workspace-filter-count">{formatNumber(filterCount)}</span>}
              </Button>
            </SheetTrigger>
            <div className="workspace-view-switch workspace-reservation-views">
                <TabsList aria-label={trUi("ui.affichage_des_reservations")} className="h-auto min-h-10">
                  <TabsTrigger value="list" aria-label={trUi("ui.liste")} className="h-8 px-3 text-xs"><List className="size-3.5" /><span>{trUi("ui.liste")}</span></TabsTrigger>
                  <TabsTrigger value="calendar" aria-label={trUi("nav.calendar")} className="h-8 px-3 text-xs"><CalendarDays className="size-3.5" /><span>{trUi("nav.calendar")}</span></TabsTrigger>
                  <TabsTrigger value="planning" aria-label={trUi("ui.planning")} className="h-8 px-3 text-xs"><CalendarRange className="size-3.5" /><span>{trUi("ui.planning")}</span></TabsTrigger>
                </TabsList>
            </div>
          </WorkspaceCommandBar>
            <div className={cn("workspace-result-note", !hasFilters && sortBy === "end_asc" && "sr-only")}>
              <p role="status">{loading ? trUi("reservations.loading") : loadError ? (allReservations.length ? trUi("reservations.last_result") : trUi("reservations.unavailable")) :
                `${trUi(reservations.length === 1 ? "reservations.results_one" : "reservations.results").replace("{count}", String(reservations.length))}${hasFilters ? trUi("reservations.of_total").replace("{total}", String(allReservations.length)) : ""}${filteredStatusLabel ? ` · ${filteredStatusLabel}` : ""}`}</p>
              {(hasFilters || sortBy !== "end_asc") &&
                <Button type="button" variant="ghost" size="sm" onClick={clearFilters}>{trUi("ui.reinitialiser")}</Button>}
            </div>

          {loadError && allReservations.length > 0 && (
            <div role="alert" className="flex flex-wrap items-center gap-3 rounded-xl border border-ck-line bg-ck-surface px-4 py-3 text-ck-ink">
              <TypeIcon type="alert" />
              <span className="min-w-0 flex-1 text-sm">{trUi("reservations.load_error")}</span>
              <Button type="button" variant="outline" className="h-11" onClick={() => void loadData()}>{trUi("ui.reessayer")}</Button>
            </div>
          )}

          {VIEW_MODES.map((mode) => (
            <TabsContent key={mode} value={mode} className="min-w-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
              {loading && allReservations.length === 0 ? (
                <>
                  {mode === "list" ? (
                    <ReservationTable reservations={[]} loading sortBy={sortBy} onSort={setSortBy} onOpen={setSelected} onStatusChange={handleStatusChange} onEdit={openForm} now={now} />
                  ) : (
                    <Skeleton className="hidden h-96 rounded-xl xl:block" />
                  )}
                  <div className="space-y-5 xl:hidden">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-75 rounded-xl" />)}</div>
                </>
              ) : loadError && allReservations.length === 0 ? (
                <div role="alert">
                  <EmptyState
                    icon="alert"
                    title={trUi("reservations.load_error_title")}
                    description={trUi("reservations.check_connection")}
                    action={<Button type="button" className="h-11" onClick={() => void loadData()}>{trUi("ui.reessayer")}</Button>}
                  />
                </div>
              ) : reservations.length === 0 ? (
                <ReservationEmptyState onReset={clearFilters} hasFilters={hasFilters} />
              ) : (
                <>
                  {mode === "list" && (
                    <>
                      <ReservationTable reservations={reservations} loading={loading} sortBy={sortBy} onSort={setSortBy} onOpen={setSelected} onStatusChange={handleStatusChange} onEdit={openForm} now={now} />
                      <div className="reservation-mobile-groups xl:hidden">
                        <div className="reservation-mobile-chips" role="group" aria-label={trUi("ui.indicateurs_des_reservations")}>
                          {([{ key: "all", label: lang === "ar" ? "الكل" : "Tout", count: reservations.length },
                            ...groups.map(group => ({ ...group, count: grouped[group.key].length })),
                            { key: "pending", label: lang === "ar" ? "للمعالجة" : "À traiter", count: pendingCount },
                          ] as const).filter(chip => chip.key === "all" || chip.count > 0).map(chip =>
                            <button type="button" key={chip.key} data-group={chip.key} aria-pressed={mobileFilter === chip.key}
                              onClick={() => setMobileFilter(chip.key)}>{chip.label} <bdi>{formatNumber(chip.count)}</bdi></button>
                          )}
                        </div>
                        {groups.map(({ key, label, icon: Icon }) => {
                          const displayRows = mobileFilter === "all" ? displayGroups[key] : grouped[key];
                          const selectedRows = mobileFilter === "pending" ? grouped[key].filter(r => r.status === "pending")
                            : mobileFilter === key || mobileFilter === "all" ? displayRows : [];
                          const rows = sortBy === "end_asc" ? sortActiveByReturn(selectedRows) : selectedRows;
                          if (!rows.length) return null;
                          const cards = <div className="reservation-card-list grid gap-2 md:grid-cols-2">
                            {rows.map(r => <MobileReservationCard key={r.id} reservation={r} onOpen={() => openMobileRecord(r)}
                              onMovement={() => openMobileRecord(r, true)} onStatusChange={handleStatusChange} onEdit={() => openForm(r)} now={now} group={key} primary={r.id === nearestActive} />)}
                          </div>;
                          if (key === "history" && mobileFilter === "all" && !showHistoryByDefault) return <details key={key} className="reservation-mobile-history">
                            <summary>{label} <bdi>{formatNumber(rows.length)}</bdi></summary>{cards}
                          </details>;
                          return <section key={key} className="reservation-status-group" aria-labelledby={`reservation-group-${key}`}>
                            <div className="reservation-mobile-group-heading" data-group={key}>
                              <h2 id={`reservation-group-${key}`}><span><Icon size={16} aria-hidden="true" /></span>{label}</h2>
                              <bdi>{formatNumber(rows.length)}</bdi>
                            </div>
                            {cards}
                          </section>;
                        })}
                        {mobileFilter !== "all" && (mobileFilter === "pending" ? pendingCount === 0 : grouped[mobileFilter].length === 0) &&
                          <ReservationEmptyState hasFilters onReset={() => setMobileFilter("all")} />}
                      </div>
                    </>
                  )}
                  {mode === "calendar" && <CalendarMonthView reservations={reservations} month={calendarMonth} onMonthChange={setCalendarMonth} onOpen={setSelected} />}
                  {mode === "planning" && <PlanningWeekView reservations={reservations} weekDate={planningWeek} onWeekChange={setPlanningWeek} onOpen={setSelected} />}
                </>
              )}
            </TabsContent>
          ))}
        </Tabs>

        <SheetContent side="bottom" className="workspace-filter-drawer reservation-filter-sheet max-h-[88dvh] rounded-t-2xl border-t border-ck-line/60 bg-ck-surface p-0">
          <SheetHeader className="border-b border-ck-line px-5 py-4 text-start">
            <SheetTitle className="text-sm font-bold text-ck-ink">{trUi("ui.filtres_des_reservations")}</SheetTitle>
            <SheetDescription className="text-xs text-ck-muted">{trUi("ui.affinez_la_liste_par_statut_et_par_ordre_d_affichage")}</SheetDescription>
          </SheetHeader>
          <div className="space-y-4 overflow-y-auto px-4 py-4">
            <div className="space-y-2">
              <Label className="text-xs font-semibold text-ck-ink">{trUi("ui.statut")}</Label>
              <Select value={statusFilter} onValueChange={value => { setStatusFilter(value); setMobileFilter("all"); }}>
                <SelectTrigger aria-label={trUi("ui.statut")} className="h-11 w-full border-ck-line/60 bg-ck-surface"><SelectValue placeholder={trUi("ui.tous_les_statuts")} /></SelectTrigger>
                <SelectContent><SelectItem value="all">{trUi("ui.tous_les_statuts")}</SelectItem><SelectItem value="late">{trUi("dispatch.reservations.late")}</SelectItem>{Object.keys(RESERVATION_STATUS).map((key) => <SelectItem key={key} value={key}>{trUi(`rstatus.${key}`)}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="text-xs font-semibold text-ck-ink">{trUi("ui.trier_par")}</Label>
              <Select value={sortBy} onValueChange={(value) => setSortBy(value as SortKey)}>
                <SelectTrigger aria-label={trUi("ui.trier_par")} className="h-11 w-full border-ck-line/60 bg-ck-surface"><SelectValue /></SelectTrigger>
                <SelectContent>{Object.keys(SORT_OPTIONS).map((key) => <SelectItem key={key} value={key}>{trUi(`reservations.sort.${key}`)}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <fieldset className="rental-filter-dates">
              <legend>{trUi("dispatch.reservations.period_overlap")}</legend>
              <label>{trUi("dispatch.reservations.from")}<Input type="date" value={advanced.from} onChange={event => setAdvanced({ ...advanced, from: event.target.value })} /></label>
              <label>{trUi("dispatch.reservations.to")}<Input type="date" value={advanced.to} min={advanced.from || undefined} onChange={event => setAdvanced({ ...advanced, to: event.target.value })} /></label>
            </fieldset>
            <label className="rental-native-filter">{trUi("dispatch.reservations.category")}
              <select value={advanced.category} onChange={event => setAdvanced({ ...advanced, category: event.target.value })}>
                <option value="">{trUi("ui.toutes_categories")}</option>
                {categories.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
              </select>
            </label>
            <label className="rental-unpaid-filter">
              <input type="checkbox" checked={advanced.unpaid} onChange={event => setAdvanced({ ...advanced, unpaid: event.target.checked })} />
              {trUi("dispatch.reservations.unpaid")}
            </label>
          </div>
          <SheetFooter className="border-t border-ck-line bg-ck-surface px-5 py-4">
            <div className="grid grid-cols-2 gap-2">
              <Button type="button" variant="outline" className="h-11" onClick={clearFilters}>{trUi("ui.effacer")}</Button>
              <Button type="button" className="h-11" variant="brand" onClick={() => setFiltersOpen(false)}>{trUi("ui.afficher")} {reservations.length} {trUi(reservations.length > 1 ? "reservations.result_many" : "reservations.result_one")}</Button>
            </div>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {showForm && (
        <ReservationFormDialog
          reservation={editing}
          canCheckAvailability={canCheckAvailability}
          initialVehicleId={formVehicleId}
          initialDates={formDates}
          vehicles={vehicles}
          clients={clients}
          restoreFocus={createButtonRef}
          onClose={() => setShowForm(false)}
          onSaved={() => { setShowForm(false); void loadData(); emitCountersRefresh(); }}
        />
      )}

      {selected && (
        <ReservationDetailDialog
          key={`${selected.id}-${selected.updatedAt || selected.createdAt}`}
          reservation={selected}
          focusMovement={focusMovement}
          onClose={() => { setSelected(null); setFocusMovement(false); }}
          onEdit={() => { setEditing(selected); setSelected(null); setShowForm(true); }}
          onDelete={canDelete && ["pending", "cancelled"].includes(selected.status) ? () => handleDelete(selected.id) : undefined}
          onStatusChange={(status) => handleStatusChange(selected, status)}
          onOpenInvoice={onOpenInvoice}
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
  const { t: trUi, lang } = useI18n();
  const steps = [
    { key: "pending", label: "En attente" },
    { key: "confirmed", label: "Confirmée" },
    { key: "active", label: "En cours" },
    { key: "completed", label: "Terminée" },
  ];
  const currentIndex = steps.findIndex((step) => step.key === status);
  const cancelled = status === "cancelled" || status === "no_show";

  if (cancelled) {
    return <div className="flex items-center gap-2 rounded-xl border border-ck-line/60 bg-ck-sunken px-4 py-3 text-xs font-semibold text-ck-ink"><CircleX className="size-4 text-ck-muted" />{trUi("ui.reservation")} {lang === "fr" ? (STATUS_VISUALS[status]?.label.toLocaleLowerCase("fr-FR") || "clôturée") : trUi(`rstatus.${status}`)}</div>;
  }

  return (
    <div className="rounded-xl border border-ck-line/60 bg-ck-surface px-4 py-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <p className="text-xs font-bold text-ck-ink">{trUi("ui.suivi_de_la_reservation")}</p>
        <span className="text-ck-meta font-medium text-ck-muted">{trUi("ui.etape")} {Math.max(1, currentIndex + 1)} {trUi("ui.sur_4")}</span>
      </div>
      <div className="grid grid-cols-4 gap-1">
        {steps.map((step, index) => {
          const done = index < currentIndex || status === "completed";
          const current = index === currentIndex;
          return (
            <div key={step.key} className="relative flex min-w-0 flex-col items-center gap-2 text-center">
              {index < steps.length - 1 && <span className={cn("absolute start-1/2 top-3 h-0.5 w-full", index < currentIndex ? "bg-ck-success-solid" : "bg-ck-hover")} />}
              <span className={cn("relative z-[1] flex size-6 items-center justify-center rounded-full border-2 bg-ck-surface", done ? "border-ck-success-solid bg-ck-success-solid text-ck-on-success" : current ? "border-ck-warning-solid text-ck-warning" : "border-ck-line/60 text-ck-subtle")}>
                {done ? <Check className="size-3.5" /> : <span className={cn("size-1.5 rounded-full", current ? "bg-ck-warning-solid" : "bg-ck-hover")} />}
              </span>
              <span className={cn("max-w-full whitespace-normal break-words text-center text-xs leading-tight font-semibold", current ? "text-ck-ink" : done ? "text-success" : "text-ck-muted")}>{trUi(`rstatus.${step.key}`)}</span>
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
  onOpenInvoice,
  onUpdated,
  focusMovement,
}: {
  reservation: Reservation;
  onClose: () => void;
  onEdit: () => void;
  onDelete?: () => void;
  onStatusChange: (status: string) => void;
  onOpenInvoice?: (id: string) => void;
  onUpdated?: () => void;
  focusMovement?: boolean;
}) {
  const { t: trUi, lang } = useI18n();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const movementRef = useRef<HTMLButtonElement>(null);
  const [r, setR] = useState<Reservation>(initialReservation);
  const [departureReminder, setDepartureReminder] = useState<boolean | null>(null);
  const departureNotice = departureReminder === false ? null : (
    <p className="mb-2 flex items-start gap-2 rounded-lg border border-border p-2 text-sm">
      <AppIcon name="warning" tone="warning" size="sm" className="mt-0.5 shrink-0" />
      {departureReminder
        ? lang === "ar" ? "تحقق من تصريح السائق قبل تسليم المركبة." : "Vérifiez la déclaration du conducteur avant la remise du véhicule."
        : lang === "ar" ? "لم يتم التحقق من حالة التصريح." : "Statut de la déclaration non vérifié."}
    </p>
  );
  const [inspections, setInspections] = useState<any[]>([]);
  const [showInspectionForm, setShowInspectionForm] = useState<null | "checkout" | "checkin">(null);
  const [showSignDialog, setShowSignDialog] = useState(false);
  const [sendingLink, setSendingLink] = useState(false);
  const [openingInvoice, setOpeningInvoice] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const { t } = useI18n();
  // Lecture défensive : les réservations antérieures n'ont pas ce champ
  // (null) et les données importées à la main peuvent être partielles.
  const secondDriver = parseStoredSecondDriver(r.secondDriver);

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
  const dial = toWhatsAppPhone(r.client.phone);
  const locations = parseBookingOptions(r.options);
  const balance = reservationBalance(r.totalTTC, r.paidAmount);
  const canCheckout = !checkout && ["confirmed", "active"].includes(r.status);
  const canCheckin = !checkin && r.status === "active";

  const handleInspectionSaved = () => {
    setShowInspectionForm(null);
    setReloadKey((k) => k + 1);
    // Recharger la réservation (statut peut avoir changé)
    refreshReservation();
  };

  const openInvoice = async () => {
    if (!onOpenInvoice || openingInvoice) return;
    setOpeningInvoice(true);
    try {
      const res = await fetch("/api/invoices/from-reservation", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reservationId: r.id }),
      });
      if (!res.ok) throw new Error();
      const invoice = await res.json();
      onOpenInvoice(invoice.id);
      emitCountersRefresh();
    } catch {
      toast.error(trUi("message.erreur_lors_de_la_creation_de_la_facture"));
    } finally {
      setOpeningInvoice(false);
    }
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
        toast.success(trUi("message.lien_de_signature_envoye_au_client_par_email"));
      } else {
        toast.error(localizeApiError(data?.error, lang) || trUi("message.echec_de_l_envoi_du_lien"));
      }
    } catch {
      toast.error(trUi("message.impossible_d_envoyer_le_lien_de_signature"));
    } finally {
      setSendingLink(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent layout="sections" className="reservation-dispatch-drawer" data-reservation-detail=""
        onOpenAutoFocus={event => { event.preventDefault(); if (focusMovement && movementRef.current) movementRef.current.focus(); else headingRef.current?.focus({ preventScroll: true }); }}>
        <DialogHeader className="border-b border-ck-line px-5 py-4 pe-12 text-start">
          <div className="flex min-w-0 items-start justify-between gap-3">
            <div className="min-w-0">
              <span className="rental-drawer-kicker">{trUi("ui.reservation")}</span>
              <DialogTitle ref={headingRef} tabIndex={-1}><bdi dir="ltr">{r.reference}</bdi></DialogTitle>
              <DialogDescription>{localizedCreatedAt(r.createdAt, lang)}</DialogDescription>
            </div>
            <DispatchStatus reservation={r} now={new Date()} />
          </div>
        </DialogHeader>

        <DialogBody className="rental-drawer-body space-y-4" tabIndex={0} role="region" aria-label={trUi("dispatch.reservations.details")}>
          <section className="rental-drawer-vehicle">
            <div className="rental-drawer-photo">
              <VehicleImage vehicle={r.vehicle} alt={`${r.vehicle.brand} ${r.vehicle.model}`} className="h-full w-full object-contain" fallback={<CarFront className="size-12 text-ck-muted" />} />
            </div>
            <div className="rental-drawer-identity">
              <div><h3><bdi>{r.vehicle.brand} {r.vehicle.model}</bdi></h3><PlateBadge plate={r.vehicle.plate} compact /></div>
              <span>{r.vehicle.year} · {fuelLabel(r.vehicle.fuelType)}</span>
            </div>
            {(r.startMileage != null || r.endMileage != null || checkout || checkin) && <dl className="rental-drawer-readings">
              {r.startMileage != null && <div><dt>{trUi("dispatch.reservations.km_out")}</dt><dd>{formatNumber(r.startMileage)} km</dd></div>}
              {r.endMileage != null && <div><dt>{trUi("dispatch.reservations.km_in")}</dt><dd>{formatNumber(r.endMileage)} km</dd></div>}
              {checkout && <div><dt>{trUi("dispatch.reservations.fuel_out")}</dt><dd>{checkout.fuelLevel}/8</dd></div>}
              {checkin && <div><dt>{trUi("dispatch.reservations.fuel_in")}</dt><dd>{checkin.fuelLevel}/8</dd></div>}
            </dl>}
          </section>

          <div className="rental-drawer-facts">
            <section className="rental-drawer-fact">
              <h3>{trUi("ui.client")}</h3>
              <p className="font-semibold"><bdi>{clientName(r)}</bdi></p>
              {dial && <a href={`tel:+${dial}`}><Phone size={14} /><bdi dir="ltr">{dispatchPhoneLabel(r.client.phone)}</bdi></a>}
              {dial && <a href={`https://wa.me/${dial}`} target="_blank" rel="noopener noreferrer"><MessageCircle size={14} /> WhatsApp</a>}
              {r.client.email && <a href={`mailto:${r.client.email}`}><Mail size={14} /><bdi>{r.client.email}</bdi></a>}
              {r.client.cin && <p>{trUi("ui.cin_f8d647")} <bdi>{r.client.cin}</bdi></p>}
              {r.client.passportNumber && <p>{trUi("ui.passeport")} <bdi>{r.client.passportNumber}</bdi></p>}
              {r.client.kycStatus && CLIENT_KYC_STATUS[r.client.kycStatus as keyof typeof CLIENT_KYC_STATUS] && <p>{trUi("clients.kyc_label").replace("{status}", trUi(`clients.kyc.${r.client.kycStatus}`))}</p>}
            </section>
            <section className="rental-drawer-fact">
              <h3>{trUi("ui.periode_de_location")}</h3>
              <RentalPeriod reservation={r} now={new Date()} progress />
              {locations?.pickupLocation && <p>{trUi("ui.prise_en_charge")} <bdi>{locations.pickupLocation}</bdi></p>}
              {locations?.dropoffLocation && <p>{trUi("ui.retour")} <bdi>{locations.dropoffLocation}</bdi></p>}
            </section>
            {secondDriver && (
              <Card className="rounded-xl border-ck-line/60 p-4 shadow-none sm:col-span-2">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-2 text-ck-micro font-bold text-ck-muted">
                    <UserRound className="size-3.5" /> {t("reservation.second_driver.title")}
                  </div>
                  <span className="rounded-full bg-ck-hover px-2 py-0.5 text-ck-meta font-semibold text-ck-ink">
                    {t("reservation.second_driver.free")}
                  </span>
                </div>
                <p className="mt-2 truncate text-sm font-bold text-ck-ink">{displaySecondDriverName(secondDriver)}</p>
                <div className="mt-1.5 grid gap-1 text-xs text-ck-ink sm:grid-cols-2">
                  <p className="flex items-center gap-1.5 text-ck-ink">
                    <span className="text-ck-muted">{t("reservation.second_driver.id")} ·</span>
                    <span className="font-mono text-ck-micro">{secondDriver.idNumber || "—"}</span>
                  </p>
                  <p className="flex items-center gap-1.5 text-ck-ink">
                    <span className="text-ck-muted">{t("reservation.second_driver.license")} ·</span>
                    <span className="font-mono text-ck-micro">{secondDriver.licenseNumber || "—"}</span>
                  </p>
                  {secondDriver.phone && (
                    <a href={`tel:${secondDriver.phone}`} title={t("reservation.second_driver.phone")} className="flex items-center gap-1.5 text-xs text-ck-ink hover:text-ck-ink sm:col-span-2">
                      <Phone className="size-3.5" /> {secondDriver.phone}
                    </a>
                  )}
                </div>
              </Card>
            )}
          </div>

        <ReservationStatusTimeline status={r.status} />

        {/* Pricing */}
        <Card className="rental-drawer-finance">
          <CardContent className="space-y-2 p-4">
            <h3>{trUi("dispatch.reservations.financial")}</h3>
            <div className="flex justify-between text-sm">
              <span className="h-meta">{trUi("ui.tarif_journalier_ttc")}</span>
              <Amount variant="muted" className="text-sm">{formatMAD(r.dailyPriceHT)}</Amount>
            </div>
            <div className="flex justify-between text-sm">
              <span className="h-meta">{trUi("reservations.subtotal")} ({lang === "ar" ? new Intl.NumberFormat("ar-MA-u-nu-latn", { style: "unit", unit: "day", unitDisplay: "long" }).format(r.days) : `${r.days} jours`})</span>
              <Amount variant="muted" className="text-sm">{formatMAD(r.subtotalHT)}</Amount>
            </div>
            {r.tvaAmount > 0 && (
            <div className="flex justify-between text-sm">
              <span className="h-meta flex items-center gap-1">
                <AppIcon name="tax" size="sm" /> {trUi("reservations.vat")}
              </span>
              <Amount variant="muted" className="text-sm">{formatMAD(r.tvaAmount)}</Amount>
            </div>
            )}
            <div className="pt-2.5 flex items-baseline justify-between gap-3">
              <span className="h-eyebrow">{trUi("ui.total_ttc")}</span>
              <Amount variant="neutral" className="text-[length:var(--type-h3)] leading-8">{formatMAD(r.totalTTC)}</Amount>
            </div>
            {r.tvaAmount <= 0 && r.totalTTC > 0 && (
              <p className="text-ck-meta text-ck-muted">{trUi("ui.tva_20_incluse")}</p>
            )}
            <div className="flex justify-between rounded-md bg-teal-tint px-2 py-1 text-xs">
              {/* Caution retenue (pas encaissée) : sarcelle teal. */}
              <span className="h-meta text-teal">{trUi("ui.caution")}</span>
              <Amount variant="neutral" className="text-teal">{formatMAD(r.depositAmount)}</Amount>
            </div>
            {typeof r.paidAmount === "number" && Number.isFinite(r.paidAmount) && (
              <>
                <div className="flex justify-between gap-2 text-xs">
                  <span className="h-meta">{trUi("ui.paye")}</span>
                  <Amount variant={r.paidAmount > 0 ? "positive" : "neutral"}>{formatMAD(r.paidAmount)}</Amount>
                </div>
                {Number.isFinite(r.totalTTC) && <div className="flex justify-between gap-2 text-xs">
                  <span className="h-meta">{trUi("ui.reste_a_payer")}</span>
                  <Amount variant={r.totalTTC > r.paidAmount ? "negative" : "neutral"}>{formatMAD(Math.max(0, r.totalTTC - r.paidAmount))}</Amount>
                </div>}
              </>
            )}
            {!!balance && onOpenInvoice && <Button type="button" variant="outline" size="sm" disabled={openingInvoice} onClick={openInvoice}>
              <AppIcon name="receipt" size="sm" /> {trUi("dispatch.reservations.billing")}
            </Button>}
          </CardContent>
        </Card>

        {/* Notes */}
        {(r.checkoutNotes || r.checkinNotes || r.options) && (
          <div className="space-y-2">
            {r.options && (() => {
              const opts = parseBookingOptions(r.options);
              return (
                <div className="rounded-lg p-3 bg-ck-surface">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-ck-muted">
                    <AppIcon name="document" size="sm" /> {trUi("ui.options")}
                  </p>
                  {opts.labels.length > 0 ? (
                    <ul className="mt-1 space-y-0.5 text-sm">
                      {opts.options.length > 0
                        ? opts.options.map((o, i) => (
                            <li key={i} className="flex justify-between gap-3">
                              <span>{o.label}</span>
                              <span className="text-ck-muted">
                                {o.pricePerDayHT ? `${o.pricePerDayHT} MAD/j` : ""}
                                {o.totalHT ? ` · ${o.totalHT} MAD HT` : ""}
                              </span>
                            </li>
                          ))
                        : opts.labels.map((l, i) => <li key={i}>{l}</li>)}
                    </ul>
                  ) : (
                    <p className="mt-1 text-sm text-ck-muted">{trUi("ui.aucune_option")}</p>
                  )}

                  {/* Lieux transmis par le site public (encodés dans options) */}
                  {(opts.pickupLocation || opts.dropoffLocation) && (
                    <div className="mt-2 space-y-0.5 pt-2 text-sm">
                      {opts.pickupLocation && (
                        <p><span className="text-ck-muted">{trUi("ui.prise_en_charge")}</span> {opts.pickupLocation}</p>
                      )}
                      {opts.dropoffLocation && (
                        <p><span className="text-ck-muted">{trUi("ui.restitution")}</span> {opts.dropoffLocation}</p>
                      )}
                    </div>
                  )}

                  {opts.optionsHT !== null && opts.optionsHT > 0 && (
                    <p className="mt-2 text-xs text-ck-muted">
                      {trUi("ui.options_b95e49")} {opts.optionsHT} MAD HT
                      {opts.source === "website" ? ` · ${trUi("reservations.website_source")}` : ""}
                    </p>
                  )}
                </div>
              );
            })()}
            {r.checkoutNotes && (
              <div className="rounded-lg p-3 bg-ck-surface">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-ck-muted">
                  <AppIcon name="document" size="sm" /> {trUi("ui.etat_des_lieux_de_depart")}
                </p>
                <p className="mt-1 text-sm">{r.checkoutNotes}</p>
              </div>
            )}
            {r.checkinNotes && (
              <div className="rounded-lg p-3 bg-ck-surface">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-ck-muted">
                  <AppIcon name="document" size="sm" /> {trUi("ui.etat_des_lieux_de_retour")}
                </p>
                <p className="mt-1 text-sm">{r.checkinNotes}</p>
              </div>
            )}
          </div>
        )}

        {/* Section États des lieux */}
        <div className="rounded-lg p-4 bg-ck-sunken/20">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-semibold">
              <AppIcon name="checklist-done" tone="neutral" size="sm" /> {trUi("ui.etats_des_lieux")}
            </h3>
            <span className="text-xs text-ck-muted">
              {inspections.length}/2 {trUi("reservations.completed_inspections")}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {/* État des lieux de départ */}
            <div className={cn(
              "rounded-md p-3 bg-ck-surface",
              checkout ? "bg-success-soft" : ""
            )}>
              <div className="flex items-center justify-between">
                <p className="flex items-center gap-1.5 text-xs font-semibold">
                  <AppIcon name="document" size="sm" /> {trUi("ui.depart_retrait")}
                </p>
                {checkout ? (
                  <AppIcon name="success" tone="success" size="sm" />
                ) : (
                  <AppIcon name="clock" tone="neutral" size="sm" />
                )}
              </div>
              {checkout ? (
                <div className="mt-2 space-y-1 text-xs">
                  <p className="text-ck-muted">
                    {formatDate(checkout.inspectedAt)} · {checkout.inspectedBy}
                  </p>
                  <p>{trUi("ui.kilometrage_5f8c09")} <span className="font-medium">{formatNumber(checkout.mileage)} {trUi("ui.km")}</span></p>
                  <p>{trUi("ui.carburant_6176ea")} <span className="font-medium">{checkout.fuelLevel}/8</span></p>
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <Button
                      size="sm"
                      variant="outline"
                      className="gap-1"
                      onClick={() => window.open(`/api/reservations/${r.id}/inspection-pdf?inspectionId=${checkout.id}&lang=${lang}`, "_blank", "noopener,noreferrer")}
                    >
                      <AppIcon name="document" size="sm" /> {trUi("reservations.inspection_pdf")}
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="mt-2">
                  {canCheckout && departureNotice}
                  <Button
                    size="sm"
                    variant={canCheckout ? "ink" : "ghost"}
                    disabled={!canCheckout}
                    className="gap-1.5 w-full text-xs"
                    onClick={() => setShowInspectionForm("checkout")}
                  >
                    <AppIcon name="add" size="sm" /> {trUi("ui.faire_l_etat_des_lieux_de_depart")}
                  </Button>
                  {!canCheckout && (
                    <p className="mt-1 text-ck-meta text-ck-muted">{trUi("ui.disponible_apres_confirmation")}</p>
                  )}
                </div>
              )}
            </div>

            {/* État des lieux de retour */}
            <div className={cn(
              "rounded-md p-3 bg-ck-surface",
              checkin ? "bg-success-soft" : ""
            )}>
              <div className="flex items-center justify-between">
                <p className="flex items-center gap-1.5 text-xs font-semibold">
                  <AppIcon name="document" size="sm" /> {trUi("ui.retour_restitution")}
                </p>
                {checkin ? (
                  <AppIcon name="success" tone="success" size="sm" />
                ) : (
                  <AppIcon name="clock" tone="neutral" size="sm" />
                )}
              </div>
              {checkin ? (
                <div className="mt-2 space-y-1 text-xs">
                  <p className="text-ck-muted">
                    {formatDate(checkin.inspectedAt)} · {checkin.inspectedBy}
                  </p>
                  <p>{trUi("ui.kilometrage_5f8c09")} <span className="font-medium">{formatNumber(checkin.mileage)} {trUi("ui.km")}</span></p>
                  <p>{trUi("ui.carburant_6176ea")} <span className="font-medium">{checkin.fuelLevel}/8</span></p>
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <Button
                      size="sm"
                      variant="outline"
                      className="gap-1"
                      onClick={() => window.open(`/api/reservations/${r.id}/inspection-pdf?inspectionId=${checkin.id}&lang=${lang}`, "_blank", "noopener,noreferrer")}
                    >
                      <AppIcon name="document" size="sm" /> {trUi("reservations.inspection_pdf")}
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
                    <AppIcon name="add" size="sm" /> {trUi("ui.faire_l_etat_des_lieux_de_retour")}
                  </Button>
                  {!canCheckin && (
                    <p className="mt-1 text-ck-meta text-ck-muted">{trUi("ui.disponible_quand_la_location_est_active")}</p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Actions secondaires ; les décisions principales restent dans le pied fixe du tiroir. */}
        <section className="rental-drawer-documents">
          <h3>{trUi("dispatch.reservations.documents")}</h3>
          <div className="flex flex-wrap gap-2">
          {r.status === "confirmed" && (
            <Button type="button" size="sm" variant="outline" onClick={() => {
              if (confirm(lang === "ar" ? "إلغاء هذا الحجز؟" : "Annuler cette réservation ?")) onStatusChange("cancelled");
            }}>{lang === "ar" ? "إلغاء الحجز" : "Annuler la réservation"}</Button>
          )}
          {/* Contrat PDF */}
          <Button
            size="sm"
            variant="outline"
            className="gap-1.5 text-brand hover:bg-brand-soft"
            onClick={() => window.open(`/api/reservations/${r.id}/contract?lang=${lang}`, "_blank")}
          >
            <AppIcon name="document" size="sm" /> {trUi("ui.contrat_pdf")}
          </Button>
          {/* Signature électronique du contrat (badge basé sur signedAt, qui
              est dans le payload ; clientSignature est omise globalement) */}
          <Button
            size="sm"
            variant={r.signedAt ? "outline" : "brand"}
            className={cn(
              "gap-1.5",
              r.signedAt
                ? "text-success hover:bg-success-soft"
                : ""
            )}
            onClick={() => setShowSignDialog(true)}
          >
            {r.signedAt ? (
              <>
                <AppIcon name="success" size="sm" /> {trUi("ui.signe")}
              </>
            ) : (
              <>
                <AppIcon name="signature" size="sm" /> {trUi("ui.faire_signer")}
              </>
            )}
          </Button>
          {/* Envoyer le lien de signature au client (site public) */}
          <Button
            size="sm"
            variant="outline"
            className="gap-1.5 text-ck-info hover:bg-ck-info-soft"
            onClick={handleSendSignLink}
            disabled={sendingLink}
          >
            {sendingLink ? (
              <>
                <AppIcon name="loading" size="sm" className="animate-spin" /> {trUi("ui.envoi_en_cours")}
              </>
            ) : (
              <>
                <AppIcon name="send" size="sm" /> {trUi("ui.envoyer_le_lien")}
              </>
            )}
          </Button>
          {/* Envoyer le lien de signature par WhatsApp + copier le lien
              (lien généré côté serveur ; masqué si contrat déjà signé) */}
          <WhatsAppSignatureActions
            reservationId={r.id}
            clientFirstName={r.client.firstName}
            clientPhone={r.client.phone}
            secondDriver={secondDriver}
            signedAt={r.signedAt}
          />
          {onOpenInvoice && !balance && r.status !== "completed" && (
            <Button size="sm" variant="outline" disabled={openingInvoice} onClick={openInvoice}>
              <AppIcon name="receipt" size="sm" /> {lang === "ar" ? "إنشاء أو فتح الفاتورة" : "Créer ou ouvrir la facture"}
            </Button>
          )}
          {/* Reçu de caution (prise) */}
          {r.depositAmount > 0 && (
            <Button
              size="sm"
              variant="outline"
              className="gap-1.5 text-ck-warning hover:bg-ck-warning-soft"
              onClick={() => window.open(`/api/reservations/${r.id}/deposit-receipt?action=take&lang=${lang}`, "_blank", "noopener,noreferrer")}
            >
              <AppIcon name="security" size="sm" /> {trUi("reservations.deposit_receipt_take")}
            </Button>
          )}
          {/* Reçu de caution (restitution) */}
          {r.depositAmount > 0 && (r.status === "completed" || r.status === "active") && (
            <Button
              size="sm"
              variant="outline"
              className="gap-1.5 text-ck-info hover:bg-ck-info-soft"
              onClick={() => window.open(`/api/reservations/${r.id}/deposit-receipt?action=return&lang=${lang}`, "_blank", "noopener,noreferrer")}
            >
              <AppIcon name="security" size="sm" /> {trUi("reservations.deposit_receipt_return")}
            </Button>
          )}
          </div>
        </section>

        {/* Déclaration préalable Tasrih-Saeq (saisie manuelle sur le portail) */}
        <div className="mt-4 rounded-xl p-4 bg-ck-surface">
          <TasrihPreDeclarationPanel key={`${r.id}:${r.startDate}:${r.endDate}:${r.status}`} reservationId={r.id} onDepartureReminder={setDepartureReminder} />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-ck-line pt-3">
          {onDelete && <Button variant="destructive-outline" size="sm" className="gap-1.5" onClick={onDelete}>
            <AppIcon name="delete" size="sm" /> {trUi("common.delete")}
          </Button>}
          <Button variant="outline" size="sm" className="gap-1.5" onClick={onEdit}>
            <AppIcon name="edit" size="sm" /> {trUi("ui.modifier_la_reservation")}
          </Button>
        </div>
      </DialogBody>
      <DialogFooter className="block">
        {r.status === "confirmed" && departureNotice}
        {r.status === "pending" ? (
          <div className="grid grid-cols-1 sm:grid-cols-[0.8fr_1.5fr] gap-2">
            <Button type="button" variant="destructive-outline" className="h-11 gap-1.5" onClick={() => onStatusChange("cancelled")}><X className="size-4" />{trUi("common.cancel")}</Button>
            <Button type="button" className="min-h-11 whitespace-normal gap-1.5 bg-ck-success-solid font-semibold text-ck-on-success hover:bg-ck-success-solid" onClick={() => onStatusChange("confirmed")}><Check className="size-4" />{trUi("ui.confirmer_la_reservation")}</Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <Button type="button" variant="outline" className="h-11" onClick={onClose}>{trUi("common.close")}</Button>
            {r.status === "confirmed" ? (
              <Button ref={movementRef} type="button" className="h-11 gap-1.5 bg-info-solid text-on-info hover:bg-info-solid" onClick={() => canCheckout ? setShowInspectionForm("checkout") : onStatusChange("active")}><Check className="size-4" />{lang === "ar" ? "تسجيل تسليم المفاتيح" : "Enregistrer la remise des clés"}</Button>
            ) : r.status === "active" ? (
              <Button ref={movementRef} type="button" className="h-11 gap-1.5 bg-ck-success-solid text-ck-on-success hover:bg-ck-success-solid" onClick={() => canCheckin ? setShowInspectionForm("checkin") : onStatusChange("completed")}><Check className="size-4" />{lang === "ar" ? "تسجيل الإرجاع" : "Enregistrer le retour"}</Button>
            ) : r.status === "completed" && onOpenInvoice ? (
              <Button type="button" className="min-h-11 gap-1.5" variant="brand" disabled={openingInvoice} onClick={openInvoice}>
                <AppIcon name="receipt" size="sm" /> {lang === "ar" ? "إنشاء أو فتح الفاتورة" : "Créer ou ouvrir la facture"}
              </Button>
            ) : (
              <Button type="button" className="h-11 gap-1.5" variant="brand" onClick={onEdit}><Pencil className="size-4" />{trUi("common.edit")}</Button>
            )}
          </div>
        )}
      </DialogFooter>
      </DialogContent>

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
          departureNotice={departureNotice}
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
          secondDriver={secondDriver}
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
    </Dialog>
  );
}

function ReservationFormDialog({
  reservation,
  initialVehicleId,
  canCheckAvailability,
  initialDates,
  vehicles,
  clients,
  restoreFocus,
  onClose,
  onSaved,
}: {
  reservation: Reservation | null;
  initialVehicleId?: string;
  canCheckAvailability: boolean;
  initialDates?: AvailabilityDates;
  vehicles: any[];
  clients: any[];
  restoreFocus: RefObject<HTMLButtonElement | null>;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { t: trUi, lang } = useI18n();
  const titleRef = useRef<HTMLHeadingElement>(null);
  const [clientId, setClientId] = useState(reservation?.clientId || "");
  const [clientQuery, setClientQuery] = useState("");
  const clientNeedle = clientQuery.trim().toLocaleLowerCase(lang);
  const matchingClients = clients.filter(c => !clientNeedle ||
    [c.companyName, `${c.firstName ?? ""} ${c.lastName ?? ""}`, c.phone, c.cin].some(value => value?.toLocaleLowerCase(lang).includes(clientNeedle)));
  const selectedClient = clients.find(c => c.id === clientId);
  const clientOptions = selectedClient && !matchingClients.some(c => c.id === clientId) ? [selectedClient, ...matchingClients] : matchingClients;
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const [paymentStatus, setPaymentStatus] = useState(reservation?.paymentStatus || "unpaid");
  const [partialPaidAmount, setPartialPaidAmount] = useState(reservation?.paidAmount ? String(reservation.paidAmount) : "");
  const [vehicleId, setVehicleId] = useState(reservation?.vehicleId || initialVehicleId || "");
  // Sans dates sélectionnées, les deux champs partent du MÊME relevé de l'horloge de Casablanca, effectué
  // une seule fois à l'ouverture du dialog (`useState` paresseux). Ce
  // composant n'est pas rendu côté serveur (monté sur clic) : aucune valeur
  // figée au build ni divergence d'hydratation possible. Rien ne les réécrit
  // ensuite — une date corrigée par l'agent reste celle qu'il a saisie, et une
  // réservation existante revient telle quelle (voir `@/lib/reservation-dates`).
  const [dates, setDates] = useState(() => !reservation && initialDates ? datesDepuisDisponibilite(initialDates) : champsDatesReservation(reservation));
  const startDate = dates.depart;
  const endDate = dates.retour;
  const majDate = (champ: "depart" | "retour") => (e: React.ChangeEvent<HTMLInputElement>) =>
    setDates((actuelles) => ({ ...actuelles, [champ]: e.target.value }));
  const isEdit = !!reservation;
  // Départ déjà passé : un simple signalement, jamais un blocage ni un
  // `min` — une prise en charge convenue par téléphone se régularise après.
  const departPasse = isEdit ? null : alerteDepartDejaPasse(startDate);

  const availabilityFrom = startDate.slice(0, 10);
  const availabilityTo = endDate.slice(0, 10);
  const checkWindow = !isEdit && canCheckAvailability && !!vehicleId && endDate > startDate &&
    !!parseAvailabilityWindow({ from: availabilityFrom, to: availabilityTo }, dateDuJourMaroc());
  const availabilityKey = checkWindow ? `${availabilityFrom}/${availabilityTo}` : "";
  const [availability, setAvailability] = useState<{ key: string; result: AvailabilityResult | null } | null>(null);
  useEffect(() => {
    if (!availabilityKey) return;
    const controller = new AbortController();
    const run = window.setTimeout(async () => {
      try {
        const params = new URLSearchParams({ from: availabilityFrom, to: availabilityTo });
        const response = await fetch(`/api/calendar/availability?${params}`, { signal: controller.signal, cache: "no-store" });
        const result = response.ok ? await response.json() as AvailabilityResult : null;
        if (!controller.signal.aborted) setAvailability({ key: availabilityKey, result });
      } catch {
        if (!controller.signal.aborted) setAvailability({ key: availabilityKey, result: null });
      }
    }, 220);
    return () => { window.clearTimeout(run); controller.abort(); };
  }, [availabilityKey, availabilityFrom, availabilityTo]);

  const availabilityMessage = !availabilityKey ? null : availability?.key !== availabilityKey
    ? "dispatch.reservations.checking"
    : !availability.result ? "dispatch.reservations.check_unavailable"
    : availability.result.available.some(vehicle => vehicle.id === vehicleId)
      ? "dispatch.reservations.planning_available"
      : "dispatch.reservations.planning_review";

  const preview = (() => {
    if (!vehicleId || !startDate || !endDate) return null;
    const s = new Date(startDate);
    const e = new Date(endDate);
    if (isNaN(s.getTime()) || isNaN(e.getTime()) || e <= s) return null;
    const days = Math.max(1, Math.ceil((e.getTime() - s.getTime()) / (1000 * 60 * 60 * 24)));
    const vehicle = vehicles.find((v) => v.id === vehicleId);
    if (!vehicle) return null;
    const rates = effectiveVehicleRates(vehicle);
    const dailyPriceHT = dailyRateForDuration(rates, days);
    const { total } = computeBookingPrice(dailyPriceHT, days);
    const depositAmount = suggestedDeposit(dailyPriceHT);
    return { dailyPriceHT, days, subtotalHT: total, tvaAmount: 0, totalTTC: total, depositAmount };
  })();

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (savingRef.current) return;
    savingRef.current = true;
    setSaving(true);
    try {
      const formData = new FormData(e.currentTarget);
      const data: Record<string, unknown> = Object.fromEntries(formData.entries());
      if (data.confirmPayment === "true") data.confirmPayment = true;
      if (reservation?.updatedAt) data.expectedUpdatedAt = reservation.updatedAt;
      const url = isEdit ? `/api/reservations/${reservation!.id}` : "/api/reservations";
      const method = isEdit ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (res.ok) {
        toast.success(isEdit ? trUi("reservations.saved_edit") : trUi("reservations.saved_create"));
        onSaved();
      } else {
        const err = await res.json();
        toast.error(localizeApiError(err.error, lang) || trUi("reservations.save_error"));
      }
    } catch {
      toast.error(lang === "fr"
        ? "Impossible de confirmer l’enregistrement. Vérifiez le dossier avant de réessayer."
        : "تعذر تأكيد الحفظ. تحقق من الملف قبل إعادة المحاولة.");
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(o) => { if (!o && !savingRef.current) onClose(); }}>
      <DialogContent layout="sections" className="max-w-4xl" data-reservation-form="" showCloseButton={!saving}
        onOpenAutoFocus={event => { event.preventDefault(); titleRef.current?.focus(); }}
        onEscapeKeyDown={event => { if (savingRef.current) event.preventDefault(); }}
        onPointerDownOutside={event => { if (savingRef.current) event.preventDefault(); }}
        onCloseAutoFocus={event => {
          if (!isEdit && restoreFocus.current) {
            event.preventDefault();
            restoreFocus.current.focus({ preventScroll: true });
          }
        }}>
        <DialogHeader>
          <DialogTitle ref={titleRef} tabIndex={-1}>{isEdit ? trUi("ui.modifier_la_reservation") : trUi("dash.new_reservation")}</DialogTitle>
          <DialogDescription>
            {trUi("ui.les_tarifs_sont_ttc_tva_20_incluse_le_tarif_degressif_est_ca")}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} data-dialog-form="">
          <DialogBody>
          <div className="form-with-summary">
          <div className="form-with-summary-main">
          {/* Véhicule + Client */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <FormSection icon="vehicle" title={lang === "ar" ? "المركبة" : "Véhicule"}>
            <div className="space-y-1.5">
              <Label htmlFor="vehicleId">{trUi("ui.vehicule_a16214")}</Label>
              <Select name="vehicleId" value={vehicleId} onValueChange={setVehicleId} disabled={isEdit}>
                <SelectTrigger id="vehicleId" className="w-full"><SelectValue placeholder={trUi("ui.selectionner")} /></SelectTrigger>
                <SelectContent>
                  {vehicles.map((v) => (
                    <SelectItem key={v.id} value={v.id}>
                      {v.brand} {v.model} · {v.plate} ({v.category.name})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {isEdit ? <p className="rental-form-note">{trUi("dispatch.reservations.vehicle_fixed")}</p> : availabilityMessage && (
                <p role="status" className="rental-form-note">{trUi(availabilityMessage)}</p>
              )}
            </div>
          </FormSection>
            <FormSection icon="client" title={lang === "ar" ? "العميل" : "Client"}>
            <div className="space-y-1.5">
              <Label htmlFor="clientId">{trUi("reservations.client_required")}</Label>
              <Input id="reservation-client-search" type="search" value={clientQuery} onChange={event => setClientQuery(event.target.value)}
                aria-label={trUi("dispatch.reservations.search_client")} placeholder={trUi("dispatch.reservations.search_client")} />
              <Select name="clientId" value={clientId} onValueChange={setClientId}>
                <SelectTrigger id="clientId" className="w-full"><SelectValue placeholder={trUi("ui.selectionner")} /></SelectTrigger>
                <SelectContent>
                  {clientOptions.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.companyName || `${c.firstName} ${c.lastName}`} {c.cin ? `· CIN ${c.cin}` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {clientNeedle && !matchingClients.length && <p role="status" className="rental-form-note">{trUi("dispatch.reservations.no_client")}</p>}
            </div>
          </FormSection>
          </div>

          {/* Dates — une seule colonne sur mobile (champs pleine largeur) */}
          <FormSection icon="calendar" title={lang === "ar" ? "التواريخ" : "Dates"}>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="startDate">{trUi("ui.date_de_depart")}</Label>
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
              {!isEdit && initialDates && <p className="text-xs text-ck-muted">{trUi("ui.dates_selectionnees_verifiez_les_heures_proposees_heure_du_m")}</p>}
              {!isEdit && (departPasse ? (
                <p
                  role="status"
                  className="tone-warning flex items-start gap-1.5 rounded-lg border px-2 py-1.5 text-xs leading-snug"
                >
                  <AppIcon name="warning" className="mt-px" />
                  <span>
                    {trUi("reservations.past_departure").replace("{time}", `\u2068${departPasse.horloge}\u2069`)}
                  </span>
                </p>
              ) : !initialDates ? (
                <p className="text-xs text-ck-muted">
                  {trUi("ui.pre_rempli_sur_aujourd_hui_heure_du_maroc_modifiable")}
                </p>
              ) : null)}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="endDate">{trUi("ui.date_de_retour")}</Label>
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

          </FormSection>

          {/* Statut + Paiement — une colonne sur mobile */}
          <FormSection icon="payment" title={lang === "ar" ? "الحالة والدفع" : "Statut et paiement"}>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="status">{trUi("ui.statut")}</Label>
              <Select name="status" defaultValue={reservation?.status || "confirmed"}>
                <SelectTrigger id="status" className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.keys(RESERVATION_STATUS).map((k) => (
                    <SelectItem key={k} value={k}>{trUi(`rstatus.${k}`)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="paymentStatus">{trUi("ui.paiement")}</Label>
              <Select name="paymentStatus" value={paymentStatus} onValueChange={setPaymentStatus}>
                <SelectTrigger id="paymentStatus" className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.keys(PAYMENT_STATUS).map((k) => (
                    <SelectItem key={k} value={k}>{trUi(`payment.${k}`)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="paymentMethod">{trUi("ui.methode")}</Label>
              <Select name="paymentMethod" defaultValue={reservation?.paymentMethod || ""}>
                <SelectTrigger id="paymentMethod" className="w-full"><SelectValue placeholder="—" /></SelectTrigger>
                <SelectContent>
                  {Object.keys(PAYMENT_METHOD).map((k) => (
                    <SelectItem key={k} value={k}>{trUi(`payment_method.${k}`)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {paymentStatus === "partial" && (
            <div className="space-y-1.5">
              <Label htmlFor="paidAmount">{lang === "fr" ? "Montant déjà encaissé (MAD)" : "المبلغ المحصل حتى الآن (درهم)"}</Label>
              <Input id="paidAmount" name="paidAmount" type="number" inputMode="numeric" min={1} step={1}
                max={Math.max(0, (reservation?.totalTTC ?? preview?.totalTTC ?? 1) - 1)}
                value={partialPaidAmount} onChange={(event) => setPartialPaidAmount(event.target.value)} required />
            </div>
          )}
          {reservation && paymentStatus === "paid" && reservation.paymentStatus === "paid" && reservation.paidAmount < reservation.totalTTC && (
            <label className="flex min-h-11 items-center gap-2 text-sm">
              <input type="checkbox" name="confirmPayment" value="true" className="h-5 w-5 shrink-0" />
              <span>{lang === "fr" ? `Confirmer que le total de ${formatMAD(reservation.totalTTC)} a bien été encaissé.` : `تأكيد تحصيل المبلغ الكامل ${formatMAD(reservation.totalTTC)}.`}</span>
            </label>
          )}
          </FormSection>

          <FormSection icon="add" title={lang === "ar" ? "الخيارات" : "Options"}>
          <div className="space-y-1.5">
            <Label htmlFor="options">{trUi("ui.options_siege_bebe_gps_etc")}</Label>
            <Input id="options" name="options" defaultValue={reservation?.options || ""} placeholder={trUi("ui.siege_bebe_gps")} />
          </div>

          </FormSection>
          </div>
          <FormSummary title={trUi("ui.apercu_tarification_calcule")}
            total={preview ? formatMAD(preview.totalTTC) : null}
            totalLabel={trUi("ui.total_ttc")}
            note={preview && preview.totalTTC > 0 ? trUi("ui.tva_20_incluse") : undefined}
            empty={{ fr: "Sélectionnez un véhicule et des dates pour calculer le prix.", ar: "اختر المركبة والتواريخ لحساب السعر." }}
            rows={preview ? [
              { label: trUi("reservations.rate_days").replace("{days}", lang === "ar" ? new Intl.NumberFormat("ar-MA-u-nu-latn", { style: "unit", unit: "day", unitDisplay: "long" }).format(preview.days) : String(preview.days)), value: formatMAD(preview.dailyPriceHT) },
              { label: trUi("ui.sous_total"), value: formatMAD(preview.subtotalHT) },
              { label: trUi("ui.caution_suggeree"), value: formatMAD(preview.depositAmount) },
            ] : []} />
          </div>
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="outline" disabled={saving} onClick={onClose}>{trUi("common.cancel")}</Button>
            <Button type="submit" disabled={saving} aria-busy={saving}>
              {saving ? trUi("common.saving") : isEdit ? trUi("common.save") : trUi("reservations.create")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
