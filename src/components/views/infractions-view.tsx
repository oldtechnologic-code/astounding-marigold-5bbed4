"use client";

import { DossierTrash } from "@/components/shared/dossier-trash";

import { useI18n , localizeApiError } from "@/lib/i18n";

import { useState, useEffect, useCallback, useRef } from "react";
import { motion } from "framer-motion";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FormSection } from "@/components/ui/form-section";
import { Dialog, DialogBody, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { formatMAD, formatDate, daysUntil, urgencyClass } from "@/lib/format";
import {
  INFRACTION_STATUSES,
  INFRACTION_TYPES,
  clientDisplayName,
} from "@/lib/infractions";
import { toast } from "@/lib/sonner-util";
import { InfractionDetailDialog } from "@/components/views/infraction-detail-dialog";
import { IconTile } from "@/components/shared/icon-tile";

import { AppIcon, type AppIconName } from "@/components/shared/app-icon";
import { PageShell } from "@/components/ui/PageShell";
import { AppHeader, PageHeaderBanner } from "@/components/shared/app-header";
import { FilterBar } from "@/components/shared/filter-bar";
import { SectionLoadError } from "@/components/shared/section-results";
import { EmptyState } from "@/components/shared/empty-state";
import { StatusBadge } from "@/components/shared/badges";
import type { StatusTone } from "@/components/shared/icon-tile";
import { PlateBadge } from "@/components/cockpit/ck-primitives";
import { Skeleton } from "@/components/ui/skeleton";
import { motionDuration, MOTION_EASE } from "@/lib/motion-durations";
import { infractionDueLabel, infractionStatusLabel, infractionTypeLabel } from "@/lib/infraction-labels";
import "./infractions-redesign.css";

type Tab =
  | "dashboard"
  | "vehicles"
  | "reservations"
  | "calendar"
  | "maintenance"
  | "clients"
  | "invoices"
  | "blacklist"
  | "settings"
  | "audit"
  | "infractions";

const TYPE_ICONS: Record<string, AppIconName> = {
  speeding: "mileage",
  red_light: "warning",
  parking: "parking",
  accident: "vehicle",
  overload: "weight",
  document: "document",
  other: "help",
};

interface InfractionItem {
  id: string;
  reference: string;
  status: string;
  type: string;
  description?: string | null;
  offenseDate: string;
  offenseLocation?: string | null;
  amount: number;
  amountPaid: number;
  paymentMethod?: string | null;
  paidAt?: string | null;
  paymentReference?: string | null;
  dueDate?: string | null;
  notes?: string | null;
  vehicleId: string;
  driverClientId?: string | null;
  reservationId?: string | null;
  vehicle: { id: string; brand: string; model: string; plate: string; year: number };
  driverClient?: {
    id: string;
    type: string;
    firstName: string;
    lastName: string;
    companyName?: string | null;
    phone?: string | null;
    cin?: string | null;
  } | null;
  reservation?: { id: string; reference: string } | null;
  tasrihDeclaration?: {
    id: string;
    status: string;
    declaredAt?: string | null;
    reference?: string | null;
  } | null;
  // Phase 3 — pièces actives (TasrihDocument, suppression logique exclue).
  _count?: { tasrihDocuments: number };
  lastAction?: { action: string; at: string; label: string } | null;
  createdAt: string;
  updatedAt: string;
}

const SORT_OPTIONS = [
  { value: "offenseDate:desc", label: "Date (récent → ancien)", ar: "التاريخ (الأحدث أولاً)" },
  { value: "offenseDate:asc", label: "Date (ancien → récent)", ar: "التاريخ (الأقدم أولاً)" },
  { value: "dueDate:asc", label: "Échéance (proche → lointaine)", ar: "الاستحقاق (الأقرب أولاً)" },
  { value: "amount:desc", label: "Montant (haut → bas)", ar: "المبلغ (الأعلى أولاً)" },
  { value: "amount:asc", label: "Montant (bas → haut)", ar: "المبلغ (الأقل أولاً)" },
  { value: "status:asc", label: "Statut (A → Z)", ar: "حالة الملف" },
  { value: "reference:asc", label: "Référence (A → Z)", ar: "المرجع" },
];

/* Statut infraction → ton du `StatusBadge` unique (phase 4, étape 10).
   Dérivé de `INFRACTION_STATUS_COLORS` (`lib/infractions.ts`, intouchable) :
   warning → warning, info → info, destructive → danger, success → success,
   muted → neutral. Valeurs affichées strictement identiques. */
const INFRACTION_STATUS_TONE: Record<string, StatusTone> = {
  NEW: "warning",
  DRIVER_IDENTIFICATION: "warning",
  TASRIH_PENDING: "info",
  TASRIH_DECLARED: "info",
  IN_REVIEW: "info",
  CONTESTED: "danger",
  PAYMENT_PENDING: "warning",
  PAID: "success",
  CLOSED: "neutral",
  CANCELLED: "neutral",
};

export function InfractionsView({ onNavigate }: { onNavigate?: (tab: Tab) => void }) {
  const { t: trUi, lang } = useI18n();
  const tx = (fr: string, ar: string) => lang === "ar" ? ar : fr;
  const [items, setItems] = useState<InfractionItem[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(10);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [selected, setSelected] = useState<InfractionItem | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [role, setRole] = useState<string>("");
  // Restitution du focus (a11y) : le formulaire est démonté à la fermeture,
  // Radix ne peut donc pas restituer le focus tout seul — on mémorise le
  // déclencheur à l'ouverture et on y revient.
  const formTriggerRef = useRef<HTMLElement | null>(null);
  const detailTriggerRef = useRef<HTMLElement | null>(null);
  const captureFormTrigger = () => { formTriggerRef.current = document.activeElement as HTMLElement | null; };
  const closeForm = () => { setShowForm(false); requestAnimationFrame(() => formTriggerRef.current?.focus()); };
  const closeDetail = useCallback(() => { setSelected(null); requestAnimationFrame(() => detailTriggerRef.current?.focus()); }, []);

  // Filtres
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [minAmount, setMinAmount] = useState("");
  const [maxAmount, setMaxAmount] = useState("");
  const [groupByType, setGroupByType] = useState(true);
  const [vehicleFilter, setVehicleFilter] = useState("all");
  const [driverFilter, setDriverFilter] = useState("all");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [sort, setSort] = useState("offenseDate:desc");

  const [vehicles, setVehicles] = useState<any[]>([]);
  const [clients, setClients] = useState<any[]>([]);
  const [kpis, setKpis] = useState<{
    toProcess: number;
    tasrihPending: number;
    inProgress: number;
    paymentPending: { count: number; remainingTotal: number };
    closed: number;
  } | null>(null);
  const [summaryError, setSummaryError] = useState(false);
  const [optionsError, setOptionsError] = useState(false);
  const latestSummaryRequest = useRef(0);
  const latestOptionsRequest = useRef(0);

  // Rôle de l'utilisateur (masquage des actions selon les droits API).
  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("/api/auth/me", { credentials: "include" });
        if (res.ok) {
          const data = await res.json();
          if (data?.user) setRole(data.user.role);
        }
      } catch {}
    })();
  }, []);

  const hasFilters = Boolean(search || fromDate || toDate || minAmount || maxAmount || typeFilter !== "all" || statusFilter !== "all" || vehicleFilter !== "all" || driverFilter !== "all");

  const latestRequest = useRef(0);
  const loadData = useCallback(async () => {
    const request = ++latestRequest.current;
    if ([minAmount, maxAmount].some(value => value !== "" && (!/^\d+$/.test(value) || Number(value) > 2147483647)) || (minAmount !== "" && maxAmount !== "" && Number(minAmount) > Number(maxAmount))) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setLoadError(false);
    try {
      const params = new URLSearchParams();
      params.set("page", String(page));
      params.set("pageSize", String(pageSize));
      params.set("sort", sort.split(":")[0]);
      params.set("dir", sort.split(":")[1] || "desc");
      if (statusFilter !== "all") params.set("status", statusFilter);
      if (typeFilter !== "all") params.set("type", typeFilter);
      if (minAmount) params.set("minAmount", minAmount);
      if (maxAmount) params.set("maxAmount", maxAmount);
      if (groupByType) params.set("group", "type");
      if (vehicleFilter !== "all") params.set("vehicleId", vehicleFilter);
      if (driverFilter !== "all") params.set("driverId", driverFilter);
      if (fromDate) params.set("from", fromDate);
      if (toDate) params.set("to", toDate);
      if (search.trim()) params.set("search", search.trim());

      const res = await fetch(`/api/infractions?${params.toString()}`);
      if (!res.ok) throw new Error("Infractions indisponibles");
      {
        const data = await res.json();
        if (request !== latestRequest.current) return;
        setItems(data.items || []);
        setTotal(data.total || 0);
      }
    } catch {
      if (request !== latestRequest.current) return;
      setLoadError(true); } finally {
      if (request === latestRequest.current) setLoading(false);
    }
  }, [page, pageSize, sort, statusFilter, typeFilter, minAmount, maxAmount, groupByType, vehicleFilter, driverFilter, fromDate, toDate, search]);

  useEffect(() => {
    const t = setTimeout(loadData, 200);
    return () => clearTimeout(t);
  }, [loadData]);

  const loadSummary = useCallback(async () => {
    const request = ++latestSummaryRequest.current;
    try {
      const response = await fetch("/api/dashboard");
      if (!response.ok) throw new Error("summary unavailable");
      const data = await response.json();
      if (!data?.infractions) throw new Error("summary unavailable");
      if (request === latestSummaryRequest.current) { setKpis(data.infractions); setSummaryError(false); }
    } catch {
      if (request === latestSummaryRequest.current) { setKpis(null); setSummaryError(true); }
    }
  }, []);

  const loadOptions = useCallback(async () => {
    const request = ++latestOptionsRequest.current;
    try {
      const [vehRes, cliRes] = await Promise.all([fetch("/api/vehicles"), fetch("/api/clients")]);
      if (!vehRes.ok || !cliRes.ok) throw new Error("filter options unavailable");
      const [vehiclesData, clientsData] = await Promise.all([vehRes.json(), cliRes.json()]);
      if (request !== latestOptionsRequest.current) return;
      setVehicles(vehiclesData);
      setClients(clientsData);
      setOptionsError(false);
    } catch { if (request === latestOptionsRequest.current) setOptionsError(true); }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => { void loadSummary(); void loadOptions(); }, 0);
    return () => { window.clearTimeout(timer); latestSummaryRequest.current++; latestOptionsRequest.current++; };
  }, [loadSummary, loadOptions]);

  const invalidAmount = [minAmount, maxAmount].some(value => value !== "" && (!/^\d+$/.test(value) || Number(value) > 2147483647)) || (minAmount !== "" && maxAmount !== "" && Number(minAmount) > Number(maxAmount));
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const groups = groupByType
    ? items.reduce<{ type: string; items: InfractionItem[] }[]>((result, item) => {
        const last = result[result.length - 1];
        if (last?.type === item.type) last.items.push(item);
        else result.push({ type: item.type, items: [item] });
        return result;
      }, [])
    : [{ type: "", items }];
  const canCreate = role === "admin" || role === "agent";
  const canPay = role === "admin" || role === "comptable";

  const inspectStatus = (status: string, label: string) => (
    <button type="button" className="studio-status-link" aria-label={`${tx("Filtrer", "تصفية")} : ${label}`}
      aria-pressed={statusFilter === status}
      onClick={() => { setStatusFilter(statusFilter === status ? "all" : status); setPage(1); }}>
      {statusFilter === status ? tx("Effacer", "مسح") : tx("Voir les dossiers", "عرض الملفات")}
    </button>
  );
  const headerSubtitle = tx("Dossiers de la flotte, déclarations et paiements", "ملفات الأسطول والتصريحات والمدفوعات");
  const headerActions = <div className="flex flex-wrap gap-2">
    {role === "admin" && <DossierTrash module="infractions" onRestored={() => { void loadData(); void loadSummary(); }} />}
    {canCreate && <Button onClick={() => { captureFormTrigger(); setShowForm(true); }} variant="brand"><AppIcon name="add" size="sm" /> {trUi("ui.nouvelle_infraction")}</Button>}
  </div>;

  return (
    <PageShell
      header={<>
        <div className="contents lg:hidden">
          <AppHeader variant="page" title={trUi("nav.infractions")} subtitle={headerSubtitle} mobileActions={headerActions} className="max-lg:mt-1" />
        </div>
        <div className="hidden lg:contents">
          <PageHeaderBanner title={trUi("nav.infractions")} subtitle={headerSubtitle} actions={headerActions} />
        </div>
      </>}
    >

      <section className="workspace-overview" aria-labelledby="infraction-overview-title">
        <div className="workspace-overview-heading">
          <div>
            <p className="infraction-eyebrow">{tx("VOS DOSSIERS", "ملفاتكم")}</p>
            <h2 id="infraction-overview-title">{tx("Que risquez-vous ?", "ما الذي يترتب عليكم؟")}</h2>
            <p>{tx("Synthèse de tous les dossiers de la flotte, indépendamment des filtres. Les points et références légales ne sont pas disponibles sous forme structurée.", "ملخص جميع ملفات الأسطول، دون اعتبار عوامل التصفية. النقاط والمراجع القانونية غير متاحة كبيانات منظمة.")}</p>
          </div>
        </div>
        <div className="infraction-search-wrap">
          <AppIcon name="search" tone="neutral" size="sm" className="absolute start-3 top-1/2 -translate-y-1/2" />
          <Input id="infractions-search" aria-label={tx("Rechercher par type, référence, véhicule, plaque, conducteur ou contrat", "البحث بالنوع أو المرجع أو المركبة أو رقم التسجيل أو السائق أو العقد")}
            placeholder={tx("Référence, type, plaque…", "المرجع، النوع، رقم التسجيل…")}
            value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} className="ps-9" />
        </div>
        <div className="workspace-stats" role="region" aria-label={tx("Synthèse des dossiers", "ملخص الملفات")}>
          <div><span className="workspace-stat-icon"><AppIcon name="attention" size="lg" /></span><span className="infraction-summary-label">{trUi("ui.a_traiter")}</span><strong>{kpis ? kpis.toProcess : "—"}</strong></div>
          <div><span className="workspace-stat-icon"><AppIcon name="payment" size="lg" /></span><span className="infraction-summary-label">{trUi("ui.paiements_en_attente")}</span><strong>{kpis ? kpis.paymentPending.count : "—"}</strong><small>{kpis ? `${formatMAD(kpis.paymentPending.remainingTotal)} ${tx("restants", "متبقية")}` : "—"}</small>{inspectStatus("PAYMENT_PENDING", tx("Paiements en attente", "المدفوعات في الانتظار"))}</div>
          <div><span className="workspace-stat-icon"><AppIcon name="document-signed" size="lg" /></span><span className="infraction-summary-label">{trUi("ui.tasrih_en_attente")}</span><strong>{kpis ? kpis.tasrihPending : "—"}</strong>{inspectStatus("TASRIH_PENDING", tx("Tasrih en attente", "تصريح تسريح في الانتظار"))}</div>
          <div><span className="workspace-stat-icon"><AppIcon name="clock" size="lg" /></span><span className="infraction-summary-label">{trUi("rstatus.active")}</span><strong>{kpis ? kpis.inProgress : "—"}</strong></div>
          <div><span className="workspace-stat-icon"><AppIcon name="checklist-done" size="lg" /></span><span className="infraction-summary-label">{trUi("ui.cloturees")}</span><strong>{kpis ? kpis.closed : "—"}</strong>{inspectStatus("CLOSED", tx("Clôturées", "مغلقة"))}</div>
        </div>
        {summaryError && <p role="alert" className="mt-2 text-sm text-danger-text">{tx("Synthèse indisponible.", "الملخص غير متاح.")} <Button variant="ghost" size="sm" onClick={() => void loadSummary()}>{tx("Réessayer", "إعادة المحاولة")}</Button></p>}
        <details className="infraction-glossary"><summary>{tx("Comprendre les termes", "شرح المصطلحات")}</summary>
          <dl>
            <div><dt>{tx("Échéance", "الاستحقاق")}</dt><dd>{tx("Date de paiement indiquée dans le dossier.", "تاريخ الدفع المسجل في الملف.")}</dd></div>
            <div><dt>{tx("Reste à payer", "المبلغ المتبقي")}</dt><dd>{tx("Montant du dossier diminué des paiements enregistrés.", "مبلغ الملف بعد خصم المدفوعات المسجلة.")}</dd></div>
            <div><dt>Tasrih Saeq</dt><dd>{tx("Déclaration du conducteur sur le portail ; une préparation ne vaut pas déclaration.", "التصريح بالسائق عبر البوابة؛ الإعداد لا يعني إتمام التصريح.")}</dd></div>
          </dl>
        </details>
      </section>

      <FilterBar className="infraction-filters" contentClassName="space-y-3">
        <div className="infraction-filter-heading"><h2>{tx("Affiner les résultats", "تصفية النتائج")}</h2><span>{!loading && !loadError ? `${total} ${tx(total === 1 ? "dossier" : "dossiers", "ملف")}` : ""}</span></div>
        <div className="infraction-filter-grid">
          <Select value={typeFilter} onValueChange={(v) => { setTypeFilter(v); setPage(1); }}>
            <SelectTrigger className="w-full min-w-0" aria-label={tx("Filtrer par type", "تصفية حسب النوع")}><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="all">{tx("Tous les types", "كل الأنواع")}</SelectItem>{INFRACTION_TYPES.map(type => <SelectItem key={type} value={type}>{infractionTypeLabel(type, lang)}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setPage(1); }}>
            <SelectTrigger className="w-full min-w-0" aria-label={trUi("ui.filtrer_par_statut")}><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="all">{trUi("ui.tous_les_statuts")}</SelectItem>{INFRACTION_STATUSES.map(status => <SelectItem key={status} value={status}>{infractionStatusLabel(status, lang)}</SelectItem>)}</SelectContent>
          </Select>
          <Select value={sort} onValueChange={(value) => { setSort(value); setPage(1); }}>
            <SelectTrigger className="w-full min-w-0" aria-label={trUi("ui.trier_la_liste")}><SelectValue /></SelectTrigger>
            <SelectContent>{SORT_OPTIONS.map(option => <SelectItem key={option.value} value={option.value}>{lang === "ar" ? option.ar : option.label}</SelectItem>)}</SelectContent>
          </Select>
          <label className="infraction-money-filter"><span>{tx("Montant min. (MAD)", "المبلغ الأدنى (درهم)")}</span><Input type="number" min="0" max="2147483647" step="1" inputMode="numeric" value={minAmount} aria-invalid={invalidAmount} onChange={e => { setMinAmount(e.target.value); setPage(1); }} /></label>
          <label className="infraction-money-filter"><span>{tx("Montant max. (MAD)", "المبلغ الأقصى (درهم)")}</span><Input type="number" min="0" max="2147483647" step="1" inputMode="numeric" value={maxAmount} aria-invalid={invalidAmount} onChange={e => { setMaxAmount(e.target.value); setPage(1); }} /></label>
        </div>
        {invalidAmount && <p role="alert" className="text-sm text-destructive">{tx("Saisissez des montants entiers valides : le minimum doit être inférieur ou égal au maximum.", "أدخل مبالغ صحيحة؛ يجب ألا يتجاوز الحد الأدنى الحد الأقصى.")}</p>}
        <label className="infraction-group-toggle"><input type="checkbox" checked={groupByType} onChange={e => { setGroupByType(e.target.checked); setPage(1); }} />{tx("Regrouper par type (tri dans chaque groupe)", "التجميع حسب النوع (الترتيب داخل كل مجموعة)")}</label>
        <details className="infraction-more-filters"><summary>{tx("Véhicule, conducteur et période", "المركبة والسائق والفترة")}</summary>
          {optionsError && <p role="alert" className="text-sm text-destructive">{tx("Véhicules ou conducteurs indisponibles.", "تعذر تحميل المركبات أو السائقين.")} <Button variant="ghost" size="sm" onClick={() => void loadOptions()}>{tx("Réessayer", "إعادة المحاولة")}</Button></p>}
          <div className="infraction-extra-grid">
            <Select value={vehicleFilter} onValueChange={(v) => { setVehicleFilter(v); setPage(1); }}>
              <SelectTrigger className="w-full min-w-0" aria-label={trUi("ui.filtrer_par_vehicule")}><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="all">{trUi("ui.tous_les_vehicules")}</SelectItem>{vehicles.map(v => <SelectItem key={v.id} value={v.id}>{v.brand} {v.model} · {v.plate}</SelectItem>)}</SelectContent>
            </Select>
            <Select value={driverFilter} onValueChange={(v) => { setDriverFilter(v); setPage(1); }}>
              <SelectTrigger className="w-full min-w-0" aria-label={trUi("ui.filtrer_par_conducteur")}><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="all">{trUi("ui.tous_les_conducteurs")}</SelectItem>{clients.map(c => <SelectItem key={c.id} value={c.id}>{clientDisplayName(c)}</SelectItem>)}</SelectContent>
            </Select>
            <label className="infraction-money-filter"><span>{trUi("ui.debut_de_la_periode")}</span><Input type="date" id="infractions-from" value={fromDate} onChange={e => { setFromDate(e.target.value); setPage(1); }} /></label>
            <label className="infraction-money-filter"><span>{trUi("ui.fin_de_la_periode")}</span><Input type="date" id="infractions-to" value={toDate} onChange={e => { setToDate(e.target.value); setPage(1); }} /></label>
          </div>
        </details>
        {hasFilters && <Button variant="ghost" size="sm" onClick={() => { setStatusFilter("all"); setTypeFilter("all"); setMinAmount(""); setMaxAmount(""); setVehicleFilter("all"); setDriverFilter("all"); setFromDate(""); setToDate(""); setSearch(""); setPage(1); }}>{trUi("ui.reinitialiser")}</Button>}
      </FilterBar>

      {/* Liste */}
      {invalidAmount ? null : loading ? (
        <div className="space-y-3" role="status" aria-busy="true" aria-label={trUi("ui.chargement_des_infractions")}>
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
      ) : loadError ? (
        <SectionLoadError title={trUi("ui.infractions_indisponibles")} onRetry={loadData} />
      ) : items.length === 0 ? (
        <EmptyState
          icon="mileage"
          title={trUi("ui.aucune_infraction")}
          description={hasFilters ? tx("Aucun résultat pour ces filtres. Modifiez les critères ou réinitialisez-les.", "لا نتائج لهذه التصفية. غيّر المعايير أو أعد ضبطها.") : tx("Enregistrez une contravention pour suivre son dossier.", "سجّل مخالفة لمتابعة ملفها.")}
        />
      ) : (
        <div className="space-y-5">
          {groups.map(group => <section key={group.type || "all"} className="space-y-3">
            {groupByType && <h2 className="infraction-group-title">{infractionTypeLabel(group.type, lang)}</h2>}
            {group.items.map(i => <InfractionCard key={i.id} infraction={i} onClick={() => { detailTriggerRef.current = document.activeElement as HTMLElement | null; setSelected(i); }} canPay={canPay} />)}
          </section>)}
        </div>
      )}

      {/* Pagination */}
      {!invalidAmount && !loadError && totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="h-meta text-muted-foreground">
            {trUi("ui.page")} {page} / {totalPages} · {total} dossiers
          </p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              <AppIcon name="chevron-left" size="sm" /> {trUi("ui.precedent")}
            </Button>
            <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
              {trUi("ui.suivant")} <AppIcon name="chevron-right" size="sm" />
            </Button>
          </div>
        </div>
      )}

      {/* Modales */}
      {showForm && (
        <InfractionFormDialog
          vehicles={vehicles}
          clients={clients}
          onClose={closeForm}
          onSaved={(created) => {
            setShowForm(false);
            loadData();
            void loadSummary();
            if (created) { detailTriggerRef.current = formTriggerRef.current; setSelected(created); }
          }}
        />
      )}

      {selected && (
        <InfractionDetailDialog
          initial={selected}
          role={role}
          onClose={closeDetail}
          onChanged={() => { loadData(); void loadSummary(); }}
          onNavigate={onNavigate}
        />
      )}
    </PageShell>
  );
}

