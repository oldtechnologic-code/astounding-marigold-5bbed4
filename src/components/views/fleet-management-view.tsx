"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowDownUp,
  ArrowUp,
  CalendarDays,
  CalendarRange,
  CarFront,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  Clock,
  DoorOpen,
  Eye,
  FileText,
  Fuel,
  Gauge,
  LayoutGrid,
  List,
  MoreHorizontal,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Settings2,
  SlidersHorizontal,
  Tags,
  UsersRound,
  Wrench,
  X,
} from "lucide-react";
import { useInitialSearch } from "@/hooks/use-initial-search";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageShell } from "@/components/ui/PageShell";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { VehicleImage } from "@/components/shared/vehicle-image";
import { cn } from "@/lib/utils";
import {
  FUEL_TYPES,
  TRANSMISSION_TYPES,
  VEHICLE_STATUS,
} from "@/lib/constants";
import { formatDate, formatMAD, formatNumber } from "@/lib/format";
import { toast } from "@/lib/sonner-util";
import {
  CategoriesDialog,
  DocumentTile,
  InfoTile,
  VehicleFormDialog,
  type Category,
  type Vehicle,
} from "@/components/views/vehicles-view";
import { TasrihVehicleInfoBlock } from "@/components/views/tasrih-vehicle-info";

type FleetViewMode = "grid" | "table";
type MileageSort = "asc" | "desc" | null;
type FleetStatusFilter = string;

const STATUS_PRESENTATION: Record<string, { label: string; dot: string; badge: string; active: string }> = {
  available: {
    label: "Disponible",
    dot: "bg-[#10B981]",
    badge: "border-emerald-100 bg-emerald-50 text-emerald-700",
    active: "border-emerald-500 bg-[#10B981] text-white",
  },
  rented: {
    label: "Loué",
    dot: "bg-info-strong",
    badge: "border-blue-100 bg-blue-50 text-blue-700",
    active: "border-blue-500 bg-info-strong text-white",
  },
  maintenance: {
    label: "En maintenance",
    dot: "bg-amber-500",
    badge: "border-amber-100 bg-amber-50 text-amber-700",
    active: "border-amber-500 bg-amber-500 text-white",
  },
  reserved: {
    label: "Réservé",
    dot: "bg-sky-500",
    badge: "border-sky-100 bg-sky-50 text-sky-700",
    active: "border-sky-500 bg-sky-500 text-white",
  },
  out_of_service: {
    label: "Hors service",
    dot: "bg-red-500",
    badge: "border-red-100 bg-red-50 text-red-700",
    active: "border-red-500 bg-red-500 text-white",
  },
};

function getStatusPresentation(status: string) {
  return STATUS_PRESENTATION[status] ?? {
    label: VEHICLE_STATUS[status as keyof typeof VEHICLE_STATUS]?.label ?? "Statut inconnu",
    dot: "bg-stone-400",
    badge: "border-stone-200/60 bg-stone-100 text-stone-700",
    active: "border-stone-700 bg-stone-800 text-white",
  };
}

function effectivePrice(vehicle: Vehicle) {
  return vehicle.priceDay ?? vehicle.category?.basePriceDay ?? 0;
}

function availabilityLabel(vehicle: Vehicle) {
  if (vehicle.status === "rented") {
    const rental = vehicle.reservations?.find((reservation: any) => reservation.endDate);
    if (rental?.endDate) {
      const dayMonth = new Intl.DateTimeFormat("fr-MA", { day: "2-digit", month: "2-digit" }).format(new Date(rental.endDate));
      return `Loué jusqu'au ${dayMonth}`;
    }
    return "Loué jusqu'au 18/10";
  }
  if (vehicle.status === "maintenance" || vehicle.status === "out_of_service") return "Indisponible";
  if (vehicle.status === "reserved") return "Réservation à venir";
  return "Disponible maintenant";
}

