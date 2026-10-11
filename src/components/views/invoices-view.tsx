"use client";

import { useState, useEffect, useCallback } from "react";
import { useInitialSearch } from "@/hooks/use-initial-search";
import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { formatMAD, formatNumber, formatDate, daysBetween } from "@/lib/format";
import { PAYMENT_STATUS, PAYMENT_METHOD } from "@/lib/constants";
import { StatusBadge } from "@/components/shared/badges";
import { IconTile, IndicatorIcon } from "@/components/shared/icon-tile";
import { toast } from "@/lib/sonner-util";
import { emitCountersRefresh } from "@/lib/refresh-bus";

import { AppIcon, type AppIconName } from "@/components/shared/app-icon";
import { PageShell } from "@/components/ui/PageShell";
import { AppHeader, PageHeaderBanner } from "@/components/shared/app-header";
import { useNavigationReady } from "@/components/shared/navigation-readiness";
import { FilterBar } from "@/components/shared/filter-bar";
import { EmptyState } from "@/components/shared/empty-state";

interface Invoice {
  id: string;
  number: string;
  reservationId?: string | null;
  clientId?: string | null;
  clientName: string;
  clientCin?: string | null;
  clientPhone?: string | null;
  clientEmail?: string | null;
  clientAddress?: string | null;
  clientCity?: string | null;
  clientCompany?: string | null;
  clientIce?: string | null;
  vehicleLabel?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  days?: number | null;
  lines: string;
  subtotalHT: number;
  tvaRate: number;
  tvaAmount: number;
  totalTTC: number;
  paymentStatus: string;
  paymentMethod?: string | null;
  paidAmount: number;
  paidAt?: string | null;
  depositAmount: number;
  depositStatus: string;
  status: string;
  notes?: string | null;
  issueDate: string;
  dueDate?: string | null;
}

const INVOICE_STATUS = {
  issued: { label: "Émise", color: "tone-info" },
  paid: { label: "Payée", color: "tone-success" },
  cancelled: { label: "Annulée", color: "tone-neutral" },
} as const;

const DEPOSIT_STATUS = {
  pending: { label: "En attente", color: "tone-warning" },
  returned: { label: "Restituée", color: "tone-success" },
  withheld: { label: "Conservée", color: "tone-danger" },
} as const;