function InfractionCard({ infraction: i, onClick, canPay }: { infraction: InfractionItem; onClick: () => void; canPay: boolean }) {
  const { t: trUi, lang } = useI18n();
  const tx = (fr: string, ar: string) => lang === "ar" ? ar : fr;
  const typeIcon = TYPE_ICONS[i.type] ?? "help";
  const status = infractionStatusLabel(i.status, lang);
  const typeLabel = infractionTypeLabel(i.type, lang);
  const days = i.dueDate ? daysUntil(i.dueDate) : null;
  const open = !["CLOSED", "CANCELLED", "PAID"].includes(i.status);
  const remaining = i.amount - i.amountPaid;

  return <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: motionDuration("fast"), ease: MOTION_EASE }}>
    <Card className="infraction-result cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/45" style={{ borderBlockStart: "1px solid var(--ds-line)" }} onClick={onClick} role="button" tabIndex={0}
      aria-label={`${tx("Ouvrir le dossier", "فتح الملف")} ${i.reference} — ${typeLabel}, ${tx("statut", "الحالة")} : ${status}. ${tx("Montant du dossier", "مبلغ الملف")} : ${formatMAD(i.amount)}. ${tx("Payé", "المدفوع")} : ${formatMAD(i.amountPaid)}. ${tx("Reste", "المتبقي")} : ${formatMAD(remaining)}. ${i.vehicle.brand} ${i.vehicle.model}, ${i.vehicle.plate}. ${i.description || tx("Aucune description saisie", "لم يتم إدخال وصف")}. ${tx("Points, sanctions complémentaires et référence légale : données structurées indisponibles", "النقاط والعقوبات الإضافية والمرجع القانوني: بيانات منظمة غير متاحة")}.`}
      onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onClick(); } }}>
      <div className="infraction-result-main">
        <div className="infraction-result-heading">
          <IconTile name={typeIcon} tone="neutral" />
          <div className="min-w-0 flex-1"><p className="infraction-result-ref">{tx("Dossier", "الملف")} <bdi>{i.reference}</bdi></p><h3>{typeLabel}</h3></div>
          <StatusBadge tone={INFRACTION_STATUS_TONE[i.status] ?? "neutral"} label={`${tx("Statut", "الحالة")} : ${status}`} />
        </div>
        <p className="infraction-result-description">{i.description || tx("Aucune description saisie", "لم يتم إدخال وصف")}</p>
        <div className="infraction-result-meta">
          <span><AppIcon name="vehicle" size="sm" /> {i.vehicle.brand} {i.vehicle.model} <PlateBadge plate={i.vehicle.plate} compact /></span>
          <span><AppIcon name="client" size="sm" /> {i.driverClient ? clientDisplayName(i.driverClient) : trUi("ui.conducteur_a_identifier")}</span>
          <span><AppIcon name="calendar" size="sm" /> {formatDate(i.offenseDate)}</span>
          {i.reservation && <span>{tx("Contrat", "العقد")} <bdi>{i.reservation.reference}</bdi></span>}
        </div>
        <div className="infraction-result-legal">{tx("Points, sanctions complémentaires et référence légale : données structurées indisponibles.", "النقاط والعقوبات الإضافية والمرجع القانوني: بيانات منظمة غير متاحة.")}</div>
      </div>
      <div className="infraction-result-aside">
        <div><span>{tx("Montant du dossier", "مبلغ الملف")}</span><strong>{formatMAD(i.amount)}</strong></div>
        {i.amountPaid > 0 && <p>{tx("Payé", "المدفوع")} {formatMAD(i.amountPaid)} · {tx("Reste", "المتبقي")} {formatMAD(remaining)}</p>}
        {i.dueDate && open && <p>{tx("Échéance", "الاستحقاق")} {formatDate(i.dueDate)} {days !== null && <StatusBadge tone={urgencyClass(days).replace("tone-", "") as StatusTone} label={infractionDueLabel(days, lang)} />}</p>}
        {canPay && remaining > 0 && i.status === "PAYMENT_PENDING" && <StatusBadge tone="warning" dot={false} label={`${formatMAD(remaining)} ${tx("à encaisser", "للتحصيل")}`} />}
        <span className="infraction-result-open">{tx("Voir le dossier", "عرض الملف")} <AppIcon name="chevron-right" size="sm" className="rtl:-scale-x-100" /></span>
      </div>
    </Card>
  </motion.div>;
}