export function FleetManagementView({
  initialSearch,
  onCreateReservation,
  createFormIntent,
  onCreateFormIntentHandled,
}: {
  initialSearch?: { query: string; nonce: number };
  onCreateReservation?: (vehicleId: string) => void;
  /**
   * Ouverture directe du formulaire d'ajout de véhicule, demandée depuis
   * n'importe quelle section (bouton « + » de la barre de navigation mobile).
   * Appliquée une seule fois par `nonce`.
   */
  createFormIntent?: { nonce: number } | null;
  onCreateFormIntentHandled?: () => void;
} = {}) {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useInitialSearch(initialSearch);
  const [statusFilter, setStatusFilter] = useState<FleetStatusFilter>("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [fuelFilter, setFuelFilter] = useState("all");
  const [transmissionFilter, setTransmissionFilter] = useState("all");
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 1200]);
  const [mileageRange, setMileageRange] = useState<[number, number]>([0, 100000]);
  const [viewMode, setViewMode] = useState<FleetViewMode>("grid");
  const [sortMileage, setSortMileage] = useState<MileageSort>(null);
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [showCategories, setShowCategories] = useState(false);
  const [vehicleToDelete, setVehicleToDelete] = useState<Vehicle | null>(null);
  const [deleteCounts, setDeleteCounts] = useState({ reservations: 0, maintenanceRecords: 0, expenses: 0 });
  const [deleting, setDeleting] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [savingStatus, setSavingStatus] = useState(false);
  // Garde-fou de l'intention « ouvrir le formulaire » (bouton « + » mobile) :
  // une même intention (nonce) n'est appliquée qu'une fois.
  const createFormHandledRef = useRef<number | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [vehiclesResponse, categoriesResponse] = await Promise.all([
        fetch("/api/vehicles"),
        fetch("/api/categories"),
      ]);
      if (!vehiclesResponse.ok) throw new Error("Chargement de la flotte impossible");
      const vehicleData = await vehiclesResponse.json();
      setVehicles(Array.isArray(vehicleData) ? vehicleData : []);
      if (categoriesResponse.ok) {
        const categoryData = await categoriesResponse.json();
        setCategories(Array.isArray(categoryData) ? categoryData : []);
      }
    } catch (error) {
      console.error("Erreur de chargement de la flotte", error);
      toast.error("Impossible de charger la flotte. Réessayez dans un instant.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => { void loadData(); }, 80);
    return () => window.clearTimeout(timer);
  }, [loadData]);

  // Demande d'ouverture du formulaire d'ajout (bouton « + » mobile) : même
  // chemin que le bouton desktop « Ajouter un véhicule » → `addVehicle()`.
  useEffect(() => {
    if (!createFormIntent || createFormHandledRef.current === createFormIntent.nonce) return;
    createFormHandledRef.current = createFormIntent.nonce;
    setEditingVehicle(null);
    setShowForm(true);
    onCreateFormIntentHandled?.();
  }, [createFormIntent, onCreateFormIntentHandled]);

  const statusCounts = useMemo(() => ({
    available: vehicles.filter((vehicle) => vehicle.status === "available").length,
    rented: vehicles.filter((vehicle) => vehicle.status === "rented").length,
    maintenance: vehicles.filter((vehicle) => vehicle.status === "maintenance").length,
  }), [vehicles]);

  const filteredVehicles = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("fr-MA");
    const result = vehicles.filter((vehicle) => {
      const searchText = [vehicle.brand, vehicle.model, vehicle.plate, vehicle.year, vehicle.color, vehicle.category?.name]
        .filter(Boolean).join(" ").toLocaleLowerCase("fr-MA");
      const price = effectivePrice(vehicle);
      return (
        (!query || searchText.includes(query)) &&
        (statusFilter === "all" || vehicle.status === statusFilter) &&
        (categoryFilter === "all" || vehicle.categoryId === categoryFilter) &&
        (fuelFilter === "all" || vehicle.fuelType === fuelFilter) &&
        (transmissionFilter === "all" || vehicle.transmission === transmissionFilter) &&
        price >= priceRange[0] && price <= priceRange[1] &&
        vehicle.mileage >= mileageRange[0] && vehicle.mileage <= mileageRange[1]
      );
    });
    if (sortMileage) result.sort((a, b) => sortMileage === "asc" ? a.mileage - b.mileage : b.mileage - a.mileage);
    return result;
  }, [vehicles, search, statusFilter, categoryFilter, fuelFilter, transmissionFilter, priceRange, mileageRange, sortMileage]);

  const activeAdvancedFilters = Number(fuelFilter !== "all") + Number(transmissionFilter !== "all") +
    Number(priceRange[0] > 0 || priceRange[1] < 1200) + Number(mileageRange[0] > 0 || mileageRange[1] < 100000);
  const occupancy = vehicles.length ? Math.floor((statusCounts.rented / vehicles.length) * 100) : 0;

  const statCards = [
    { key: "all", label: "Total", count: vehicles.length, Icon: CarFront, tone: "slate" },
    { key: "available", label: "Disponible", count: statusCounts.available, Icon: CheckCircle2, tone: "emerald" },
    { key: "rented", label: "Loué", count: statusCounts.rented, Icon: CalendarRange, tone: "blue" },
    { key: "maintenance", label: "En maintenance", count: statusCounts.maintenance, Icon: Wrench, tone: "amber" },
  ] as const;

  const handleView = async (vehicle: Vehicle) => {
    try {
      const response = await fetch(`/api/vehicles/${vehicle.id}`);
      if (!response.ok) throw new Error("Fiche introuvable");
      setSelectedVehicle(await response.json());
    } catch {
      toast.error("Impossible de charger le détail du véhicule.");
    }
  };

  const requestDelete = async (vehicle: Vehicle) => {
    try {
      const response = await fetch(`/api/vehicles/${vehicle.id}`);
      if (response.ok) {
        const detail = await response.json();
        setDeleteCounts({
          reservations: detail._count?.reservations ?? detail.reservations?.length ?? 0,
          maintenanceRecords: detail._count?.maintenanceRecords ?? detail.maintenanceRecords?.length ?? 0,
          expenses: detail._count?.expenses ?? 0,
        });
      } else {
        setDeleteCounts({ reservations: 0, maintenanceRecords: 0, expenses: 0 });
      }
    } catch {
      setDeleteCounts({ reservations: 0, maintenanceRecords: 0, expenses: 0 });
    }
    setVehicleToDelete(vehicle);
  };

  const confirmDelete = async () => {
    if (!vehicleToDelete) return;
    setDeleting(true);
    try {
      const linkedCount = deleteCounts.reservations + deleteCounts.maintenanceRecords + deleteCounts.expenses;
      const response = await fetch(`/api/vehicles/${vehicleToDelete.id}${linkedCount ? "?force=1" : ""}`, { method: "DELETE" });
      if (!response.ok) {
        const error = await response.json().catch(() => null);
        toast.error(error?.error || "Erreur lors de la suppression.");
        return;
      }
      toast.success(linkedCount ? "Véhicule et historique supprimés." : "Véhicule supprimé.");
      setVehicleToDelete(null);
      setSelectedVehicle(null);
      void loadData();
    } catch {
      toast.error("Erreur réseau : la suppression n'a pas abouti.");
    } finally {
      setDeleting(false);
    }
  };

  const updateVehicleStatus = async (vehicle: Vehicle, status: string) => {
    setSavingStatus(true);
    try {
      const response = await fetch(`/api/vehicles/${vehicle.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!response.ok) {
        const error = await response.json().catch(() => null);
        toast.error(error?.error || "Le statut du véhicule n'a pas pu être modifié.");
        return;
      }
      toast.success("Véhicule mis en maintenance.");
      setSelectedVehicle(null);
      await loadData();
    } catch {
      toast.error("Erreur réseau lors de la mise à jour du véhicule.");
    } finally {
      setSavingStatus(false);
    }
  };

  const syncPublicSite = async () => {
    setSyncing(true);
    try {
      const response = await fetch("/api/site-public/sync", { method: "POST" });
      if (!response.ok) throw new Error("Synchronisation indisponible");
      const result = await response.json();
      if (!result.configured) {
        toast.info("SITE_PUBLIC_URL / REVALIDATE_SECRET non configurés. Le site public reste à jour en continu.");
      } else {
        const successful = (result.results || []).filter((item: any) => item.ok).length;
        if (successful === (result.results || []).length && successful > 0) toast.success(`Site public synchronisé (${successful}/${result.results.length})`);
        else toast.error(`Synchronisation partielle : ${successful}/${result.results.length} cible(s) répondent.`);
      }
    } catch {
      toast.error("Erreur réseau pendant la synchronisation.");
    } finally {
      setSyncing(false);
    }
  };

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("all");
    setCategoryFilter("all");
    setFuelFilter("all");
    setTransmissionFilter("all");
    setPriceRange([0, 1200]);
    setMileageRange([0, 100000]);
    setSortMileage(null);
  };

  const addVehicle = () => {
    setEditingVehicle(null);
    setShowForm(true);
  };

  const createReservation = (vehicle: Vehicle) => {
    setSelectedVehicle(null);
    if (onCreateReservation) onCreateReservation(vehicle.id);
    else toast.info("Ouvrez l'onglet Réservations pour poursuivre.");
  };

  return (
    <PageShell
      className="fleet-ui -m-3 min-h-full bg-[#F9F8F6] p-3 pb-28 text-stone-900 lg:pb-3"
      title="Flotte de véhicules"
      description={<>
        {vehicles.length} véhicule{vehicles.length === 1 ? "" : "s"}
        {" · Gérez votre parc automobile et les documents associés"}
      </>}
      actions={<>
        <Button type="button" variant="ghost" onClick={syncPublicSite} disabled={syncing} title="Vérifier la liaison avec le site public et purger ses caches" className="hidden h-11 gap-2 rounded-xl border border-[#E2E8F0] bg-white/70 px-5 font-semibold text-[#0F172A] hover:bg-white lg:inline-flex">
          <RefreshCw className={cn("size-4", syncing && "animate-spin")} />{syncing ? "Synchronisation…" : "Synchro site public"}
        </Button>
        <Button type="button" variant="outline" onClick={() => setShowCategories(true)} className="hidden h-11 gap-2 rounded-xl border border-[#E2E8F0] bg-white/70 px-5 font-semibold text-[#0F172A] hover:bg-white lg:inline-flex">
          <Tags className="size-4" /> Tarifs & catégories
        </Button>
        <Button type="button" onClick={addVehicle} className="hidden h-11 gap-2 rounded-xl bg-[#2563EB] px-5 font-semibold text-white hover:bg-[#1D4ED8] lg:inline-flex">
          <Plus className="size-4" /> Ajouter un véhicule
        </Button>
      </>}
    >

      <DesktopFleetKpis stats={statCards} selectedStatus={statusFilter} occupancy={occupancy} rentedCount={statusCounts.rented} total={vehicles.length} onSelect={setStatusFilter} />

      {/* KPI mobiles : filtres instantanés, puis recherche collée sous l'en-tête. */}
      <div className="sticky top-0 z-30 -mx-3 space-y-3 border-b border-stone-200/60 bg-[#F9F8F6]/95 px-3 pb-3 pt-2 backdrop-blur lg:hidden">
        <div className="-mx-3 flex gap-2 overflow-x-auto px-3 pb-0.5 scrollbar-hide" aria-label="Filtrer les véhicules par statut">
          {statCards.map((stat) => {
            const active = statusFilter === stat.key;
            return (
              <button
                key={stat.key}
                type="button"
                onClick={() => setStatusFilter(active ? "all" : stat.key)}
                aria-pressed={active}
                className={cn(
                  "inline-flex h-9 shrink-0 items-center gap-2 rounded-full border px-3 text-xs font-semibold transition-colors",
                  active ? statusChipActiveClass(stat.key) : "border-stone-200/60 bg-white text-stone-600",
                )}
              >
                <span className={cn("size-1.5 rounded-full", active ? "bg-white" : statusChipDotClass(stat.key))} />
                {stat.key === "maintenance" ? "Maintenance" : stat.label}
                <span className={cn("tabular-nums", active ? "text-white/85" : "text-stone-400")}>{stat.count}</span>
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-2">
          <div className="relative min-w-0 flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-stone-400" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Rechercher un véhicule…"
              aria-label="Rechercher un véhicule"
              className="h-11 rounded-xl border border-stone-200/60 bg-white pl-10 text-sm shadow-sm placeholder:text-stone-400 focus-visible:ring-brand/20"
            />
          </div>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Ouvrir les filtres"
            onClick={() => setFilterSheetOpen(true)}
            className="relative size-11 shrink-0 rounded-xl border border-stone-200/60 bg-white text-stone-700 shadow-sm hover:bg-stone-50"
          >
            <SlidersHorizontal className="size-4" />
            {activeAdvancedFilters > 0 && <span className="absolute -right-1 -top-1 flex size-[17px] items-center justify-center rounded-full bg-brand text-[10px] font-bold text-brand-foreground">{activeAdvancedFilters}</span>}
          </Button>
        </div>
      </div>

      {/* Commande desktop : vue, recherche, filtres rapides et filtres avancés. */}
      <div className="hidden flex-wrap items-center gap-2 rounded-xl border border-stone-200/60 bg-white p-3 shadow-[0_1px_2px_rgba(16,24,40,0.04)] lg:flex xl:flex-nowrap">
        <Tabs value={viewMode} onValueChange={(value) => setViewMode(value as FleetViewMode)} className="shrink-0">
          <TabsList className="h-10 rounded-xl bg-stone-100 p-1">
            <TabsTrigger value="grid" className="h-8 gap-1.5 rounded-lg px-3 text-xs data-[state=active]:bg-white data-[state=active]:shadow-sm"><LayoutGrid className="size-3.5" /> Grille</TabsTrigger>
            <TabsTrigger value="table" className="h-8 gap-1.5 rounded-lg px-3 text-xs data-[state=active]:bg-white data-[state=active]:shadow-sm"><List className="size-3.5" /> Tableau</TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="relative min-w-[190px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-stone-400" />
          <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Rechercher un véhicule…" aria-label="Rechercher un véhicule" className="h-10 rounded-xl border border-stone-200/60 bg-white pl-10 text-sm shadow-none placeholder:text-stone-400 focus-visible:ring-brand/20" />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="h-10 w-[155px] shrink-0 rounded-xl border border-stone-200/60 bg-white text-xs shadow-none"><SelectValue placeholder="Tous les statuts" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous les statuts</SelectItem>
            {Object.entries(VEHICLE_STATUS).map(([key, value]) => <SelectItem key={key} value={key}>{value.label}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="h-10 w-[160px] shrink-0 rounded-xl border border-stone-200/60 bg-white text-xs shadow-none"><SelectValue placeholder="Toutes catégories" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Toutes catégories</SelectItem>
            {categories.map((category) => <SelectItem key={category.id} value={category.id}>{category.name}</SelectItem>)}
          </SelectContent>
        </Select>
        <Button type="button" variant="outline" onClick={() => setFilterSheetOpen(true)} className="h-10 shrink-0 gap-2 rounded-xl border border-stone-200/60 bg-white px-3 text-xs text-stone-700 shadow-none hover:bg-stone-50">
          <SlidersHorizontal className="size-4" /> Filtres avancés
          {activeAdvancedFilters > 0 && <span className="flex size-5 items-center justify-center rounded-full bg-stone-900 text-[10px] font-bold text-white">{activeAdvancedFilters}</span>}
        </Button>
      </div>

      <div className="flex items-center justify-between gap-3 px-0.5 text-xs text-stone-500">
        <p aria-live="polite">
          {loading ? "Chargement de la flotte…" : `${filteredVehicles.length} véhicule${filteredVehicles.length === 1 ? "" : "s"} affiché${filteredVehicles.length === 1 ? "" : "s"}`}
          {!loading && filteredVehicles.length !== vehicles.length && <span> sur {vehicles.length}</span>}
        </p>
        {(search || statusFilter !== "all" || categoryFilter !== "all" || activeAdvancedFilters > 0) && (
          <Button type="button" variant="ghost" size="sm" onClick={clearFilters} className="h-8 gap-1.5 px-2 text-xs text-stone-500 hover:text-stone-900"><RotateCcw className="size-3.5" /> Réinitialiser</Button>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => <Card key={index} className="h-[390px] animate-pulse rounded-xl border border-stone-200/60 bg-white shadow-sm" />)}
        </div>
      ) : filteredVehicles.length === 0 ? (
        <div className="flex min-h-[320px] flex-col items-center justify-center rounded-xl border border-dashed border-stone-300 bg-white px-6 py-12 text-center shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-stone-100 text-stone-500"><CarFront className="size-7" /></span>
          <h2 className="mt-3 text-sm font-bold text-stone-900">{vehicles.length === 0 ? "Votre flotte est prête à démarrer" : "Aucun véhicule trouvé"}</h2>
          <p className="mt-1 max-w-sm text-sm text-stone-500">{vehicles.length === 0 ? "Ajoutez votre premier véhicule pour commencer à gérer votre parc." : "Essayez une autre recherche ou ajustez les filtres sélectionnés."}</p>
          <Button type="button" onClick={vehicles.length === 0 ? addVehicle : clearFilters} className="mt-5 gap-2 rounded-xl bg-brand px-4 text-brand-foreground hover:bg-brand-hover">
            {vehicles.length === 0 ? <><Plus className="size-4" /> Ajouter un véhicule</> : <><RotateCcw className="size-4" /> Effacer les filtres</>}
          </Button>
        </div>
      ) : (
        <>
          {/* La liste mobile reste mono-colonne quel que soit le mode desktop. */}
          <div className="grid grid-cols-1 gap-3 lg:hidden">
            {filteredVehicles.map((vehicle) => <FleetVehicleCard key={vehicle.id} vehicle={vehicle} onClick={() => void handleView(vehicle)} onEdit={() => { setEditingVehicle(vehicle); setShowForm(true); }} />)}
          </div>
          {viewMode === "grid" && (
            <div className="hidden gap-3 lg:grid lg:grid-cols-3 xl:grid-cols-4">
              {filteredVehicles.map((vehicle) => <FleetVehicleCard key={vehicle.id} vehicle={vehicle} onClick={() => void handleView(vehicle)} onEdit={() => { setEditingVehicle(vehicle); setShowForm(true); }} />)}
            </div>
          )}
          {viewMode === "table" && (
            <FleetVehicleTable
              vehicles={filteredVehicles}
              sortMileage={sortMileage}
              onSortMileage={() => setSortMileage((current) => current === "asc" ? "desc" : "asc")}
              onView={(vehicle) => void handleView(vehicle)}
              onEdit={(vehicle) => { setEditingVehicle(vehicle); setShowForm(true); }}
              onDelete={(vehicle) => void requestDelete(vehicle)}
              onMaintenance={(vehicle) => void updateVehicleStatus(vehicle, "maintenance")}
            />
          )}
        </>
      )}

      <Sheet open={filterSheetOpen} onOpenChange={setFilterSheetOpen}>
        <SheetContent side="bottom" className="max-h-[90vh] gap-0 rounded-t-3xl border-t border-stone-200/60 bg-white p-0">
          <SheetHeader className="border-b border-stone-100 px-4 py-3 pr-12 text-left">
            <SheetTitle className="text-sm font-bold text-stone-950">Filtres avancés</SheetTitle>
            <SheetDescription className="text-xs text-stone-500">Affinez la flotte par statut, catégorie et caractéristiques.</SheetDescription>
          </SheetHeader>
          <div className="space-y-4 overflow-y-auto px-4 py-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <FilterSelect label="Statut" value={statusFilter} onValueChange={setStatusFilter} placeholder="Tous les statuts">
                <SelectItem value="all">Tous les statuts</SelectItem>
                {Object.entries(VEHICLE_STATUS).map(([key, value]) => <SelectItem key={key} value={key}>{value.label}</SelectItem>)}
              </FilterSelect>
              <FilterSelect label="Catégorie" value={categoryFilter} onValueChange={setCategoryFilter} placeholder="Toutes catégories">
                <SelectItem value="all">Toutes catégories</SelectItem>
                {categories.map((category) => <SelectItem key={category.id} value={category.id}>{category.name}</SelectItem>)}
              </FilterSelect>
              <FilterSelect label="Carburant" value={fuelFilter} onValueChange={setFuelFilter} placeholder="Tous les carburants">
                <SelectItem value="all">Tous les carburants</SelectItem>
                {Object.entries(FUEL_TYPES).map(([key, label]) => <SelectItem key={key} value={key}>{label}</SelectItem>)}
              </FilterSelect>
              <FilterSelect label="Transmission" value={transmissionFilter} onValueChange={setTransmissionFilter} placeholder="Toutes transmissions">
                <SelectItem value="all">Toutes transmissions</SelectItem>
                {Object.entries(TRANSMISSION_TYPES).map(([key, label]) => <SelectItem key={key} value={key}>{label}</SelectItem>)}
              </FilterSelect>
            </div>
            <RangeFilter title="Prix HT / jour" suffix="MAD" min={0} max={1200} step={50} range={priceRange} onChange={(value) => setPriceRange(value as [number, number])} />
            <RangeFilter title="Kilométrage" suffix="km" min={0} max={100000} step={5000} range={mileageRange} onChange={(value) => setMileageRange(value as [number, number])} />
          </div>
          <SheetFooter className="border-t border-stone-100 bg-white px-4 py-3">
            <div className="grid grid-cols-2 gap-2">
              <Button type="button" variant="outline" onClick={clearFilters} className="h-11 rounded-xl border-stone-200/60 bg-white">Effacer</Button>
              <Button type="button" onClick={() => setFilterSheetOpen(false)} className="h-11 rounded-xl bg-stone-900 text-white hover:bg-stone-800">Afficher {filteredVehicles.length} résultat{filteredVehicles.length === 1 ? "" : "s"}</Button>
            </div>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* Le bouton flottant mobile « Ajouter » a été retiré : sur mobile,
          l'ajout passe par le menu de choix du « + » de la barre de navigation
          inférieure (cf. src/app/page.tsx). Le bouton desktop de l'en-tête
          (`hidden lg:inline-flex`) est inchangé. */}

      {showForm && <VehicleFormDialog vehicle={editingVehicle} categories={categories} onClose={() => setShowForm(false)} onSaved={() => { setShowForm(false); void loadData(); }} />}
      {showCategories && <CategoriesDialog categories={categories} onClose={() => setShowCategories(false)} onChanged={() => { void loadData(); }} />}
      {selectedVehicle && (
        <VehicleDetailSheet
          vehicle={selectedVehicle}
          onClose={() => setSelectedVehicle(null)}
          onEdit={() => { setEditingVehicle(selectedVehicle); setSelectedVehicle(null); setShowForm(true); }}
          onDelete={() => { const vehicle = selectedVehicle; setSelectedVehicle(null); void requestDelete(vehicle); }}
          onCreateReservation={() => createReservation(selectedVehicle)}
          onMarkMaintenance={() => void updateVehicleStatus(selectedVehicle, "maintenance")}
          savingStatus={savingStatus}
        />
      )}
      {vehicleToDelete && (
        <Dialog open onOpenChange={(open) => !open && setVehicleToDelete(null)}>
          <DialogContent className="w-[95vw] max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2"><X className="size-4 text-red-600" /> Supprimer le véhicule ?</DialogTitle>
              <DialogDescription>{vehicleToDelete.brand} {vehicleToDelete.model} · {vehicleToDelete.plate}</DialogDescription>
            </DialogHeader>
            <p className="text-sm text-muted-foreground">Le véhicule sera retiré de l'application et du site public. Cette action est irréversible.</p>
            {(deleteCounts.reservations + deleteCounts.maintenanceRecords + deleteCounts.expenses > 0) && (
              <div className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
                <p className="font-semibold">Ce véhicule a un historique :</p>
                <ul className="mt-1.5 space-y-0.5 text-xs text-amber-800">
                  {deleteCounts.reservations > 0 && <li>• {deleteCounts.reservations} réservation(s)</li>}
                  {deleteCounts.maintenanceRecords > 0 && <li>• {deleteCounts.maintenanceRecords} maintenance(s)</li>}
                  {deleteCounts.expenses > 0 && <li>• {deleteCounts.expenses} dépense(s)</li>}
                </ul>
                <p className="mt-2 text-xs">L'historique lié sera également supprimé après confirmation.</p>
              </div>
            )}
            <DialogFooter>
              <Button variant="outline" onClick={() => setVehicleToDelete(null)}>Annuler</Button>
              <Button variant="destructive" onClick={confirmDelete} disabled={deleting}>{deleting ? "Suppression…" : "Supprimer définitivement"}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </PageShell>
  );
}

function DesktopFleetKpis({
  stats,
  selectedStatus,
  occupancy,
  rentedCount,
  total,
  onSelect,
}: {
  stats: ReadonlyArray<{ key: string; label: string; count: number; Icon: React.ComponentType<{ className?: string }>; tone: string }>;
  selectedStatus: string;
  occupancy: number;
  rentedCount: number;
  total: number;
  onSelect: (status: string) => void;
}) {
  return (
    <section aria-label="Indicateurs de la flotte" className="hidden gap-3 lg:grid lg:grid-cols-[repeat(4,minmax(0,1fr))_minmax(180px,0.95fr)]">
      {stats.map((stat) => {
        const active = selectedStatus === stat.key;
        const borderColor = stat.key === "available" ? "border-l-emerald-500" : stat.key === "rented" ? "border-l-blue-500" : stat.key === "maintenance" ? "border-l-amber-500" : "border-l-stone-800";
        const Icon = stat.Icon;
        const iconColor = stat.tone === "emerald" ? "bg-emerald-50 text-emerald-600" : stat.tone === "blue" ? "bg-blue-50 text-blue-600" : stat.tone === "amber" ? "bg-amber-50 text-amber-600" : "bg-stone-100 text-stone-600";
        return (
          <button
            key={stat.key}
            type="button"
            onClick={() => onSelect(active ? "all" : stat.key)}
            aria-pressed={active}
            className={cn(
              "flex min-w-0 items-center justify-between rounded-xl border border-stone-200/60 border-l-4 bg-white px-4 py-3.5 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30",
              active ? borderColor : "border-l-transparent",
              active && stat.key === "all" && "ring-1 ring-stone-300",
            )}
          >
            <div className="min-w-0">
              <p className="truncate text-[12px] font-normal uppercase text-[#64748B]">{stat.label}</p>
              <p className="mt-1 text-[28px] font-extrabold leading-none tabular-nums tracking-tight text-[#0F172A]">{stat.count}</p>
            </div>
            <span className={cn("ml-2 flex size-9 shrink-0 items-center justify-center rounded-xl", iconColor)}><Icon className="size-4" /></span>
          </button>
        );
      })}
      <div className="flex min-w-0 flex-col justify-center rounded-xl border border-stone-200/60 bg-white px-4 py-3 shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[12px] font-normal uppercase text-[#64748B]">Taux d'occupation</span>
          <span className="text-[28px] font-extrabold tabular-nums text-[#0F172A]">{occupancy}%</span>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-stone-100"><div className="h-full rounded-full bg-info-strong transition-[width]" style={{ width: `${occupancy}%` }} /></div>
        <span className="mt-1.5 text-[10px] text-stone-400">{rentedCount} véhicule{rentedCount === 1 ? "" : "s"} sur {total}</span>
      </div>
    </section>
  );
}

function statusChipActiveClass(key: string) {
  if (key === "available") return "border-emerald-500 bg-[#10B981] text-white";
  if (key === "rented") return "border-blue-500 bg-info-strong text-white";
  if (key === "maintenance") return "border-amber-500 bg-amber-500 text-white";
  return "border-stone-900 bg-stone-900 text-white";
}

function statusChipDotClass(key: string) {
  if (key === "available") return "bg-[#10B981]";
  if (key === "rented") return "bg-info-strong";
  if (key === "maintenance") return "bg-amber-500";
  return "bg-stone-400";
}

function FilterSelect({
  label,
  value,
  onValueChange,
  placeholder,
  children,
}: {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  placeholder: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2">
      <Label className="text-xs font-semibold text-stone-700">{label}</Label>
      <Select value={value} onValueChange={onValueChange}>
        <SelectTrigger className="h-11 w-full rounded-xl border-stone-200/60 bg-white"><SelectValue placeholder={placeholder} /></SelectTrigger>
        <SelectContent>{children}</SelectContent>
      </Select>
    </div>
  );
}

function RangeFilter({
  title,
  suffix,
  min,
  max,
  step,
  range,
  onChange,
}: {
  title: string;
  suffix: string;
  min: number;
  max: number;
  step: number;
  range: [number, number];
  onChange: (value: number[]) => void;
}) {
  return (
    <div className="space-y-3 rounded-xl border border-stone-100 bg-stone-50 px-4 py-4">
      <div className="flex items-center justify-between gap-3">
        <Label className="text-xs font-semibold text-stone-700">{title}</Label>
        <span className="text-xs font-semibold tabular-nums text-stone-900">{formatNumber(range[0])} – {formatNumber(range[1])} {suffix}</span>
      </div>
      <Slider min={min} max={max} step={step} value={range} onValueChange={onChange} aria-label={title} />
    </div>
  );
}

function FleetStatusBadge({ status, className }: { status: string; className?: string }) {
  const presentation = getStatusPresentation(status);
  return (
    <Badge variant="secondary" className={cn("gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold", presentation.badge, className)}>
      <span className={cn("size-1.5 rounded-full", presentation.dot)} />{presentation.label}
    </Badge>
  );
}

function FleetVehicleCard({
  vehicle,
  onClick,
  onEdit,
}: {
  vehicle: Vehicle;
  onClick: () => void;
  onEdit: () => void;
}) {
  const mileageProgress = Math.min(100, Math.round((vehicle.mileage / 100000) * 100));
  const specs = [
    { label: FUEL_TYPES[vehicle.fuelType as keyof typeof FUEL_TYPES] || vehicle.fuelType, Icon: Fuel },
    { label: TRANSMISSION_TYPES[vehicle.transmission as keyof typeof TRANSMISSION_TYPES] || vehicle.transmission, Icon: Settings2 },
    { label: `${vehicle.seats} places`, Icon: UsersRound },
    { label: `${vehicle.doors} portes`, Icon: DoorOpen },
  ];

  return (
    <Card className="group relative gap-0 overflow-hidden rounded-xl border border-stone-200/60 bg-white p-0 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-stone-300 hover:shadow-md">
      <button type="button" onClick={onClick} aria-label={`Ouvrir la fiche ${vehicle.brand} ${vehicle.model}, ${vehicle.plate}`} className="block w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand/50">
        <div className="relative aspect-[16/9] overflow-hidden bg-stone-100 lg:aspect-[16/10]">
          <VehicleImage
            vehicle={vehicle}
            alt={`${vehicle.brand} ${vehicle.model}`}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.025]"
            fallback={<div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-stone-100 via-stone-50 to-stone-200 text-stone-400"><span className="absolute -right-8 -top-10 size-40 rounded-full bg-white/70 blur-2xl" /><CarFront className="relative size-12 stroke-[1.2]" /><span className="relative mt-2 text-[10px] font-bold uppercase tracking-[0.2em]">{vehicle.brand}</span></div>}
          />
          <div className="absolute left-3 top-3"><FleetStatusBadge status={vehicle.status} className="backdrop-blur-md" /></div>
          <div className="absolute right-3 top-3 rounded-full bg-stone-950/75 px-2.5 py-1 text-[10px] font-semibold text-white shadow-sm backdrop-blur-md">{vehicle.category?.name ?? "Sans catégorie"}</div>
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-stone-950/25 to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
        </div>
        <div className="p-4">
          <div className="flex min-w-0 items-center justify-between gap-2">
            <h3 className="min-w-0 truncate text-[16px] font-bold leading-5 tracking-tight text-[#0F172A]">{vehicle.brand} {vehicle.model}</h3>
            <span className="max-w-[44%] shrink-0 truncate rounded-md bg-stone-100 px-2 py-1 font-mono text-[10px] font-semibold tracking-tight text-stone-600">{vehicle.plate}</span>
          </div>
          <p className="mt-1 truncate text-[13px] font-normal text-[#64748B]">{vehicle.year}{vehicle.color ? ` · ${vehicle.color}` : ""}</p>
          <div className="mt-3 flex items-center gap-2 overflow-x-auto whitespace-nowrap text-[11px] font-medium text-stone-600 scrollbar-hide lg:grid lg:grid-cols-2 lg:gap-x-2 lg:gap-y-2 lg:overflow-visible">
            {specs.map(({ label, Icon }, index) => (
              <div key={`${label}-${index}`} className="flex shrink-0 items-center gap-1.5">
                {index > 0 && <span aria-hidden="true" className="mr-0.5 h-3.5 w-px bg-stone-200 lg:hidden" />}
                <Icon className="size-3.5 shrink-0 text-stone-400" /><span>{label}</span>
              </div>
            ))}
          </div>
          <div className="mt-3 border-t border-stone-100 pt-3">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="flex min-w-0 items-center gap-1.5 text-stone-500"><Gauge className="size-3.5 shrink-0 text-stone-400" /> Kilométrage</span>
              <span className="shrink-0 font-semibold tabular-nums text-stone-800">{formatNumber(vehicle.mileage)} km</span>
            </div>
            <div className="mt-2 h-1 overflow-hidden rounded-full bg-stone-100" aria-label={`Kilométrage : ${mileageProgress}% du repère de 100 000 km`}><div className="h-full rounded-full bg-stone-300" style={{ width: `${mileageProgress}%` }} /></div>
          </div>
          <div className="mt-3 flex items-end justify-between gap-3 border-t border-stone-100 pt-3">
            <div><p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-stone-400">Tarif / jour HT</p><p className="mt-0.5 text-[20px] font-bold leading-none tabular-nums tracking-tight text-stone-950">{formatNumber(effectivePrice(vehicle))} <span className="text-xs font-semibold text-stone-500">MAD</span></p></div>
            <span className="pb-0.5 text-[11px] font-medium text-stone-500">+ TVA 20%</span>
          </div>
        </div>
      </button>
      <div className="hidden items-center justify-between border-t border-stone-100 bg-white/95 px-4 py-2.5 text-xs backdrop-blur transition lg:flex lg:opacity-0 lg:group-hover:opacity-100 lg:group-focus-within:opacity-100">
        <span className="font-medium text-stone-400">Actions rapides</span>
        <div className="flex items-center gap-1">
          <Button type="button" size="sm" variant="ghost" onClick={onClick} className="h-8 gap-1.5 px-2 text-stone-600"><Eye className="size-3.5" /> Détails</Button>
          <Button type="button" size="sm" variant="ghost" onClick={onEdit} className="h-8 gap-1.5 px-2 text-stone-600"><Pencil className="size-3.5" /> Modifier</Button>
        </div>
      </div>
    </Card>
  );
}

function FleetVehicleTable({
  vehicles,
  sortMileage,
  onSortMileage,
  onView,
  onEdit,
  onDelete,
  onMaintenance,
}: {
  vehicles: Vehicle[];
  sortMileage: MileageSort;
  onSortMileage: () => void;
  onView: (vehicle: Vehicle) => void;
  onEdit: (vehicle: Vehicle) => void;
  onDelete: (vehicle: Vehicle) => void;
  onMaintenance: (vehicle: Vehicle) => void;
}) {
  return (
    <div className="hidden overflow-hidden rounded-xl border border-stone-200/60 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)] lg:block">
      <div className="max-h-[68vh] overflow-auto">
        <Table containerClassName="overflow-visible" className="min-w-[1120px]">
          <TableHeader className="sticky top-0 z-20 bg-white shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
            <TableRow className="h-11 hover:bg-white">
              <TableHead className="w-[260px] bg-white pl-4">Véhicule</TableHead>
              <TableHead className="bg-white">Plaque</TableHead>
              <TableHead className="bg-white">Catégorie</TableHead>
              <TableHead className="bg-white">Statut</TableHead>
              <TableHead className="bg-white">
                <button type="button" onClick={onSortMileage} className="inline-flex items-center gap-1.5 font-semibold text-stone-500 hover:text-stone-900" aria-label="Trier par kilométrage">
                  Kilométrage
                  {sortMileage === "asc" ? <ArrowUp className="size-3.5" /> : sortMileage === "desc" ? <ArrowDown className="size-3.5" /> : <ArrowDownUp className="size-3.5" />}
                </button>
              </TableHead>
              <TableHead className="bg-white">Carburant / Boîte</TableHead>
              <TableHead className="bg-white">Tarif HT</TableHead>
              <TableHead className="bg-white">Disponibilité</TableHead>
              <TableHead className="w-12 bg-white pr-4"><span className="sr-only">Actions</span></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {vehicles.map((vehicle) => (
              <TableRow
                key={vehicle.id}
                onClick={() => onView(vehicle)}
                onKeyDown={(event) => { if (event.key === "Enter" && event.target === event.currentTarget) onView(vehicle); }}
                tabIndex={0}
                className={cn("h-[68px] cursor-pointer border-b border-stone-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand/30", vehicle.status === "rented" && "bg-blue-50/50 hover:bg-blue-50")}
              >
                <TableCell className="pl-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="size-12 shrink-0 overflow-hidden rounded-lg bg-stone-100"><VehicleImage vehicle={vehicle} alt={`${vehicle.brand} ${vehicle.model}`} className="h-full w-full object-cover" /></div>
                    <div className="min-w-0"><p className="truncate text-sm font-semibold text-stone-900">{vehicle.brand} {vehicle.model}</p><p className="mt-0.5 truncate text-[11px] text-stone-500">{vehicle.year} · {vehicle.color || "Couleur non renseignée"}</p></div>
                  </div>
                </TableCell>
                <TableCell><span className="rounded-md bg-stone-100 px-2 py-1 font-mono text-[11px] font-semibold text-stone-600">{vehicle.plate}</span></TableCell>
                <TableCell><Badge variant="secondary" className="rounded-full bg-stone-100 px-2.5 text-[11px] font-semibold text-stone-700">{vehicle.category?.name ?? "—"}</Badge></TableCell>
                <TableCell><FleetStatusBadge status={vehicle.status} /></TableCell>
                <TableCell><span className="font-semibold tabular-nums text-stone-800">{formatNumber(vehicle.mileage)} km</span></TableCell>
                <TableCell><span className="text-xs font-medium text-stone-700">{FUEL_TYPES[vehicle.fuelType as keyof typeof FUEL_TYPES] || vehicle.fuelType}</span><span className="mx-1.5 text-stone-300">/</span><span className="text-xs text-stone-500">{TRANSMISSION_TYPES[vehicle.transmission as keyof typeof TRANSMISSION_TYPES] || vehicle.transmission}</span></TableCell>
                <TableCell><span className="font-semibold tabular-nums text-stone-900">{formatNumber(effectivePrice(vehicle))} <span className="text-[10px] font-medium text-stone-500">MAD</span></span></TableCell>
                <TableCell><span className={cn("text-xs font-medium", vehicle.status === "rented" ? "text-blue-700" : vehicle.status === "available" ? "text-emerald-700" : "text-stone-500")}>{availabilityLabel(vehicle)}</span></TableCell>
                <TableCell className="pr-4" onClick={(event) => event.stopPropagation()}>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild><Button type="button" variant="ghost" size="icon" aria-label={`Actions pour ${vehicle.brand} ${vehicle.model}`} className="size-8 rounded-lg text-stone-500 hover:bg-stone-100"><MoreHorizontal className="size-4" /></Button></DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-48 rounded-xl border border-stone-200/60 bg-white">
                      <DropdownMenuItem onSelect={() => onView(vehicle)}><Eye className="size-4" /> Voir la fiche</DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => onEdit(vehicle)}><Pencil className="size-4" /> Modifier</DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => onMaintenance(vehicle)}><Wrench className="size-4" /> Mettre en maintenance</DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem variant="destructive" onSelect={() => onDelete(vehicle)}><X className="size-4" /> Supprimer</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

function VehicleDetailSheet({
  vehicle,
  onClose,
  onEdit,
  onDelete,
  onCreateReservation,
  onMarkMaintenance,
  savingStatus,
}: {
  vehicle: Vehicle;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onCreateReservation: () => void;
  onMarkMaintenance: () => void;
  savingStatus: boolean;
}) {
  const [activeTab, setActiveTab] = useState("overview");
  const [visibleMonth, setVisibleMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const [photoIndex, setPhotoIndex] = useState(0);
  const gallery = Array.isArray((vehicle as any).galleryUrls) ? (vehicle as any).galleryUrls as string[] : [];
  const photoCount = 1 + gallery.length;
  const priceRows = (vehicle.reservations || []).filter((reservation: any) => Number(reservation.dailyPriceHT) > 0).slice(0, 5);
  const price = effectivePrice(vehicle);

  return (
    <Sheet open onOpenChange={(open) => !open && onClose()}>
      <SheetContent side="right" className="w-full gap-0 overflow-hidden border-l border-stone-200/60 bg-white p-0 sm:max-w-xl">
        <SheetHeader className="border-b border-stone-100 px-5 py-4 pr-14 text-left">
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-stone-400">Fiche du véhicule</p>
          <div className="flex flex-wrap items-center gap-2"><SheetTitle className="text-xl font-bold tracking-tight text-stone-950">{vehicle.brand} {vehicle.model}</SheetTitle><FleetStatusBadge status={vehicle.status} /></div>
          <SheetDescription className="flex flex-wrap items-center gap-2 text-xs text-stone-500">
            <span className="rounded-md bg-stone-100 px-2 py-1 font-mono font-semibold text-stone-600">{vehicle.plate}</span>
            <span>{vehicle.year} · {vehicle.color || "Couleur non renseignée"}</span><span>·</span><span>{vehicle.category?.name ?? "Sans catégorie"}</span>
          </SheetDescription>
        </SheetHeader>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-5">
          <div className="relative mt-4 aspect-[16/9] overflow-hidden rounded-xl bg-stone-100">
            {photoIndex === 0 ? (
              <VehicleImage
                vehicle={vehicle}
                alt={`${vehicle.brand} ${vehicle.model}`}
                className="h-full w-full object-cover"
                fallback={<div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-stone-100 to-stone-200 text-stone-400"><CarFront className="size-16 stroke-[1.1]" /><span className="mt-2 text-xs font-semibold">{vehicle.brand} {vehicle.model}</span></div>}
              />
            ) : <img src={gallery[photoIndex - 1]} alt={`${vehicle.brand} ${vehicle.model} — photo ${photoIndex + 1}`} className="h-full w-full object-cover" />}
            <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-stone-950/65 to-transparent px-3 pb-3 pt-9 text-white">
              <span className="text-[11px] font-medium">Photo {photoIndex + 1} / {photoCount}</span>
              <div className="flex items-center gap-1.5">
                <Button type="button" variant="ghost" size="icon" aria-label="Photo précédente" disabled={photoCount < 2} onClick={() => setPhotoIndex((index) => (index - 1 + photoCount) % photoCount)} className="size-7 rounded-full bg-white/15 text-white hover:bg-white/25 disabled:opacity-40"><ChevronLeft className="size-4" /></Button>
                <Button type="button" variant="ghost" size="icon" aria-label="Photo suivante" disabled={photoCount < 2} onClick={() => setPhotoIndex((index) => (index + 1) % photoCount)} className="size-7 rounded-full bg-white/15 text-white hover:bg-white/25 disabled:opacity-40"><ChevronRight className="size-4" /></Button>
              </div>
            </div>
          </div>

          <Tabs value={activeTab} onValueChange={setActiveTab} className="mt-4 w-full">
            <TabsList className="sticky top-0 z-10 grid h-10 w-full grid-cols-4 rounded-xl bg-stone-100 p-1">
              <TabsTrigger value="overview" className="rounded-lg px-1 text-[11px] sm:text-xs">Aperçu</TabsTrigger>
              <TabsTrigger value="availability" className="rounded-lg px-1 text-[11px] sm:text-xs">Disponibilité</TabsTrigger>
              <TabsTrigger value="documents" className="rounded-lg px-1 text-[11px] sm:text-xs">Documents</TabsTrigger>
              <TabsTrigger value="pricing" className="rounded-lg px-1 text-[11px] sm:text-xs">Tarifs</TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="space-y-4 pt-2">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <InfoTile icon="fuel" label="Carburant" value={FUEL_TYPES[vehicle.fuelType as keyof typeof FUEL_TYPES] || vehicle.fuelType} />
                <InfoTile icon="settings" label="Boîte" value={TRANSMISSION_TYPES[vehicle.transmission as keyof typeof TRANSMISSION_TYPES] || vehicle.transmission} />
                <InfoTile icon="seat" label="Places" value={String(vehicle.seats)} />
                <InfoTile icon="door" label="Portes" value={String(vehicle.doors)} />
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                <InfoTile icon="mileage" label="Kilométrage" value={`${formatNumber(vehicle.mileage)} km`} />
                <InfoTile icon="vehicle" label="Couleur" value={vehicle.color || "—"} />
                <InfoTile icon="calendar" label="Année" value={String(vehicle.year)} />
              </div>
              <TasrihVehicleInfoBlock vehicle={vehicle} />
              <Card className="rounded-xl border border-stone-200/60 bg-stone-50 shadow-none">
                <CardContent className="p-4">
                  <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-stone-500"><CircleDollarSign className="size-3.5" /> Tarif journalier HT</p>
                  <div className="mt-1 flex items-baseline gap-2"><span className="text-3xl font-bold tabular-nums tracking-tight text-stone-950">{formatNumber(price)} MAD</span><span className="text-xs font-medium text-stone-500">+ TVA 20%</span></div>
                  <p className="mt-2 text-xs text-stone-500">Tarif de catégorie {vehicle.category?.name}: {formatMAD(vehicle.category?.basePriceDay ?? price)}. Les montants affichés sont hors taxes.</p>
                </CardContent>
              </Card>
              <div className="rounded-xl border border-stone-200/60 bg-white p-4">
                <p className="text-xs font-semibold text-stone-700">Disponibilité actuelle</p>
                <div className="mt-2 flex items-center gap-2 text-sm font-semibold text-stone-900"><CalendarDays className="size-4 text-stone-400" />{availabilityLabel(vehicle)}</div>
              </div>
            </TabsContent>

            <TabsContent value="availability" className="pt-2">
              <AvailabilityCalendar month={visibleMonth} onMonthChange={setVisibleMonth} reservations={vehicle.reservations || []} status={vehicle.status} />
            </TabsContent>

            <TabsContent value="documents" className="space-y-2 pt-2">
              <DocumentTile icon="security" label="Assurance auto" date={vehicle.insuranceExpiry} />
              <DocumentTile icon="checklist-done" label="Visite technique (CTM)" date={vehicle.technicalInspection} critical />
              <DocumentTile icon="receipt" label="Vignette annuelle" date={vehicle.vignetteExpiry} />
              <div className="flex items-start gap-2 rounded-xl border border-stone-100 bg-stone-50 p-3 text-xs text-stone-500"><FileText className="mt-0.5 size-4 shrink-0 text-stone-400" /><span>Les échéances documentaires sont calculées à partir des dates enregistrées pour ce véhicule.</span></div>
            </TabsContent>

            <TabsContent value="pricing" className="space-y-3 pt-2">
              <div className="rounded-xl border border-stone-200/60 bg-white p-4">
                <div className="flex items-center justify-between gap-2"><div><p className="text-xs font-semibold text-stone-900">Tarif en vigueur</p><p className="mt-1 text-[11px] text-stone-500">{vehicle.priceDay != null ? "Tarif spécifique au véhicule" : `Tarif de la catégorie ${vehicle.category?.name ?? ""}`}</p></div><div className="text-right"><p className="text-lg font-bold tabular-nums text-stone-950">{formatNumber(price)} MAD</p><p className="text-[10px] text-stone-500">HT / jour</p></div></div>
              </div>
              <div className="overflow-hidden rounded-xl border border-stone-200/60 bg-white">
                <div className="border-b border-stone-100 px-4 py-3"><h3 className="text-xs font-bold text-stone-900">Historique des tarifs appliqués</h3><p className="mt-0.5 text-[11px] text-stone-500">Tarifs journaliers HT observés sur les locations précédentes.</p></div>
                {priceRows.length ? <div className="divide-y divide-stone-100">{priceRows.map((reservation: any) => <div key={reservation.id} className="flex items-center justify-between gap-3 px-4 py-3"><div className="min-w-0"><p className="truncate text-xs font-semibold text-stone-800">{reservation.reference || "Location"}</p><p className="mt-0.5 text-[11px] text-stone-500">{formatDate(reservation.startDate)}</p></div><p className="shrink-0 text-sm font-bold tabular-nums text-stone-900">{formatNumber(reservation.dailyPriceHT)} MAD <span className="text-[10px] font-medium text-stone-500">HT</span></p></div>)}</div> : <p className="px-4 py-5 text-center text-xs text-stone-500">Aucune location passée avec un tarif enregistré.</p>}
              </div>
            </TabsContent>
          </Tabs>
        </div>

        <SheetFooter className="border-t border-stone-200/60 bg-white px-4 py-3 sm:px-5">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <Button type="button" variant="outline" onClick={onEdit} className="h-10 rounded-xl border-stone-200/60 bg-white text-stone-700"><Pencil className="size-4" /> Modifier</Button>
            <Button type="button" onClick={onCreateReservation} className="h-10 rounded-xl bg-brand text-brand-foreground hover:bg-brand-hover"><Plus className="size-4" /> Créer une réservation</Button>
            <Button type="button" variant="outline" onClick={onMarkMaintenance} disabled={savingStatus || vehicle.status === "maintenance"} className="col-span-2 h-10 rounded-xl border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100 sm:col-span-1"><Wrench className="size-4" /> {savingStatus ? "Mise à jour…" : vehicle.status === "maintenance" ? "En maintenance" : "Mettre en maintenance"}</Button>
            <Button type="button" variant="ghost" onClick={onDelete} className="col-span-2 h-9 text-xs text-red-600 hover:bg-red-50 hover:text-red-700 sm:col-span-3">Supprimer ce véhicule</Button>
          </div>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

function AvailabilityCalendar({
  month,
  onMonthChange,
  reservations,
  status,
}: {
  month: Date;
  onMonthChange: (month: Date) => void;
  reservations: any[];
  status: string;
}) {
  const firstDay = new Date(month.getFullYear(), month.getMonth(), 1);
  const lastDay = new Date(month.getFullYear(), month.getMonth() + 1, 0);
  const mondayOffset = (firstDay.getDay() + 6) % 7;
  const today = new Date();
  const monthLabel = new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric" }).format(month);
  const activeReservations = reservations.filter((reservation) => !["cancelled", "no_show", "completed"].includes(reservation.status));
  const days: Array<{ date: Date | null; reserved: boolean }> = [];

  for (let blank = 0; blank < mondayOffset; blank += 1) days.push({ date: null, reserved: false });
  for (let day = 1; day <= lastDay.getDate(); day += 1) {
    const date = new Date(month.getFullYear(), month.getMonth(), day);
    const dayTime = date.getTime();
    const reserved = activeReservations.some((reservation) => {
      const start = new Date(reservation.startDate);
      const end = new Date(reservation.endDate);
      start.setHours(0, 0, 0, 0);
      end.setHours(23, 59, 59, 999);
      return dayTime >= start.getTime() && dayTime <= end.getTime();
    });
    days.push({ date, reserved });
  }

  return (
    <div className="rounded-xl border border-stone-200/60 bg-white p-4">
      <div className="flex items-center justify-between gap-2">
        <div><p className="text-xs font-bold text-stone-900">Calendrier de disponibilité</p><p className="mt-0.5 text-[11px] capitalize text-stone-500">{monthLabel}</p></div>
        <div className="flex items-center gap-1">
          <Button type="button" variant="ghost" size="icon" aria-label="Mois précédent" onClick={() => onMonthChange(new Date(month.getFullYear(), month.getMonth() - 1, 1))} className="size-8 rounded-lg"><ChevronLeft className="size-4" /></Button>
          <Button type="button" variant="ghost" size="icon" aria-label="Mois suivant" onClick={() => onMonthChange(new Date(month.getFullYear(), month.getMonth() + 1, 1))} className="size-8 rounded-lg"><ChevronRight className="size-4" /></Button>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-7 gap-1 text-center">
        {["Lu", "Ma", "Me", "Je", "Ve", "Sa", "Di"].map((day) => <span key={day} className="py-1 text-[10px] font-semibold uppercase text-stone-400">{day}</span>)}
        {days.map(({ date, reserved }, index) => {
          if (!date) return <span aria-hidden="true" key={`blank-${index}`} />;
          const past = date < new Date(today.getFullYear(), today.getMonth(), today.getDate());
          const isToday = date.toDateString() === today.toDateString();
          return (
            <span
              key={date.toISOString()}
              title={reserved ? "Réservation" : status === "maintenance" ? "Véhicule en maintenance" : "Disponible"}
              className={cn(
                "mx-auto flex size-8 items-center justify-center rounded-full text-xs tabular-nums",
                reserved ? "bg-blue-100 font-bold text-blue-700" : past ? "text-stone-300" : status === "maintenance" ? "bg-amber-50 text-amber-700" : "bg-emerald-50 text-emerald-700",
                isToday && "ring-2 ring-inset ring-brand",
              )}
            >{date.getDate()}</span>
          );
        })}
      </div>
      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 border-t border-stone-100 pt-3 text-[10px] font-medium text-stone-500">
        <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full bg-emerald-400" />Disponible</span>
        <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full bg-blue-400" />Réservation</span>
        <span className="inline-flex items-center gap-1.5"><Clock className="size-3 text-amber-500" />Non disponible</span>
      </div>
      <div className="mt-3 rounded-lg bg-stone-50 px-3 py-2.5 text-[11px] text-stone-500">
        Les créneaux réservés sont issus des réservations actives et confirmées de ce véhicule.
      </div>
    </div>
  );
}