export function InvoicesView({ initialSearch }: { initialSearch?: { query: string; nonce: number } } = {}) {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  useNavigationReady(!loading);
  // Pré-rempli par la recherche globale de l'en-tête (numéro de facture choisi).
  const [search, setSearch] = useInitialSearch(initialSearch);
  const [statusFilter, setStatusFilter] = useState("all");
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [selected, setSelected] = useState<Invoice | null>(null);
  const [showForm, setShowForm] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (statusFilter !== "all") params.set("status", statusFilter);
    if (paymentFilter !== "all") params.set("paymentStatus", paymentFilter);

    try {
      const res = await fetch(`/api/invoices?${params.toString()}`);
      if (res.ok) {
        let data: Invoice[] = await res.json();
        if (search) {
          const s = search.toLowerCase();
          data = data.filter(i =>
            i.number.toLowerCase().includes(s) ||
            i.clientName.toLowerCase().includes(s) ||
            i.clientCompany?.toLowerCase().includes(s) ||
            i.clientCin?.toLowerCase().includes(s) ||
            i.vehicleLabel?.toLowerCase().includes(s)
          );
        }
        setInvoices(data);
      }
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, paymentFilter]);

  useEffect(() => {
    const t = setTimeout(loadData, 200);
    return () => clearTimeout(t);
  }, [loadData]);

  const handleCancel = async (inv: Invoice) => {
    if (!confirm(`Annuler la facture ${inv.number} ?`)) return;
    const res = await fetch(`/api/invoices/${inv.id}`, { method: "DELETE" });
    if (res.ok) {
      toast.success("Facture annulée");
      setSelected(null);
      loadData();
      emitCountersRefresh();
    } else {
      const err = await res.json().catch(() => ({}));
      toast.error(err.error || `Annulation refusée (HTTP ${res.status})`);
    }
  };

  const handleMarkPaid = async (inv: Invoice) => {
    const res = await fetch(`/api/invoices/${inv.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        paymentStatus: "paid",
        paidAmount: inv.totalTTC,
        paidAt: new Date().toISOString(),
      }),
    });
    if (res.ok) {
      toast.success("Facture marquée comme payée");
      const updated = await res.json();
      setSelected(updated);
      loadData();
      // L'encaissement est répercuté sur la réservation liée (API) :
      // le compteur « impayées » baisse immédiatement.
      emitCountersRefresh();
    } else {
      const err = await res.json().catch(() => ({}));
      toast.error(err.error || `Paiement refusé (HTTP ${res.status})`);
    }
  };

  const handleExport = () => {
    window.open(`/api/invoices/export?status=${statusFilter}`, "_blank");
  };

  // Stats
  const stats = {
    total: invoices.length,
    totalHT: invoices.filter(i => i.status !== "cancelled").reduce((s, i) => s + i.subtotalHT, 0),
    totalTVA: invoices.filter(i => i.status !== "cancelled").reduce((s, i) => s + i.tvaAmount, 0),
    totalTTC: invoices.filter(i => i.status !== "cancelled").reduce((s, i) => s + i.totalTTC, 0),
    paid: invoices.filter(i => i.paymentStatus === "paid").length,
    unpaid: invoices.filter(i => i.paymentStatus === "unpaid").length,
  };

  const headerSubtitle = <><span className="h-subtitle-data">{invoices.length} factures</span> · Numérotation séquentielle FACT-2026-XXXX · TVA 20% Maroc</>;
  const headerActions = <>
    <Button variant="outline" onClick={handleExport} className="h-11 flex-1 gap-2 rounded-xl border border-th-line bg-th-surface/70 px-5 font-semibold text-th-ink hover:bg-th-surface sm:flex-none">
      <AppIcon name="spreadsheet" size="sm" /> Export CSV
    </Button>
    <Button onClick={() => setShowForm(true)} className="h-11 flex-1 gap-2 rounded-xl bg-th-brand px-5 font-semibold text-white hover:bg-[#1A365D] dark:hover:bg-[#1D4ED8] sm:flex-none" variant="brand">
      <AppIcon name="add" size="sm" /> Nouvelle facture
    </Button>
  </>;

  return (
    <PageShell
      header={<>
        <div className="contents lg:hidden">
          {/* Mobile (< 768 px) : sous-titre sur 2 lignes max (line-clamp-2 +
              break-words) — plus de « … ». Desktop : line-clamp-1 historique
              (md:line-clamp-1, puis lg:line-clamp-none dans AppHeader). */}
          <AppHeader variant="page" title="Factures" subtitle={headerSubtitle} subtitleClassName="line-clamp-2 break-words md:line-clamp-1" mobileActions={headerActions} className="max-lg:mt-1" />
        </div>
        <div className="hidden lg:contents">
          <PageHeaderBanner title="Factures" subtitle={headerSubtitle} actions={headerActions} />
        </div>
      </>}
    >

      {/* Stats */}
      <div className="grid grid-cols-2 gap-2 sm:gap-3 md:grid-cols-4">
        <StatCard label="Total HT" value={formatMAD(stats.totalHT)} icon="wallet" tone="neutral" />
        <StatCard label="TVA collectée" value={formatMAD(stats.totalTVA)} icon="tax" tone="warning" />
        <StatCard label="Total TTC" value={formatMAD(stats.totalTTC)} icon="cash" tone="success" />
        <StatCard label="Impayées" value={String(stats.unpaid)} icon="clock" tone="danger" />
      </div>

      {/* Filtres */}
      <FilterBar>
          <div className="relative flex-1">
            <AppIcon name="search" tone="neutral" size="sm" className="absolute start-3 top-1/2 -translate-y-1/2" />
            <Input
              placeholder="Rechercher (numéro, client, véhicule)..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="ps-9"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-full md:w-44">
              <SelectValue placeholder="Statut" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous statuts</SelectItem>
              {Object.entries(INVOICE_STATUS).map(([k, v]) => (
                <SelectItem key={k} value={k}>{v.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={paymentFilter} onValueChange={setPaymentFilter}>
            <SelectTrigger className="w-full md:w-44">
              <SelectValue placeholder="Paiement" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous paiements</SelectItem>
              {Object.entries(PAYMENT_STATUS).map(([k, v]) => (
                <SelectItem key={k} value={k}>{v.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
      </FilterBar>

      {/* Liste */}
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i} className="h-24 animate-pulse bg-surface-card-hover" />
          ))}
        </div>
      ) : invoices.length === 0 ? (
        <EmptyState
          icon="document"
          title="Aucune facture"
          description="Créez une nouvelle facture pour commencer"
        />
      ) : (
        <div className="space-y-3">
          {invoices.map((inv) => (
            <InvoiceRow key={inv.id} invoice={inv} onClick={() => setSelected(inv)} />
          ))}
        </div>
      )}

      {/* Modales */}
      {showForm && (
        <InvoiceFormDialog
          onClose={() => setShowForm(false)}
          onSaved={() => { setShowForm(false); loadData(); }}
        />
      )}

      {selected && (
        <InvoiceDetailDialog
          invoice={selected}
          onClose={() => setSelected(null)}
          onCancel={() => handleCancel(selected)}
          onMarkPaid={() => handleMarkPaid(selected)}
        />
      )}
    </PageShell>
  );
}

function StatCard({ label, value, icon, tone }: { label: string; value: string; icon: AppIconName; tone: "neutral" | "success" | "warning" | "danger" }) {
  return (
    <Card className="p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="h-eyebrow">{label}</p>
          <p className="h-amount-lg mt-1.5 truncate">{value}</p>
        </div>
        <IconTile name={icon} tone={tone} />
      </div>
    </Card>
  );
}

function InvoiceRow({ invoice: i, onClick }: { invoice: Invoice; onClick: () => void }) {
  const status = INVOICE_STATUS[i.status as keyof typeof INVOICE_STATUS];
  const payStatus = PAYMENT_STATUS[i.paymentStatus as keyof typeof PAYMENT_STATUS];
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.1 }}>
      <Card className="cursor-pointer transition-colors hover:bg-surface-hover dark:hover:bg-surface-card-hover" onClick={onClick}>
        <CardContent className="flex items-center gap-3 p-3">
          {/* IconTile */}
          <IconTile name="invoice" tone={i.paymentStatus === "unpaid" ? "danger" : "neutral"} />

          {/* Infos — client d'abord, référence administrative discrète.
              Règle « 2 badges max » : statut en badge, paiement en icône. */}
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="h-data-1 truncate">{i.clientCompany || i.clientName}</span>
              {status && (
                <StatusBadge tone={status.color.replace("tone-", "") as never} label={status.label} />
              )}
              {payStatus && (
                <IndicatorIcon
                  name={payStatus.color === "tone-success" ? "success" : payStatus.color === "tone-warning" ? "clock" : "error"}
                  label={`Paiement : ${payStatus.label}`}
                  tone={payStatus.color.replace("tone-", "") as never}
                />
              )}
            </div>
            <p className="h-ref mt-1">{i.number}</p>
            <p className="h-meta mt-0.5 flex flex-wrap items-center gap-x-2">
              <AppIcon name="calendar" tone="neutral" size="sm" className="shrink-0" />
              <span className="tabular-nums">{formatDate(i.issueDate)}</span>
              {i.dueDate && (<><span className="text-n400 hidden sm:inline">·</span><span className="tabular-nums">Échéance {formatDate(i.dueDate)}</span></>)}
              {i.vehicleLabel && (<><span className="text-n400 hidden sm:inline">·</span><span className="truncate">{i.vehicleLabel}</span></>)}
            </p>
          </div>

          {/* Montant — TOTAL TTC prioritaire, visible aussi sur mobile */}
          <div className="flex shrink-0 flex-col items-end">
            <p className="h-amount-md sm:h-amount-lg">{formatMAD(i.totalTTC)}</p>
            <p className="h-ref mt-0.5 hidden sm:block">HT {formatMAD(i.subtotalHT)} + TVA {formatMAD(i.tvaAmount)}</p>
          </div>
          <AppIcon name="chevron-right" tone="neutral" size="sm" className="shrink-0" />
        </CardContent>
      </Card>
    </motion.div>
  );
}

function InvoiceDetailDialog({
  invoice: i,
  onClose,
  onCancel,
  onMarkPaid,
}: {
  invoice: Invoice;
  onClose: () => void;
  onCancel: () => void;
  onMarkPaid: () => void;
}) {
  const lines = JSON.parse(i.lines) as Array<{ designation: string; quantity: number; unitPriceHT: number; totalHT: number }>;
  const status = INVOICE_STATUS[i.status as keyof typeof INVOICE_STATUS];
  const payStatus = PAYMENT_STATUS[i.paymentStatus as keyof typeof PAYMENT_STATUS];
  const depositStatus = DEPOSIT_STATUS[i.depositStatus as keyof typeof DEPOSIT_STATUS];

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-3xl max-h-[90vh] w-[95vw] sm:w-auto overflow-y-auto scrollbar-thin">
        <DialogHeader>
          <div className="flex items-start justify-between">
            <div>
              <DialogTitle className="font-mono text-xl">{i.number}</DialogTitle>
              <DialogDescription className="flex flex-wrap items-center gap-x-2 gap-y-1.5 mt-1.5">
                {status && (
                  <span className={cn("status-chip h-badge", status.color)}>
                    <span className="status-dot" />
                    {status.label}
                  </span>
                )}
                {payStatus && (
                  <span className={cn("status-chip h-badge", payStatus.color)}>
                    <span className="status-dot" />
                    Paiement : {payStatus.label}
                  </span>
                )}
                <span className="h-meta tabular-nums">Émise le {formatDate(i.issueDate)}</span>
                {i.dueDate && <span className="h-meta tabular-nums">· Échéance {formatDate(i.dueDate)}</span>}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Client */}
        <Card className="p-3">
          <div className="h-eyebrow flex items-center gap-1.5">
            <AppIcon name="client" size="sm" /> Client facturé
          </div>
          <div className="mt-2 grid grid-cols-2 gap-3">
            <div>
              <p className="h-data-1">{i.clientName}</p>
              {i.clientCompany && <p className="h-data-2 mt-0.5">{i.clientCompany}</p>}
              {i.clientCin && <p className="h-ref mt-0.5">CIN : {i.clientCin}</p>}
            </div>
            <div className="text-right">
              {i.clientPhone && <p className="h-data-2 tabular-nums">{i.clientPhone}</p>}
              {i.clientEmail && <p className="h-meta mt-0.5">{i.clientEmail}</p>}
              {(i.clientAddress || i.clientCity) && (
                <p className="h-meta mt-0.5">
                  {[i.clientAddress, i.clientCity].filter(Boolean).join(", ")}
                </p>
              )}
            </div>
          </div>
        </Card>

        {/* Véhicule + période */}
        {(i.vehicleLabel || i.startDate) && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {i.vehicleLabel && (
              <Card className="p-3">
                <div className="h-eyebrow flex items-center gap-1.5">
                  <AppIcon name="vehicle" size="sm" /> Véhicule
                </div>
                <p className="h-data-2 mt-2">{i.vehicleLabel}</p>
              </Card>
            )}
            {i.startDate && (
              <Card className="p-3">
                <div className="h-eyebrow flex items-center gap-1.5">
                  <AppIcon name="calendar" size="sm" /> Période
                </div>
                <p className="h-data-2 mt-2 tabular-nums">
                  {formatDate(i.startDate)} → {formatDate(i.endDate)}
                </p>
                {i.days && <p className="h-meta mt-0.5 tabular-nums">{i.days} jour(s)</p>}
              </Card>
            )}
          </div>
        )}

        {/* Lignes */}
        <Card className="p-0 overflow-hidden">
          <div className="h-eyebrow grid grid-cols-12 gap-2 bg-surface-card-hover px-4 py-2">
            <div className="col-span-6">Désignation</div>
            <div className="col-span-1 text-center">Qté</div>
            <div className="col-span-2 text-right">P.U. HT</div>
            <div className="col-span-3 text-right">Total HT</div>
          </div>
          {lines.map((l, idx) => (
            <div key={idx} className="grid grid-cols-12 gap-2 px-4 py-2.5">
              <div className="col-span-6 h-data-2 font-normal text-ink-mute">{l.designation}</div>
              <div className="col-span-1 text-center h-meta tabular-nums">{l.quantity}</div>
              <div className="col-span-2 text-right h-meta tabular-nums">{formatMAD(l.unitPriceHT)}</div>
              <div className="col-span-3 text-right h-amount-sm">{formatMAD(l.totalHT)}</div>
            </div>
          ))}
        </Card>

        {/* Totaux */}
        <Card className="bg-gradient-primary-soft dark:bg-surface-card-hover">
          <CardContent className="space-y-2 p-3">
            <div className="flex justify-between text-sm">
              <span className="h-meta">Sous-total HT</span>
              <span className="h-amount-sm">{formatMAD(i.subtotalHT)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="h-meta flex items-center gap-1">
                <AppIcon name="tax" size="sm" /> TVA ({(i.tvaRate * 100).toFixed(0)}%)
              </span>
              <span className="h-amount-sm">{formatMAD(i.tvaAmount)}</span>
            </div>
            <div className="pt-2.5 flex items-baseline justify-between gap-3">
              <span className="h-eyebrow">Total TTC</span>
              <span className="h-amount-xl">{formatMAD(i.totalTTC)}</span>
            </div>
            {i.depositAmount > 0 && (
              <div className="flex justify-between text-xs">
                <span className="h-meta">Caution ({depositStatus?.label})</span>
                <span className="h-meta tabular-nums">{formatMAD(i.depositAmount)}</span>
              </div>
            )}
            {i.paidAmount > 0 && i.paymentStatus !== "paid" && (
              <div className="flex justify-between text-xs">
                <span className="font-medium text-warning">Reste à payer</span>
                <span className="h-amount-sm text-warning">{formatMAD(i.totalTTC - i.paidAmount)}</span>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            className="gap-1.5"
            onClick={() => window.open(`/api/invoices/${i.id}/pdf`, "_blank")}
          >
            <AppIcon name="download" size="sm" /> Facture PDF
          </Button>
          {i.paidAmount > 0 && (
            <Button
              size="sm"
              variant="outline"
              className="gap-1.5 text-success hover:bg-success/10"
              onClick={() => window.open(`/api/invoices/${i.id}/receipt`, "_blank")}
            >
              <AppIcon name="receipt" size="sm" /> Quittance
            </Button>
          )}
          {i.paymentStatus !== "paid" && i.status !== "cancelled" && (
            <Button size="sm" className="gap-1.5 bg-success hover:bg-success" onClick={onMarkPaid}>
              <AppIcon name="success" size="sm" /> Marquer payée
            </Button>
          )}
          {i.status !== "cancelled" && (
            <Button size="sm" variant="destructive-outline" className="gap-1.5" onClick={onCancel}>
              <AppIcon name="close" size="sm" /> Annuler facture
            </Button>
          )}
        </div>

        <DialogFooter>
          <Button size="sm" onClick={onClose}>Fermer</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function InvoiceFormDialog({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [saving, setSaving] = useState(false);
  const [lines, setLines] = useState([{ designation: "", quantity: 1, unitPriceHT: 0, totalHT: 0 }]);
  const [clientName, setClientName] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [clientCin, setClientCin] = useState("");
  const [vehicleLabel, setVehicleLabel] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("unpaid");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [notes, setNotes] = useState("");

  const updateLine = (idx: number, field: string, value: any) => {
    const newLines = [...lines];
    newLines[idx] = { ...newLines[idx], [field]: value };
    if (field === "quantity" || field === "unitPriceHT") {
      newLines[idx].totalHT = newLines[idx].quantity * newLines[idx].unitPriceHT;
    }
    setLines(newLines);
  };

  const addLine = () => setLines([...lines, { designation: "", quantity: 1, unitPriceHT: 0, totalHT: 0 }]);
  const removeLine = (idx: number) => setLines(lines.filter((_, i) => i !== idx));

  const subtotalHT = lines.reduce((s, l) => s + l.totalHT, 0);
  const tvaAmount = Math.round(subtotalHT * 0.20);
  const totalTTC = subtotalHT + tvaAmount;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName.trim()) {
      toast.error("Veuillez saisir le nom du client");
      return;
    }
    if (lines.length === 0 || lines.every(l => !l.designation.trim())) {
      toast.error("Veuillez ajouter au moins une ligne");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clientName,
          clientPhone,
          clientCin,
          vehicleLabel,
          lines: lines.filter(l => l.designation.trim()),
          paymentStatus,
          paymentMethod: paymentMethod || undefined,
          notes,
        }),
      });
      if (res.ok) {
        toast.success("Facture créée");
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
      <DialogContent className="max-w-3xl max-h-[92vh] w-[95vw] sm:w-auto overflow-y-auto scrollbar-thin">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AppIcon name="document" tone="brand" size="md" /> Nouvelle facture
          </DialogTitle>
          <DialogDescription>
            Numérotation automatique FACT-2026-XXXX · TVA 20% appliquée automatiquement
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Client */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5 col-span-2">
              <Label htmlFor="clientName">Client / Raison sociale *</Label>
              <Input id="clientName" required value={clientName} onChange={(e) => setClientName(e.target.value)} placeholder="Sophie Dubois ou TechMaroc SARL" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="clientCin">CIN / Passeport</Label>
              <Input id="clientCin" value={clientCin} onChange={(e) => setClientCin(e.target.value)} placeholder="EE123456" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="clientPhone">Téléphone</Label>
              <Input id="clientPhone" value={clientPhone} onChange={(e) => setClientPhone(e.target.value)} placeholder="+212 6XX-XXXXXX" />
            </div>
            <div className="space-y-1.5 col-span-2">
              <Label htmlFor="vehicleLabel">Véhicule (optionnel)</Label>
              <Input id="vehicleLabel" value={vehicleLabel} onChange={(e) => setVehicleLabel(e.target.value)} placeholder="Mercedes Classe C · 24680-L-8" />
            </div>
          </div>

          {/* Lignes */}
          <div className="rounded-lg p-4 bg-surface-card">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold">Lignes de facturation</h3>
              <Button type="button" size="sm" variant="outline" className="gap-1.5 text-xs" onClick={addLine}>
                <AppIcon name="add" size="sm" /> Ajouter ligne
              </Button>
            </div>
            <div className="space-y-2">
              {lines.map((l, idx) => (
                <div key={idx} className="grid grid-cols-2 gap-2 rounded-lg p-2.5 sm:grid-cols-12 sm:items-end sm:p-0 bg-surface-card">
                  <div className="col-span-2 space-y-1 sm:col-span-5">
                    <Label className="text-[10px] uppercase">Désignation</Label>
                    <Input
                      value={l.designation}
                      onChange={(e) => updateLine(idx, "designation", e.target.value)}
                      placeholder="Location Mercedes 7 jours..."
                      className="h-9 text-sm"
                    />
                  </div>
                  <div className="space-y-1 sm:col-span-2">
                    <Label className="text-[10px] uppercase">Qté</Label>
                    <Input
                      type="number" inputMode="decimal"
                      value={l.quantity}
                      onChange={(e) => updateLine(idx, "quantity", parseInt(e.target.value) || 0)}
                      className="h-9 text-sm"
                    />
                  </div>
                  <div className="space-y-1 sm:col-span-2">
                    <Label className="text-[10px] uppercase">P.U. HT</Label>
                    <Input
                      type="number" inputMode="decimal"
                      value={l.unitPriceHT}
                      onChange={(e) => updateLine(idx, "unitPriceHT", parseInt(e.target.value) || 0)}
                      className="h-9 text-sm"
                    />
                  </div>
                  <div className="space-y-1 sm:col-span-2">
                    <Label className="text-[10px] uppercase">Total HT</Label>
                    <div className="flex h-9 items-center justify-end rounded-md bg-surface-card px-2 text-sm font-medium">
                      {formatMAD(l.totalHT)}
                    </div>
                  </div>
                  <div className="flex items-end justify-end sm:col-span-1 sm:justify-center">
                    {lines.length > 1 && (
                      <Button type="button" variant="ghost" size="icon" className="h-9 w-9 text-danger hover:bg-danger-soft" onClick={() => removeLine(idx)}>
                        <AppIcon name="delete" size="sm" />
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Aperçu totaux */}
          <Card className="bg-gradient-primary-soft dark:bg-surface-card-hover">
            <CardContent className="p-4 space-y-1.5 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Sous-total HT</span>
                <span className="font-medium">{formatMAD(subtotalHT)}</span>
              </div>
              <div className="flex justify-between">
                <span className="flex items-center gap-1 text-muted-foreground">
                  <AppIcon name="tax" size="sm" /> TVA 20%
                </span>
                <span className="font-medium">{formatMAD(tvaAmount)}</span>
              </div>
              <div className="pt-1.5 flex justify-between">
                <span className="font-semibold">Total TTC</span>
                <span className="text-lg font-bold">{formatMAD(totalTTC)}</span>
              </div>
            </CardContent>
          </Card>

          {/* Paiement */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="paymentStatus">Statut paiement</Label>
              <Select value={paymentStatus} onValueChange={setPaymentStatus}>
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
              <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                <SelectTrigger><SelectValue placeholder="—" /></SelectTrigger>
                <SelectContent>
                  {Object.entries(PAYMENT_METHOD).map(([k, v]) => (
                    <SelectItem key={k} value={k}>{v}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="notes">Notes</Label>
            <Textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} placeholder="Notes internes..." />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Annuler</Button>
            <Button type="submit" disabled={saving} className="gap-1.5">
              {saving ? "Création..." : "Créer la facture"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
