"use client";

import { useState, useEffect, useCallback } from "react";
import { useInitialSearch } from "@/hooks/use-initial-search";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { formatMAD, formatNumber, formatDate, formatDateTime, daysBetween } from "@/lib/format";
import { RESERVATION_STATUS, PAYMENT_STATUS, PAYMENT_METHOD, VEHICLE_STATUS } from "@/lib/constants";
import { ReservationStatusBadge, PaymentStatusBadge, PaymentMethodBadge } from "@/components/shared/badges";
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
import { useI18n } from "@/lib/i18n";

import { AppIcon } from "@/components/shared/app-icon";
import { PageHeader } from "@/components/shared/page-header";
import { FilterBar } from "@/components/shared/filter-bar";
import { EmptyState } from "@/components/shared/empty-state";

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
  sinistreAlerts?: Array<{
    id: string;
    reference: string;
    immobilisationDebut: string;
    immobilisationFinPrevue?: string | null;
  }>;
  vehicle: { id: string; brand: string; model: string; plate: string; year: number; mileage: number; fuelType: string; category: { name: string; basePriceDay: number } };
  client: { id: string; firstName: string; lastName: string; companyName?: string | null; phone: string; cin?: string | null; email?: string | null };
}

// Ordres de tri proposés. Par défaut « Nouvelles d'abord » : les réservations
// les plus récemment enregistrées arrivent en tête de liste, datées.
const SORT_OPTIONS = {
  recent: { label: "Nouvelles d'abord", hint: "date d'enregistrement" },
  start_asc: { label: "Départ le plus proche", hint: "date de départ" },
  start_desc: { label: "Départ le plus lointain", hint: "date de départ" },
  end_asc: { label: "Retour le plus proche", hint: "date de retour" },
  amount_desc: { label: "Montant décroissant", hint: "total TTC" },
} as const;

type SortKey = keyof typeof SORT_OPTIONS;

function sortReservations(list: Reservation[], sort: SortKey): Reservation[] {
  const ts = (d: string) => new Date(d).getTime();
  return [...list].sort((a, b) => {
    switch (sort) {
      case "start_asc": return ts(a.startDate) - ts(b.startDate);
      case "start_desc": return ts(b.startDate) - ts(a.startDate);
      case "end_asc": return ts(a.endDate) - ts(b.endDate);
      case "amount_desc": return b.totalTTC - a.totalTTC;
      case "recent":
      default: return ts(b.createdAt) - ts(a.createdAt);
    }
  });
}