function InfractionFormDialog({
  vehicles,
  clients,
  onClose,
  onSaved,
}: {
  vehicles: any[];
  clients: any[];
  onClose: () => void;
  onSaved: (created: InfractionItem | null) => void;
}) {
  const { t: trUi , lang } = useI18n();
  const [saving, setSaving] = useState(false);

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSaving(true);
    const formData = new FormData(e.currentTarget);
    const raw = Object.fromEntries(formData.entries());
    const str = (v: FormDataEntryValue | undefined) => (typeof v === "string" ? v : "");
    const data: Record<string, string> = {
      type: str(raw.type),
      description: str(raw.description),
      offenseDate: str(raw.offenseDate),
      offenseLocation: str(raw.offenseLocation),
      amount: str(raw.amount),
      dueDate: str(raw.dueDate),
      notes: str(raw.notes),
      vehicleId: str(raw.vehicleId),
      driverClientId: str(raw.driverClientId),
    };

    try {
      const res = await fetch("/api/infractions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: data.type,
          description: data.description || null,
          offenseDate: data.offenseDate ? new Date(data.offenseDate).toISOString() : undefined,
          offenseLocation: data.offenseLocation || null,
          amount: Number(data.amount),
          dueDate: data.dueDate ? new Date(data.dueDate).toISOString() : null,
          notes: data.notes || null,
          vehicleId: data.vehicleId,
          driverClientId: data.driverClientId || null,
        }),
      });
      if (res.ok) {
        const created = await res.json();
        if (created?.contractConfirmationRequired) {
          toast.warning(
            `Plusieurs contrats recouvrent la date : choisissez le contrat exact dans le dossier (${created.contractConfirmationRequired.length} candidats).`
          );
        }
        toast.success(trUi("message.infraction_enregistree"));
        onSaved(created?.infraction || null);
      } else {
        const err = await res.json();
        toast.error(localizeApiError(err.error, lang) || trUi("message.erreur_lors_de_la_creation"));
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent layout="sections" className="max-w-2xl max-h-[90vh] w-[95vw] sm:w-auto overflow-y-auto scrollbar-thin">
        <DialogHeader>
          <DialogTitle>{trUi("ui.nouvelle_infraction")}</DialogTitle>
          <DialogDescription>
            {trUi("ui.enregistrez_la_contravention_le_contrat_est_detecte_automati")}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} data-dialog-form="">
          <DialogBody className="space-y-4">
          <FormSection icon="infraction" title={{ fr: "Infraction", ar: "المخالفة" }}>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="infraction-create-type">{trUi("ui.type_d_infraction")}</Label>
              <Select name="type" defaultValue="speeding">
                <SelectTrigger id="infraction-create-type" className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {INFRACTION_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>{infractionTypeLabel(t, lang)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="infraction-create-vehicle">{trUi("ui.vehicule_a16214")}</Label>
              <Select name="vehicleId" required>
                <SelectTrigger id="infraction-create-vehicle" aria-required="true" className="w-full"><SelectValue placeholder={trUi("ui.selectionner")} /></SelectTrigger>
                <SelectContent>
                  {vehicles.map((v) => (
                    <SelectItem key={v.id} value={v.id}>{v.brand} {v.model} · {v.plate}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="infraction-create-offenseDate">{trUi("ui.date_et_heure_de_l_infraction")}</Label>
              <Input type="datetime-local" id="infraction-create-offenseDate" name="offenseDate" required aria-required="true" defaultValue={new Date().toISOString().slice(0, 16)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="infraction-create-location">{trUi("ui.lieu")}</Label>
              <Input id="infraction-create-location" name="offenseLocation" placeholder={trUi("ui.route_ville_borne")} />
            </div>
          </div>

          </FormSection>
          <FormSection icon="wallet" title={{ fr: "Montant et échéance", ar: "المبلغ والأجل" }}>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="infraction-create-amount">{trUi("ui.montant_mad_b46a94")}</Label>
              <Input type="number" inputMode="decimal" id="infraction-create-amount" name="amount" min="0" required aria-required="true" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="infraction-create-dueDate">{trUi("ui.echeance_de_paiement")}</Label>
              <Input type="date" id="infraction-create-dueDate" name="dueDate" />
            </div>
          </div>
          </FormSection>
          <FormSection icon="client" title={{ fr: "Conducteur", ar: "السائق" }}>
            <div className="space-y-1.5">
              <Label htmlFor="infraction-create-driver">{trUi("ui.conducteur_si_identifie")}</Label>
              <Select name="driverClientId">
                <SelectTrigger id="infraction-create-driver" className="w-full"><SelectValue placeholder={trUi("ui.a_identifier")} /></SelectTrigger>
                <SelectContent>
                  {clients.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{clientDisplayName(c)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </FormSection>

          <FormSection icon="document" title={{ fr: "Notes", ar: "ملاحظات" }}>
          <div className="space-y-1.5">
            <Label htmlFor="infraction-create-description">{trUi("ui.description")}</Label>
            <Textarea id="infraction-create-description" name="description" rows={2} placeholder={trUi("ui.details_de_la_contravention")} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="infraction-create-notes">{trUi("ui.notes_internes")}</Label>
            <Textarea id="infraction-create-notes" name="notes" rows={2} placeholder={trUi("ui.contexte_observations")} />
          </div>

          </FormSection>
          </DialogBody>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>{trUi("common.cancel")}</Button>
            <Button type="submit" disabled={saving} aria-busy={saving}>
              {saving ? "Enregistrement..." : "Enregistrer"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