export function ReservationsView({ initialSearch }: { initialSearch?: { query: string; nonce: number } } = {}) {
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [clients, setClients] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<SortKey>("recent");
  // Pré-rempli par la recherche globale de l'en-tête (référence choisie).
  const [search, setSearch] = useInitialSearch(initialSearch);
  const [selected, setSelected] = useState<Reservation | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Reservation | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (statusFilter !== "all") params.set("status", statusFilter);
    params.set("sort", sortBy);

    try {
      const [resRes, vehRes, cliRes] = await Promise.all([
        fetch(`/api/reservations?${params.toString()}`),
        fetch("/api/vehicles"),
        fetch("/api/clients"),
      ]);
      if (resRes.ok) {
        let data: Reservation[] = await resRes.json();
        if (search) {
          const s = search.toLowerCase();
          data = data.filter(r =>
            r.reference.toLowerCase().includes(s) ||
            r.vehicle.plate.toLowerCase().includes(s) ||
            r.vehicle.brand.toLowerCase().includes(s) ||
            r.vehicle.model.toLowerCase().includes(s) ||
            r.client.firstName.toLowerCase().includes(s) ||
            r.client.lastName.toLowerCase().includes(s) ||
            r.client.companyName?.toLowerCase().includes(s)
          );
        }
        // Tri appliqué aussi côté client : l'ordre reste correct même si
        // la réponse provient d'un cache ou d'une API plus ancienne.
        setReservations(sortReservations(data, sortBy));
      }
      if (vehRes.ok) setVehicles(await vehRes.json());
      if (cliRes.ok) setClients(await cliRes.json());
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search, sortBy]);

  useEffect(() => {
    const t = setTimeout(loadData, 200);
    return () => clearTimeout(t);
  }, [loadData]);

  const handleDelete = async (id: string) => {
    if (!confirm("Supprimer cette réservation ?")) return;
    const res = await fetch(`/api/reservations/${id}`, { method: "DELETE" });
    if (res.ok) {
      toast.success("Réservation supprimée");
      setSelected(null);
      loadData();
      emitCountersRefresh();
    } else {
      const err = await res.json().catch(() => ({}));
      toast.error(err.error || `Suppression refusée (HTTP ${res.status})`);
    }
  };

  const handleStatusChange = async (r: Reservation, newStatus: string) => {
    const res = await fetch(`/api/reservations/${r.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus }),
    });
    if (res.ok) {
      toast.success("Statut mis à jour");
      const updated = await res.json();
      setSelected(updated);
      loadData();
      // Confirmation / retour enregistrés : les compteurs baissent tout de suite.
      emitCountersRefresh();
    } else {
      const err = await res.json();
      toast.error(err.error || "Erreur");
    }
  };

  // Réservations enregistrées dans les dernières 48 h — mises en avant.
  const newCount = reservations.filter((r) => isFreshReservation(r.createdAt)).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Réservations"
        description={<>
          <span className="h-subtitle-data">{reservations.length} réservations</span>
          {newCount > 0 && <>{" · "}<span className="h-subtitle-data">{newCount} nouvelle{newCount > 1 ? "s" : ""} (48 h)</span></>}
          {" · "}Triées par {SORT_OPTIONS[sortBy].hint}
        </>}
        actions={
          <Button onClick={() => { setEditing(null); setShowForm(true); }} className="w-full gap-2 sm:w-auto" variant="brand">
            <AppIcon name="add" size="sm" /> Nouvelle réservation
          </Button>
        }
      />

      {/* Bandeau statuts — vue d'ensemble rapide, cliquable pour filtrer */}
      {!loading && reservations.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {Object.entries(RESERVATION_STATUS).map(([k, v]) => {
            const count = reservations.filter((r) => r.status === k).length;
            if (count === 0 && statusFilter !== k) return null;
            const active = statusFilter === k;
            return (
              <button
                key={k}
                onClick={() => setStatusFilter(active ? "all" : k)}
                className={cn(
                  "status-chip h-badge min-h-9 gap-2 px-3 py-1.5 transition-colors",
                  active ? "bg-brand-solid text-brand-foreground" : cn(v.color, "hover:opacity-90")
                )}
              >
                {v.label}
                <span className={cn("font-semibold tabular-nums", active ? "text-brand-foreground/80" : "")}>{count}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Filtres */}
      <FilterBar className="sticky top-0 z-20 bg-white dark:bg-surface-card">
        <div className="relative min-w-0 flex-1">
          <AppIcon name="search" tone="neutral" size="sm" className="absolute start-3 top-1/2 -translate-y-1/2" />
          <Input
            placeholder="Rechercher (référence, véhicule, client)..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="ps-9"
          />
        </div>
        <div className="flex min-w-0 gap-2 overflow-x-auto whitespace-nowrap scrollbar-hide md:contents">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-max min-w-[10rem] shrink-0 rounded-full border border-slate-200 bg-white shadow-sm dark:border-surface-card-hover dark:bg-surface-card md:w-52">
              <SelectValue placeholder="Statut" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous les statuts</SelectItem>
              {Object.entries(RESERVATION_STATUS).map(([k, v]) => (
                <SelectItem key={k} value={k}>{v.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          {/* Ordre d'affichage — « Nouvelles d'abord » par défaut */}
          <Select value={sortBy} onValueChange={(v) => setSortBy(v as SortKey)}>
            <SelectTrigger className="w-max min-w-[12rem] shrink-0 rounded-full border border-slate-200 bg-white shadow-sm dark:border-surface-card-hover dark:bg-surface-card md:w-56">
              <AppIcon name="sort" tone="neutral" size="sm" className="mr-1.5 shrink-0" />
              <SelectValue placeholder="Trier" />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(SORT_OPTIONS).map(([k, v]) => (
                <SelectItem key={k} value={k}>{v.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </FilterBar>

      {/* Liste */}
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i} className="h-24 animate-pulse bg-surface-card-hover" />
          ))}
        </div>
      ) : reservations.length === 0 ? (
        <EmptyState icon="reservation" title="Aucune réservation" description="Créez une nouvelle réservation pour commencer" />
      ) : (
        <div className="space-y-3">
          {reservations.map((r) => (
            <ReservationRow key={r.id} reservation={r} onClick={() => setSelected(r)} />
          ))}
        </div>
      )}

      {/* Modales */}
      {showForm && (
        <ReservationFormDialog
          reservation={editing}
          vehicles={vehicles}
          clients={clients}
          onClose={() => setShowForm(false)}
          onSaved={() => { setShowForm(false); loadData(); emitCountersRefresh(); }}
        />
      )}

      {selected && (
        <ReservationDetailDialog
          reservation={selected}
          onClose={() => setSelected(null)}
          onEdit={() => { setEditing(selected); setSelected(null); setShowForm(true); }}
          onDelete={() => handleDelete(selected.id)}
          onStatusChange={(s) => handleStatusChange(selected, s)}
          onUpdated={() => {
            // Recharger la réservation sélectionnée pour refléter les changements
            (async () => {
              const res = await fetch(`/api/reservations/${selected.id}`);
              if (res.ok) setSelected(await res.json());
            })();
            loadData();
          }}
        />
      )}
    </div>
  );
}

function ReservationRow({ reservation: r, onClick }: { reservation: Reservation; onClick: () => void }) {
  const { lang } = useI18n();
  const ar = lang === "ar";
  const tx = (fr: string, arabic: string) => ar ? arabic : fr;
  const isNew = isFreshReservation(r.createdAt);
  const sinistreAlert = r.sinistreAlerts?.[0];
  return (
    <motion.div
      initial={{ opacity: 0, y: 5 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <Card
        className="cursor-pointer transition-colors duration-150 hover:bg-surface-card-hover"
        onClick={onClick}
      >
        <CardContent className="flex items-center gap-3 p-3 sm:gap-4 sm:p-4">
          {/* Miniature du véhicule — photo réelle, sinon tuile teintée
              avec icône voiture (jamais d'initiales sur aplat sombre). */}
          <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-surface-field sm:h-16 sm:w-16">
            <VehicleImage
              vehicle={r.vehicle}
              alt={`${r.vehicle.brand} ${r.vehicle.model}`}
              className="h-full w-full object-cover"
            />
          </div>

          {/* Infos — QUI / QUOI / QUAND, chacun à son niveau */}
          <div className="min-w-0 flex-1">
            {/* N2 — le véhicule est la donnée principale ; N5 — statut.
                Règle « 2 badges max » : statut principal en badge, les
                autres indicateurs (nouveau, paiement, signature) en icônes. */}
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="h-data-1 truncate">{r.vehicle.brand} {r.vehicle.model}</span>
              <span className="plate-chip">{r.vehicle.plate}</span>
              <ReservationStatusBadge status={r.status as keyof typeof RESERVATION_STATUS} />
              {isNew && (
                <IndicatorIcon name="new" label="Nouvelle réservation (48 h)" tone="warning" />
              )}
              <IndicatorIcon
                name={r.paymentStatus === "paid" ? "wallet" : r.paymentStatus === "partial" ? "clock" : "error"}
                label={`Paiement : ${PAYMENT_STATUS[r.paymentStatus as keyof typeof PAYMENT_STATUS]?.label ?? r.paymentStatus}`}
                tone={r.paymentStatus === "paid" ? "success" : r.paymentStatus === "partial" ? "warning" : "danger"}
              />
              {/* signedAt (date) est présent dans la liste, clientSignature
                  (base64 ~22 Ko) est omise globalement — cf. lib/db.ts.
                  La sign route pose signedAt ⇔ clientSignature ensemble. */}
              {r.signedAt ? (
                <IndicatorIcon name="success" label="Contrat signé" tone="success" />
              ) : (
                <IndicatorIcon name="signature" label="Signature attendue" tone="warning" />
              )}
            </div>
            {/* N3 — le client, donnée principale secondaire */}
            <p className="h-data-2 mt-1 flex items-center gap-1.5 truncate">
              <AppIcon name="client" tone="neutral" size="sm" className="shrink-0" />
              <span className="truncate">{r.client.companyName || `${r.client.firstName} ${r.client.lastName}`}</span>
            </p>
            {/* N4/N6 — référence, période, durée */}
            <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="h-ref">{r.reference}</span>
              <span className="h-meta tabular-nums">Du {formatDate(r.startDate)} au {formatDate(r.endDate)} · {r.days} j</span>
            </p>
            {/* N4 — date d'enregistrement : c'est elle qui distingue une
                réservation nouvellement arrivée d'une réservation ancienne. */}
            <p className="mt-1 flex flex-wrap items-center gap-x-2">
              <span className={cn("h-meta tabular-nums", isNew && "font-semibold text-amber-text dark:text-info")}>
                {createdAtLabel(r.createdAt)}
              </span>
              <span className="h-ref">{timeAgoLabel(r.createdAt)}</span>
            </p>
            {sinistreAlert && (
              <p className="mt-2 inline-flex max-w-full items-center gap-1.5 rounded-md bg-destructive/5 px-2 py-1 text-xs font-semibold text-destructive">
                <AppIcon name="warning" size="sm" className="shrink-0" />
                <span className="truncate">{tx("Véhicule immobilisé — réservation à réaffecter", "المركبة متوقفة — يجب إعادة تخصيص الحجز")} · {sinistreAlert.reference}</span>
              </p>
            )}
          </div>

          {/* Montant — donnée financière principale, visible aussi sur mobile,
              HT / TVA en petit gris. */}
          <div className="flex shrink-0 flex-col items-end gap-1">
            <p className="h-amount-md sm:h-amount-lg sm:text-right">{formatMAD(r.totalTTC)}</p>
            <p className="h-ref hidden sm:block">HT {formatMAD(r.subtotalHT)} + TVA {formatMAD(r.tvaAmount)}</p>
            {/* Contrat PDF quick access */}
            <Button
              variant="ghost"
              size="icon"
              className="h-9 w-9 text-muted-foreground hover:text-brand"
              onClick={(e) => {
                e.stopPropagation();
                window.open(`/api/reservations/${r.id}/contract`, "_blank");
              }}
              title="Télécharger le contrat PDF"
              aria-label="Télécharger le contrat PDF"
            >
              <AppIcon name="document" size="sm" />
            </Button>
          </div>
        </CardContent>
      </Card>
    </motion.div>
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
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-3xl max-h-[90vh] w-[95vw] sm:w-auto overflow-y-auto scrollbar-thin">
        <DialogHeader>
          <div className="flex items-start justify-between">
            <div>
              <DialogTitle className="text-xl">{r.vehicle.brand} {r.vehicle.model}</DialogTitle>
              <DialogDescription className="flex flex-wrap items-center gap-x-2 gap-y-1.5 mt-1.5">
                <span className="h-ref">{r.reference}</span>
                <span className="text-n400 hidden sm:inline">·</span>
                <span className="h-meta tabular-nums">{createdAtLabel(r.createdAt)}</span>
                <ReservationStatusBadge status={r.status as keyof typeof RESERVATION_STATUS} />
                <PaymentStatusBadge status={r.paymentStatus as keyof typeof PAYMENT_STATUS} />
                <PaymentMethodBadge method={r.paymentMethod as keyof typeof PAYMENT_METHOD} />
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Client + Véhicule */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Card className="p-4">
            <div className="h-eyebrow flex items-center gap-1.5">
              <AppIcon name="vehicle" size="sm" /> Véhicule
            </div>
            <div className="mt-2 flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-lg bg-surface-field">
                <VehicleImage
                  vehicle={r.vehicle}
                  alt={`${r.vehicle.brand} ${r.vehicle.model}`}
                  className="h-full w-full object-cover"
                />
              </div>
              <div>
                <p className="h-data-1">{r.vehicle.brand} {r.vehicle.model}</p>
                <p className="h-meta mt-0.5"><span className="plate-chip mr-1.5">{r.vehicle.plate}</span>{r.vehicle.category.name}</p>
              </div>
            </div>
          </Card>
          <Card className="p-4">
            <div className="h-eyebrow flex items-center gap-1.5">
              <AppIcon name="client" size="sm" /> Client
            </div>
            <div className="mt-2">
              <p className="h-data-1">{r.client.companyName || `${r.client.firstName} ${r.client.lastName}`}</p>
              <p className="h-meta mt-0.5 tabular-nums">{r.client.phone}</p>
              {r.client.cin && <p className="h-ref mt-0.5">CIN : {r.client.cin}</p>}
            </div>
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
              <span className="h-amount-sm tabular-nums">{formatMAD(r.dailyPriceHT)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="h-meta">Sous-total HT ({r.days} jours)</span>
              <span className="h-amount-sm tabular-nums">{formatMAD(r.subtotalHT)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="h-meta flex items-center gap-1">
                <AppIcon name="tax" size="sm" /> TVA (20%)
              </span>
              <span className="h-amount-sm tabular-nums">{formatMAD(r.tvaAmount)}</span>
            </div>
            <div className="pt-2.5 flex items-baseline justify-between gap-3">
              <span className="h-eyebrow">Total TTC</span>
              <span className="h-amount-xl">{formatMAD(r.totalTTC)}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="h-meta">Caution</span>
              <span className="h-meta tabular-nums">{formatMAD(r.depositAmount)}</span>
            </div>
            {r.paidAmount > 0 && r.paidAmount < r.totalTTC && (
              <div className="flex justify-between text-xs">
                <span className="font-medium text-warning">Reste à payer</span>
                <span className="h-amount-sm text-warning">{formatMAD(r.totalTTC - r.paidAmount)}</span>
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

        {/* Actions selon statut */}
        <div className="flex flex-wrap gap-2">
          {r.status === "pending" && (
            <Button size="sm" className="gap-1.5" onClick={() => onStatusChange("confirmed")}>
              <AppIcon name="success" size="sm" /> Confirmer
            </Button>
          )}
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
          {["pending", "confirmed"].includes(r.status) && (
            <Button size="sm" variant="destructive-outline" className="gap-1.5" onClick={() => onStatusChange("cancelled")}>
              <AppIcon name="error" size="sm" /> Annuler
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

        {/* Hiérarchie d'actions : « Fermer » est neutre (ce n'est pas une
            action de marque), « Modifier » est l'action utile mise en avant,
            « Supprimer » reste rouge mais en contour — un seul rouge plein
            par écran, et jamais deux boutons rouges côte à côte. */}
        <DialogFooter className="gap-2 sm:justify-between">
          <Button variant="destructive-outline" size="sm" className="gap-1.5" onClick={onDelete}>
            <AppIcon name="delete" size="sm" /> Supprimer
          </Button>
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" onClick={onClose}>Fermer</Button>
            <Button variant="ink" size="sm" className="gap-1.5" onClick={onEdit}>
              <AppIcon name="edit" size="sm" /> Modifier
            </Button>
          </div>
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
            // Recharger la réservation au lieu de la page entière
            refreshReservation();
          }}
        />
      )}
    </Dialog>
  );
}

function ReservationFormDialog({
  reservation,
  vehicles,
  clients,
  onClose,
  onSaved,
}: {
  reservation: Reservation | null;
  vehicles: any[];
  clients: any[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [vehicleId, setVehicleId] = useState(reservation?.vehicleId || "");
  const [startDate, setStartDate] = useState(
    reservation ? new Date(reservation.startDate).toISOString().slice(0, 16) : ""
  );
  const [endDate, setEndDate] = useState(
    reservation ? new Date(reservation.endDate).toISOString().slice(0, 16) : ""
  );
  const isEdit = !!reservation;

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
                <SelectTrigger><SelectValue placeholder="Sélectionner..." /></SelectTrigger>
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
                <SelectTrigger><SelectValue placeholder="Sélectionner..." /></SelectTrigger>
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
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="endDate">Date de retour *</Label>
              <Input
                id="endDate"
                name="endDate"
                type="datetime-local"
                required
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </div>

          {/* Statut + Paiement — une colonne sur mobile */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="status">Statut</Label>
              <Select name="status" defaultValue={reservation?.status || "confirmed"}>
                <SelectTrigger><SelectValue /></SelectTrigger>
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
                <SelectTrigger><SelectValue /></SelectTrigger>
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
