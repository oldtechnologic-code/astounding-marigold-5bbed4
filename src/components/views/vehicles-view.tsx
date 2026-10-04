"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useInitialSearch } from "@/hooks/use-initial-search";
import { motion } from "framer-motion";
import {
  Car,
  Plus,
  Search,
  Filter,
  X,
  Fuel,
  Settings2,
  Users,
  DoorOpen,
  Calendar,
  ShieldCheck,
  FileText,
  Receipt,
  Pencil,
  Trash2,
  History,
  Wrench,
  ChevronLeft,
  Wallet,
  Clock,
  FlaskConical,
  Camera,
  Upload,
  TrendingDown,
  RefreshCw,
  Tags,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { formatMAD, formatNumber, formatDate, daysUntil, urgencyClass, urgencyLabel } from "@/lib/format";
import { VEHICLE_STATUS, FUEL_TYPES, TRANSMISSION_TYPES, MAINTENANCE_STATUS, MAINTENANCE_TYPES } from "@/lib/constants";
import { VehicleCard } from "@/components/shared/vehicle-card";
import { IconTile, PeekList } from "@/components/shared/icon-tile";
import { VehicleImage, vehicleImageSrc } from "@/components/shared/vehicle-image";
import { BrandEmblem } from "@/components/shared/brand-emblem";
import { ReservationStatusBadge, PaymentStatusBadge } from "@/components/shared/badges";
import { toast } from "@/lib/sonner-util";
import {
  readAndCompressVehiclePhoto,
  VehiclePhotoError,
  VEHICLE_PHOTO_MAX_INPUT_BYTES,
} from "@/lib/vehicle-photo";
import {
  TasrihVehicleFormBlock,
  emptyTasrihVehicleFormValue,
  tasrihFormValueFromVehicle,
  tasrihFormValueToPayload,
} from "@/components/views/tasrih-vehicle-form-block";
import { TasrihVehicleInfoBlock } from "@/components/views/tasrih-vehicle-info";

interface Vehicle {
  id: string;
  plate: string;
  brand: string;
  model: string;
  year: number;
  color?: string | null;
  vin?: string | null;
  categoryId: string;
  category: { id: string; name: string; basePriceDay: number; price3to6Days?: number | null; price7plusDays?: number | null };
  fuelType: string;
  transmission: string;
  seats: number;
  doors: number;
  mileage: number;
  status: string;
  imageUrl?: string | null;
  // Tarifs spécifiques au véhicule (null = hériter de la catégorie)
  priceDay?: number | null;
  price3to6Days?: number | null;
  price7plusDays?: number | null;
  insuranceExpiry?: Date | string | null;
  technicalInspection?: Date | string | null;
  vignetteExpiry?: Date | string | null;
  hasAdBlue?: boolean;
  lastAdBlueFillMileage?: number | null;
  nextAdBlueMileage?: number | null;
  adBlueIntervalKm?: number | null;
  purchaseDate?: Date | string | null;
  purchasePrice?: number | null;
  // Champs Tasrih-Saeq (phase 2) — tous facultatifs.
  plateNumber?: string | null;
  plateLetterAr?: string | null;
  plateWilaya?: string | null;
  tasrihContractType?: string | null;
  firstRegistrationDate?: Date | string | null;
  mutationDate?: Date | string | null;
  tasrihPurchaseDate?: Date | string | null;
  contractStart?: Date | string | null;
  contractEnd?: Date | string | null;
  tasrihVehicleStatus?: string | null;
  tasrihRejectReason?: string | null;
  createdAt: string;
  // Sert de cache buster pour /api/vehicles/[id]/image (cf. VehicleImage)
  updatedAt?: Date | string | null;
  reservations?: any[];
  maintenanceRecords?: any[];
}

interface Category {
  id: string;
  name: string;
  description?: string | null;
  basePriceDay: number;
  price3to6Days?: number | null;
  price7plusDays?: number | null;
  icon?: string | null;
  _count?: { vehicles: number };
}

export function VehiclesView({ initialSearch }: { initialSearch?: { query: string; nonce: number } } = {}) {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  // Pré-rempli par la recherche globale de l'en-tête (immatriculation choisie).
  const [search, setSearch] = useInitialSearch(initialSearch);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [showCategories, setShowCategories] = useState(false);
  const [vehicleToDelete, setVehicleToDelete] = useState<Vehicle | null>(null);
  const [deleteCounts, setDeleteCounts] = useState({ reservations: 0, maintenanceRecords: 0, expenses: 0 });
  const [deleting, setDeleting] = useState(false);
  const [syncing, setSyncing] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (statusFilter !== "all") params.set("status", statusFilter);
    if (categoryFilter !== "all") params.set("categoryId", categoryFilter);

    try {
      const [vehiclesRes, catRes] = await Promise.all([
        fetch(`/api/vehicles?${params.toString()}`),
        fetch("/api/categories"),
      ]);
      if (vehiclesRes.ok) setVehicles(await vehiclesRes.json());
      if (catRes.ok) setCategories(await catRes.json());
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, categoryFilter]);

  useEffect(() => {
    const timeout = setTimeout(loadData, 250);
    return () => clearTimeout(timeout);
  }, [loadData]);

  const handleView = async (vehicle: Vehicle) => {
    const res = await fetch(`/api/vehicles/${vehicle.id}`);
    if (res.ok) {
      setSelectedVehicle(await res.json());
    } else {
      toast.error("Impossible de charger le détail du véhicule");
    }
  };

  /**
   * Suppression d'un véhicule.
   * 1er appel sans `force` : l'API renvoie 409 + décompte si le véhicule a un
   * historique (réservations, maintenances, dépenses) → on affiche une
   * confirmation détaillée. Confirmé → `force=1` supprime véhicule + historique.
   */
  const requestDelete = async (vehicle: Vehicle) => {
    try {
      const res = await fetch(`/api/vehicles/${vehicle.id}`);
      if (res.ok) {
        const detail = await res.json();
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
      const linked =
        deleteCounts.reservations + deleteCounts.maintenanceRecords + deleteCounts.expenses;
      const res = await fetch(
        `/api/vehicles/${vehicleToDelete.id}${linked > 0 ? "?force=1" : ""}`,
        { method: "DELETE" },
      );
      if (res.ok) {
        toast.success(
          linked > 0
            ? "Véhicule et historique supprimés — site public mis à jour"
            : "Véhicule supprimé — site public mis à jour",
        );
        setVehicleToDelete(null);
        setSelectedVehicle(null);
        loadData();
      } else {
        let message = "Erreur lors de la suppression";
        try {
          const err = await res.json();
          if (err?.error) message = err.error;
        } catch { /* réponse non-JSON */ }
        toast.error(message);
      }
    } catch {
      toast.error("Erreur réseau : la suppression n'a pas abouti.");
    } finally {
      setDeleting(false);
    }
  };

  const handleSyncSite = async () => {
    setSyncing(true);
    try {
      const res = await fetch("/api/site-public/sync", { method: "POST" });
      if (!res.ok) {
        toast.error("Test de synchronisation impossible");
        return;
      }
      const data = await res.json();
      if (!data.configured) {
        toast.info(
          "SITE_PUBLIC_URL / REVALIDATE_SECRET non configurés. Le site public reste à jour en continu (il relit la base à chaque visite) ; renseignez ces variables pour accélérer la purge des caches.",
        );
      } else {
        const okCount = (data.results || []).filter((r: any) => r.ok).length;
        if (okCount === (data.results || []).length && okCount > 0) {
          toast.success(`Site public synchronisé (${okCount}/${data.results.length})`);
        } else {
          toast.error(`Échec partiel : ${okCount}/${data.results.length} cible(s) répondent. Le site reste lisible (rendu dynamique).`);
        }
      }
    } catch {
      toast.error("Erreur réseau pendant la synchronisation");
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="h-title">Flotte de véhicules</h1>
          <p className="h-subtitle">
            <span className="h-subtitle-data">{vehicles.length} véhicules</span> · Gérez votre parc automobile et les documents associés
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            onClick={handleSyncSite}
            className="gap-2"
            variant="outline"
            disabled={syncing}
            title="Vérifier la liaison avec le site public et purger ses caches"
          >
            <RefreshCw className={cn("h-4 w-4", syncing && "animate-spin")} />
            {syncing ? "Vérification…" : "Synchro site public"}
          </Button>
          <Button
            onClick={() => setShowCategories(true)}
            className="gap-2"
            variant="outline"
          >
            <Tags className="h-4 w-4" /> Tarifs & catégories
          </Button>
          <Button
            onClick={() => {
              setEditingVehicle(null);
              setShowForm(true);
            }}
            className="gap-2"
            variant="brand"
          >
            <Plus className="h-4 w-4" /> Ajouter un véhicule
          </Button>
        </div>
      </div>

      {/* Bandeau statuts — vue d'ensemble rapide, cliquable pour filtrer */}
      {!loading && vehicles.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {Object.entries(VEHICLE_STATUS).map(([k, v]) => {
            const count = vehicles.filter((veh) => veh.status === k).length;
            if (count === 0 && statusFilter !== k) return null;
            const active = statusFilter === k;
            return (
              <button
                key={k}
                onClick={() => setStatusFilter(active ? "all" : k)}
                className={cn(
                  "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                  active ? "border-foreground/20 bg-foreground text-background" : "border-border bg-card hover:bg-muted/60"
                )}
              >
                <span className={cn("h-1.5 w-1.5 rounded-full", active ? "bg-background" : v.dot)} />
                {v.label}
                <span className={cn("font-semibold", active ? "text-background/80" : "text-muted-foreground")}>{count}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Filtres */}
      <Card className="p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Rechercher (immatriculation, marque, modèle)..."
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
              <SelectItem value="all">Tous les statuts</SelectItem>
              {Object.entries(VEHICLE_STATUS).map(([k, v]) => (
                <SelectItem key={k} value={k}>{v.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="w-full md:w-44">
              <SelectValue placeholder="Catégorie" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Toutes catégories</SelectItem>
              {categories.map((c) => (
                <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          {(search || statusFilter !== "all" || categoryFilter !== "all") && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => { setSearch(""); setStatusFilter("all"); setCategoryFilter("all"); }}
              className="gap-1"
            >
              <X className="h-3.5 w-3.5" /> Réinitialiser
            </Button>
          )}
        </div>
      </Card>

      {/* Grille véhicules */}
      {loading ? (
        <div className="grid gap-3 grid-cols-1 sm:gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Card key={i} className="h-72 animate-pulse bg-muted/40" />
          ))}
        </div>
      ) : vehicles.length === 0 ? (
        <Card className="p-12 text-center">
          <Car className="mx-auto mb-3 h-10 w-10 text-n400" />
          <p className="text-sm font-medium">Aucun véhicule trouvé</p>
          <p className="mt-1 text-xs text-muted-foreground">Modifiez vos filtres ou ajoutez un nouveau véhicule</p>
        </Card>
      ) : (
        <div className="grid gap-3 grid-cols-1 sm:gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {vehicles.map((v) => (
            <VehicleCard key={v.id} vehicle={v} onClick={() => handleView(v)} />
          ))}
        </div>
      )}

      {/* Modales */}
      {showForm && (
        <VehicleFormDialog
          vehicle={editingVehicle}
          categories={categories}
          onClose={() => setShowForm(false)}
          onSaved={() => { setShowForm(false); loadData(); }}
        />
      )}

      {selectedVehicle && (
        <VehicleDetailDialog
          vehicle={selectedVehicle}
          onClose={() => setSelectedVehicle(null)}
          onEdit={() => {
            setEditingVehicle(selectedVehicle);
            setSelectedVehicle(null);
            setShowForm(true);
          }}
          onDelete={() => {
            const v = selectedVehicle;
            setSelectedVehicle(null);
            requestDelete(v);
          }}
        />
      )}

      {showCategories && (
        <CategoriesDialog
          categories={categories}
          onClose={() => setShowCategories(false)}
          onChanged={loadData}
        />
      )}

      {/* Confirmation de suppression (avec historique lié éventuel) */}
      {vehicleToDelete && (
        <Dialog open onOpenChange={(o) => !o && setVehicleToDelete(null)}>
          <DialogContent className="max-w-md w-[95vw]">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Trash2 className="h-4 w-4 text-destructive" /> Supprimer le véhicule ?
              </DialogTitle>
              <DialogDescription>
                {vehicleToDelete.brand} {vehicleToDelete.model} · {vehicleToDelete.plate}
              </DialogDescription>
            </DialogHeader>
            <p className="text-sm text-muted-foreground">
              Le véhicule sera retiré de l'application <strong>et du site public</strong>. Cette
              action est irréversible.
            </p>
            {(deleteCounts.reservations + deleteCounts.maintenanceRecords + deleteCounts.expenses > 0) && (
              <div className="rounded-lg border border-warning/30 bg-warning/10 p-3 text-sm">
                <p className="font-medium text-warning">
                  Ce véhicule a un historique :
                </p>
                <ul className="mt-1.5 space-y-0.5 text-xs text-muted-foreground">
                  {deleteCounts.reservations > 0 && (
                    <li>• {deleteCounts.reservations} réservation(s) (les factures liées seront détachées, pas supprimées)</li>
                  )}
                  {deleteCounts.maintenanceRecords > 0 && (
                    <li>• {deleteCounts.maintenanceRecords} enregistrement(s) de maintenance</li>
                  )}
                  {deleteCounts.expenses > 0 && (
                    <li>• {deleteCounts.expenses} dépense(s)</li>
                  )}
                </ul>
                <p className="mt-2 text-xs text-warning/90">
                  Confirmez pour supprimer définitivement le véhicule avec tout son historique.
                </p>
              </div>
            )}
            <DialogFooter>
              <Button variant="outline" onClick={() => setVehicleToDelete(null)}>Annuler</Button>
              <Button variant="destructive" onClick={confirmDelete} disabled={deleting}>
                {deleting ? "Suppression…" : "Supprimer définitivement"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}

// =================== Modal détail véhicule ===================
function VehicleDetailDialog({
  vehicle,
  onClose,
  onEdit,
  onDelete,
}: {
  vehicle: Vehicle;
  onClose: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const status = VEHICLE_STATUS[vehicle.status as keyof typeof VEHICLE_STATUS];

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-3xl max-h-[90vh] w-[95vw] sm:w-auto overflow-y-auto scrollbar-thin">
        <DialogHeader>
          <div className="flex items-start justify-between">
            <div>
              <DialogTitle className="flex items-center gap-2 text-xl">
                <BrandEmblem brand={vehicle.brand} className="vehicle-brand-emblem vehicle-detail-brand-emblem" />
                <span>{vehicle.brand} {vehicle.model}</span>
              </DialogTitle>
              <DialogDescription className="flex flex-wrap items-center gap-x-2 gap-y-1.5 mt-1.5">
                <span className="plate-chip">{vehicle.plate}</span>
                <span className="h-meta tabular-nums">{vehicle.year}</span>
                <span className="text-n400">·</span>
                <span className="h-meta">{vehicle.category.name}</span>
              </DialogDescription>
            </div>
            <span className={cn("status-chip h-badge px-2.5 py-1", status.color)}>
              <span className={cn("h-1.5 w-1.5 rounded-full", status.dot)} />
              {status.label}
            </span>
          </div>
        </DialogHeader>

        {/* Image (servie par /api/vehicles/[id]/image ; fallback dégradé +
            initiales si le véhicule n'a pas de photo) */}
        <div className="relative h-44 overflow-hidden rounded-lg">
          <VehicleImage
            vehicle={vehicle}
            alt={`${vehicle.brand} ${vehicle.model}`}
            className="h-full w-full object-cover"
            fallbackTextClassName="text-5xl"
          />
        </div>

        <Tabs defaultValue="info" className="w-full">
          <TabsList className="grid w-full grid-cols-4 [&>*]:px-1 [&>*]:text-[11px] sm:[&>*]:px-3 sm:[&>*]:text-sm">
            <TabsTrigger value="info">Infos</TabsTrigger>
            <TabsTrigger value="documents">Documents</TabsTrigger>
            <TabsTrigger value="expenses">Dépenses</TabsTrigger>
            <TabsTrigger value="history">Historique</TabsTrigger>
          </TabsList>

          {/* Informations */}
          <TabsContent value="info" className="space-y-4">
            <div className="grid grid-cols-2 gap-2 sm:gap-3 sm:grid-cols-4">
              <InfoTile icon={Fuel} label="Carburant" value={FUEL_TYPES[vehicle.fuelType as keyof typeof FUEL_TYPES] || vehicle.fuelType} />
              <InfoTile icon={Settings2} label="Boîte" value={TRANSMISSION_TYPES[vehicle.transmission as keyof typeof TRANSMISSION_TYPES] || vehicle.transmission} />
              <InfoTile icon={Users} label="Places" value={`${vehicle.seats}`} />
              <InfoTile icon={DoorOpen} label="Portes" value={`${vehicle.doors}`} />
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <InfoTile icon={Calendar} label="Kilométrage" value={`${formatNumber(vehicle.mileage)} km`} />
              <InfoTile icon={Car} label="Couleur" value={vehicle.color || "—"} />
              <InfoTile icon={FileText} label="VIN" value={vehicle.vin || "—"} />
            </div>

            {/* Bloc Tasrih-Saeq (phase 2) : plaque portail, complétude,
                contrat, dates et statut portail saisi manuellement. */}
            <TasrihVehicleInfoBlock vehicle={vehicle} />

            <Card className="bg-gradient-primary-soft dark:bg-accent/30">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <p className="h-eyebrow">Tarification journalière</p>
                  {vehicle.priceDay != null && (
                    <span className="status-chip h-badge tone-info">Prix spécifique au véhicule</span>
                  )}
                </div>
                <div className="mt-1.5 flex items-baseline gap-2">
                  <span className="h-amount-xl">{formatMAD(vehicle.priceDay ?? vehicle.category.basePriceDay)}</span>
                  <span className="h-meta">HT/jour</span>
                </div>
                {vehicle.priceDay != null && (
                  <p className="h-ref mt-1">Tarif catégorie {vehicle.category.name} : {formatMAD(vehicle.category.basePriceDay)} — remplacé par ce tarif spécifique.</p>
                )}
                <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                  <div className="rounded bg-secondary/60 p-2 dark:bg-card/40">
                    <span className="h-meta">3-6 jours : </span>
                    <span className="h-amount-sm">{formatMAD(vehicle.price3to6Days ?? vehicle.category.price3to6Days)}</span>
                    {vehicle.price3to6Days != null && <span className="h-ref ml-1">(spécifique)</span>}
                  </div>
                  <div className="rounded bg-secondary/60 p-2 dark:bg-card/40">
                    <span className="h-meta">7+ jours : </span>
                    <span className="h-amount-sm">{formatMAD(vehicle.price7plusDays ?? vehicle.category.price7plusDays)}</span>
                    {vehicle.price7plusDays != null && <span className="h-ref ml-1">(spécifique)</span>}
                  </div>
                </div>
                <p className="h-ref mt-2">
                  + TVA 20% appliquée à la facturation · Caution standard : {formatMAD((vehicle.priceDay ?? vehicle.category.basePriceDay) * 2)}
                </p>
              </CardContent>
            </Card>

            {vehicle.purchaseDate && (
              <div className="flex items-center justify-between rounded-lg border border-border p-3 text-sm">
                <div className="flex items-center gap-2">
                  <Receipt className="h-4 w-4 text-n500" />
                  <span className="h-meta">Achat</span>
                </div>
                <div className="text-right">
                  <p className="h-amount-sm">{formatMAD(vehicle.purchasePrice)}</p>
                  <p className="h-ref mt-0.5">{formatDate(vehicle.purchaseDate)}</p>
                </div>
              </div>
            )}
          </TabsContent>

          {/* Documents */}
          <TabsContent value="documents" className="space-y-2">
            <DocumentTile icon={ShieldCheck} label="Assurance auto" date={vehicle.insuranceExpiry} />
            <DocumentTile icon={FileText} label="Visite technique (CTM)" date={vehicle.technicalInspection} critical />
            <DocumentTile icon={Receipt} label="Vignette annuelle" date={vehicle.vignetteExpiry} />
          </TabsContent>

          {/* Historique */}
          {/* Dépenses */}
          <TabsContent value="expenses">
            <VehicleExpenses vehicleId={vehicle.id} />
          </TabsContent>

          {/* Historique */}
          <TabsContent value="history" className="space-y-4">
            {/* Statistiques */}
            <div className="grid grid-cols-2 gap-2 sm:gap-3 sm:grid-cols-4">
              <HistoryStat
                label="Locations totales"
                value={String(vehicle.reservations?.length || 0)}
                icon={Calendar}
                tone="neutral"
              />
              <HistoryStat
                label="Revenus générés"
                value={formatMAD((vehicle.reservations || []).reduce((s: number, r: any) => s + (r.status === "completed" || r.status === "active" ? r.totalTTC : 0), 0))}
                icon={Wallet}
                tone="success"
              />
              <HistoryStat
                label="Jours loués"
                value={String((vehicle.reservations || []).reduce((s: number, r: any) => s + (r.days || 0), 0))}
                icon={Clock}
                tone="info"
              />
              <HistoryStat
                label="Maintenances"
                value={String(vehicle.maintenanceRecords?.length || 0)}
                icon={Wrench}
                tone="warning"
              />
            </div>

            {/* Historique des locations */}
            <div>
              <h4 className="mb-2 flex items-center gap-2 text-sm font-medium">
                <Calendar className="h-4 w-4" /> Historique des locations ({vehicle.reservations?.length || 0})
              </h4>
              {vehicle.reservations?.length ? (
                <PeekList items={vehicle.reservations}>
                  {(r: any) => (
                    <div className="flex items-center justify-between rounded-lg border p-3 text-xs hover:bg-accent/30">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <p className="h-data-2 truncate">
                            {r.client.companyName || `${r.client.firstName} ${r.client.lastName}`}
                          </p>
                          <ReservationStatusBadge status={r.status} />
                        </div>
                        <p className="h-meta mt-0.5 tabular-nums">
                          <span className="h-ref mr-1.5">{r.reference}</span>
                          {formatDate(r.startDate)} → {formatDate(r.endDate)} ({r.days}j)
                        </p>
                        {r.startMileage && r.endMileage && (
                          <p className="mt-0.5 text-[11px] text-muted-foreground">
                            Km : {formatNumber(r.startMileage)} → {formatNumber(r.endMileage)} ({formatNumber(r.endMileage - r.startMileage)} km parcourus)
                          </p>
                        )}
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="h-amount-sm">{formatMAD(r.totalTTC)}</p>
                        <p className="h-ref">TTC</p>
                      </div>
                    </div>
                  )}
                </PeekList>
              ) : (
                <p className="rounded-lg border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
                  Aucune location enregistrée
                </p>
              )}
            </div>

            {/* Historique maintenance complet */}
            <div>
              <h4 className="mb-2 flex items-center gap-2 text-sm font-medium">
                <Wrench className="h-4 w-4" /> Historique maintenance ({vehicle.maintenanceRecords?.length || 0})
              </h4>
              {vehicle.maintenanceRecords?.length ? (
                <PeekList items={vehicle.maintenanceRecords}>
                  {(m: any) => {
                    const type = MAINTENANCE_TYPES[m.type as keyof typeof MAINTENANCE_TYPES];
                    const mStatus = MAINTENANCE_STATUS[m.status as keyof typeof MAINTENANCE_STATUS];
                    return (
                      <div key={m.id} className="flex items-start justify-between rounded-lg border border-border p-3 text-xs hover:bg-accent/30">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            <p className="h-data-2">{m.title}</p>
                            {mStatus && (
                              <span className={cn("status-chip h-badge", mStatus.color)}>
                                <span className="status-dot" />
                                {mStatus.label}
                              </span>
                            )}
                          </div>
                          <p className="h-meta mt-0.5 tabular-nums">
                            {type?.label} · {formatDate(m.scheduledDate)}
                            {m.completedDate && ` → terminée le ${formatDate(m.completedDate)}`}
                          </p>
                          {m.description && (
                            <p className="mt-1 text-[11px] text-muted-foreground">{m.description}</p>
                          )}
                          <div className="mt-1 flex flex-wrap gap-2 text-[11px]">
                            {m.providerName && <span className="text-muted-foreground">🔧 {m.providerName}</span>}
                            {m.mileageAtService && <span className="text-muted-foreground">📏 {formatNumber(m.mileageAtService)} km</span>}
                            {m.costHT && <span className="text-muted-foreground">💰 {formatMAD(m.costHT)} HT</span>}
                          </div>
                        </div>
                      </div>
                    );
                  }}
                </PeekList>
              ) : (
                <p className="rounded-lg border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
                  Aucune maintenance enregistrée
                </p>
              )}
            </div>

            {/* Section AdBlue (si véhicule diesel avec AdBlue) */}
            {vehicle.hasAdBlue && (
              <div className="rounded-lg border-2 border-info/25 bg-info/10 p-4">
                <h4 className="h-data-2 mb-3 flex items-center gap-2 text-info">
                  <FlaskConical className="h-4 w-4" /> Suivi AdBlue (par kilométrage)
                </h4>
                <div className="grid grid-cols-2 gap-2 sm:gap-3 sm:grid-cols-4">
                  <div className="rounded-md border border-info/25 bg-card p-3 dark:border-info/30">
                    <p className="h-eyebrow">Dernier remplissage</p>
                    <p className="h-amount-md mt-1 tabular-nums">{vehicle.lastAdBlueFillMileage ? `${formatNumber(vehicle.lastAdBlueFillMileage)} km` : "—"}</p>
                  </div>
                  <div className="rounded-md border border-info/25 bg-card p-3 dark:border-info/30">
                    <p className="h-eyebrow">Intervalle configuré</p>
                    <p className="h-amount-md mt-1 tabular-nums text-info">
                      {vehicle.adBlueIntervalKm ? `${formatNumber(vehicle.adBlueIntervalKm)} km` : "10 000 km"}
                    </p>
                  </div>
                  <div className="rounded-md border border-info/25 bg-card p-3 dark:border-info/30">
                    <p className="h-eyebrow">Km parcourus</p>
                    <p className="h-amount-md mt-1 tabular-nums">
                      {vehicle.lastAdBlueFillMileage ? `${formatNumber(vehicle.mileage - vehicle.lastAdBlueFillMileage)} km` : "—"}
                    </p>
                  </div>
                  <div className={cn(
                    "rounded-md border p-3",
                    vehicle.lastAdBlueFillMileage && (vehicle.mileage - vehicle.lastAdBlueFillMileage) >= (vehicle.adBlueIntervalKm || 10000)
                      ? "border-destructive/30 bg-destructive/10 dark:border-destructive/30 dark:bg-destructive/15"
                      : vehicle.lastAdBlueFillMileage && ((vehicle.adBlueIntervalKm || 10000) - (vehicle.mileage - vehicle.lastAdBlueFillMileage)) <= 500
                      ? "border-warning/30 bg-warning/10 dark:border-warning/30 dark:bg-warning/15"
                      : "border-success/25 bg-success/10 dark:border-success/30 dark:bg-success/15"
                  )}>
                    <p className="h-eyebrow">Reste avant seuil</p>
                    {(() => {
                      const interval = vehicle.adBlueIntervalKm || 10000;
                      const kmSince = vehicle.lastAdBlueFillMileage ? (vehicle.mileage - vehicle.lastAdBlueFillMileage) : 0;
                      const remaining = interval - kmSince;
                      const isOverdue = remaining <= 0;
                      const isSoon = remaining > 0 && remaining <= 500;
                      return (
                        <p className={cn(
                          "mt-1 text-sm font-bold",
                          isOverdue ? "text-destructive" : isSoon ? "text-warning" : "text-success"
                        )}>
                          {vehicle.lastAdBlueFillMileage
                            ? isOverdue
                              ? "Seuil dépassé"
                              : `${formatNumber(remaining)} km`
                            : "—"}
                        </p>
                      );
                    })()}
                  </div>
                </div>
                <p className="h-meta mt-2 text-info/90">
                  L'AdBlue est obligatoire sur les diesel modernes (Euro 6). Le remplissage se déclenche automatiquement quand le véhicule atteint <strong className="font-semibold tabular-nums">{formatNumber(vehicle.adBlueIntervalKm || 10000)} km</strong> parcourus depuis le dernier remplissage.
                </p>
              </div>
            )}
          </TabsContent>
        </Tabs>

        {/* Même hiérarchie d'actions que les autres fiches détail :
            « Supprimer » en contour danger à gauche, « Fermer » neutre,
            « Modifier » en action forte neutre. */}
        <DialogFooter className="gap-2 sm:justify-between">
          <Button variant="destructive-outline" size="sm" className="gap-1.5" onClick={onDelete}>
            <Trash2 className="h-3.5 w-3.5" /> Supprimer
          </Button>
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" onClick={onClose}>Fermer</Button>
            <Button variant="ink" size="sm" className="gap-1.5" onClick={onEdit}>
              <Pencil className="h-3.5 w-3.5" /> Modifier
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function InfoTile({ icon: Icon, label, value }: { icon: typeof Fuel; label: string; value: string }) {
  return (
    <div className="rounded-lg border border-border p-3">
      <div className="h-eyebrow flex items-center gap-1.5">
        <Icon className="h-3.5 w-3.5" />
        {label}
      </div>
      <p className="h-data-2 mt-1.5">{value}</p>
    </div>
  );
}

function DocumentTile({ icon: Icon, label, date, critical }: { icon: typeof ShieldCheck; label: string; date?: Date | string | null; critical?: boolean }) {
  const days = daysUntil(date);
  return (
    <div className="flex items-center justify-between rounded-lg border border-border p-3">
      <div className="flex items-center gap-3">
        <div className={cn(
          "flex h-9 w-9 items-center justify-center rounded-lg",
          days !== null && days <= 30 ? "bg-warning/10" : "bg-muted"
        )}>
          <Icon className={cn("h-4 w-4", days !== null && days <= 30 ? "text-warning" : "text-muted-foreground")} />
        </div>
        <div>
          <p className="h-data-2">{label}</p>
          <p className="h-meta mt-0.5 tabular-nums">
            {date ? `Échéance : ${formatDate(date)}` : "Non renseigné"}
          </p>
        </div>
      </div>
      {days !== null && (
        <span className={cn("status-chip h-badge", urgencyClass(days))}>
          {urgencyLabel(days)}
        </span>
      )}
    </div>
  );
}

// =================== Formulaire création/édition ===================
function VehicleFormDialog({
  vehicle,
  categories,
  onClose,
  onSaved,
}: {
  vehicle: Vehicle | null;
  categories: Category[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const isEdit = !!vehicle;
  const selectedCategory = categories.find((c) => c.id === vehicle?.categoryId);

  // Photo : on garde le FICHIER original (pas un data URL dans le JSON).
  // L'enregistrement envoie les champs texte en JSON, puis la photo est
  // envoyée SEULE en multipart à /api/vehicles/[id]/photo (compression serveur
  // via sharp). Fini les payloads géants refusés par la plateforme.
  // Aperçu de la photo existante : URL de la route API (la colonne imageUrl
  // est omise globalement des payloads — cf. lib/db.ts).
  const initialPhoto = vehicle ? vehicleImageSrc(vehicle) : "";
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoRemoved, setPhotoRemoved] = useState(false);

  // Bloc « Tasrih-Saeq » (phase 2) : état contrôlé séparé, envoyé via
  // PATCH /api/tasrih/vehicles/[id] APRÈS l'enregistrement principal.
  const [tasrih, setTasrih] = useState(() =>
    tasrihFormValueFromVehicle(vehicle)
  );
  const updateTasrih = (patch: Partial<ReturnType<typeof emptyTasrihVehicleFormValue>>) =>
    setTasrih((prev) => ({ ...prev, ...patch }));
  // Plaque et VIN courants du formulaire : préremplissage de la plaque
  // portail + badge de complétude en direct.
  const [currentPlate, setCurrentPlate] = useState(vehicle?.plate || "");
  const [currentVin, setCurrentVin] = useState(vehicle?.vin || "");

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    // Le motif de rejet est OBLIGATOIRE quand le statut portail est
    // « Rejeté » (même règle que la phase 1) : on bloque avant tout envoi.
    if (tasrih.tasrihVehicleStatus === "REJETE" && !tasrih.tasrihRejectReason.trim()) {
      toast.error("Tasrih-Saeq : le motif de rejet est obligatoire.");
      return;
    }
    setSaving(true);
    const formData = new FormData(e.currentTarget);
    const data: Record<string, string> = {};
    for (const [key, value] of formData.entries()) {
      if (typeof value === "string") data[key] = value;
    }
    delete data.imageUrl;
    // Tarifs : champ vide = hériter de la catégorie (envoyé tel quel, l'API
    // interprète "" comme null).
    data.priceDay = data.priceDay ?? "";
    data.price3to6Days = data.price3to6Days ?? "";
    data.price7plusDays = data.price7plusDays ?? "";

    try {
      // 1) Enregistrement des informations (sans la photo)
      const url = isEdit ? `/api/vehicles/${vehicle!.id}` : "/api/vehicles";
      const method = isEdit ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) {
        let message = "Erreur lors de l'enregistrement";
        try {
          const err = await res.json();
          if (err?.error) message = err.error;
        } catch { /* réponse non-JSON */ }
        toast.error(message);
        return;
      }
      const saved = await res.json();
      const vehicleId: string = saved.id ?? vehicle!.id;

      // 1bis) Champs Tasrih-Saeq (étape séparée : le véhicule est déjà
      // enregistré, un échec Tasrih ne bloque ni la photo ni le reste).
      const tasrihRes = await fetch(`/api/tasrih/vehicles/${vehicleId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(tasrihFormValueToPayload(tasrih)),
      });
      if (!tasrihRes.ok) {
        let message = "Véhicule enregistré, mais la mise à jour Tasrih-Saeq a échoué";
        try {
          const err = await tasrihRes.json();
          if (err?.error) message = `Véhicule enregistré, mais Tasrih-Saeq : ${err.error}`;
        } catch { /* réponse non-JSON */ }
        toast.error(message);
      }

      // 2) Photo : import / remplacement via l'endpoint dédié
      if (photoFile) {
        try {
          const fd = new FormData();
          fd.append("file", photoFile);
          const photoRes = await fetch(`/api/vehicles/${vehicleId}/photo`, {
            method: "POST",
            body: fd,
          });
          if (!photoRes.ok) {
            let message = "Véhicule enregistré, mais l'import de la photo a échoué";
            try {
              const err = await photoRes.json();
              if (err?.error) message = err.error;
            } catch { /* réponse non-JSON */ }
            toast.error(message);
          }
        } catch {
          toast.error("Véhicule enregistré, mais l'envoi de la photo a échoué (réseau). Réessayez depuis « Modifier ».");
        }
      } else if (photoRemoved && isEdit) {
        try {
          await fetch(`/api/vehicles/${vehicleId}/photo`, { method: "DELETE" });
        } catch { /* retrait best-effort */ }
      }

      toast.success(
        isEdit
          ? "Véhicule modifié — le site public est mis à jour"
          : "Véhicule ajouté — le site public est mis à jour",
      );
      onSaved();
    } catch {
      toast.error(
        "Erreur réseau : l'enregistrement n'a pas abouti. Vérifiez votre connexion et réessayez.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] w-[95vw] sm:w-auto overflow-y-auto scrollbar-thin">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Modifier le véhicule" : "Ajouter un véhicule"}</DialogTitle>
          <DialogDescription>
            Renseignez les informations et les documents du véhicule
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} className="space-y-4">
          {/* Identification */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="plate">Immatriculation *</Label>
              <Input
                id="plate"
                name="plate"
                required
                defaultValue={vehicle?.plate}
                placeholder="12345-A-6"
                onChange={(e) => setCurrentPlate(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="vin">VIN / Châssis</Label>
              <Input
                id="vin"
                name="vin"
                defaultValue={vehicle?.vin || ""}
                onChange={(e) => setCurrentVin(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="brand">Marque *</Label>
              <Input id="brand" name="brand" required defaultValue={vehicle?.brand} placeholder="Dacia" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="model">Modèle *</Label>
              <Input id="model" name="model" required defaultValue={vehicle?.model} placeholder="Logan" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="year">Année *</Label>
              <Input id="year" name="year" type="number" inputMode="numeric" required defaultValue={vehicle?.year || new Date().getFullYear()} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="color">Couleur</Label>
              <Input id="color" name="color" defaultValue={vehicle?.color || ""} placeholder="Blanc" />
            </div>
          </div>

          {/* Catégorie et statut */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="categoryId">Catégorie *</Label>
              <Select name="categoryId" defaultValue={vehicle?.categoryId || categories[0]?.id}>
                <SelectTrigger><SelectValue placeholder="Sélectionner..." /></SelectTrigger>
                <SelectContent>
                  {categories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.name} — {formatMAD(c.basePriceDay)}/j</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="status">Statut</Label>
              <Select name="status" defaultValue={vehicle?.status || "available"}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(VEHICLE_STATUS).map(([k, v]) => (
                    <SelectItem key={k} value={k}>{v.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Tarification spécifique (libre) — sinon héritée de la catégorie */}
          <div className="rounded-lg border border-border bg-muted/30 p-3">
            <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Tarifs de ce véhicule (MAD HT)</p>
            <p className="mb-3 text-[11px] text-muted-foreground">
              Laissez vide pour appliquer le tarif de la catégorie. Renseignez un prix pour le changer librement — le site public l'affiche immédiatement.
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="priceDay" className="text-xs">Prix / jour</Label>
                <Input
                  id="priceDay" name="priceDay" type="number" min="0" inputMode="numeric"
                  defaultValue={vehicle?.priceDay ?? ""}
                  placeholder={`Hérité : ${selectedCategory?.basePriceDay ?? vehicle?.category.basePriceDay ?? "—"}`}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="price3to6Days" className="text-xs">Prix / jour (3-6 j)</Label>
                <Input
                  id="price3to6Days" name="price3to6Days" type="number" min="0" inputMode="numeric"
                  defaultValue={vehicle?.price3to6Days ?? ""}
                  placeholder={`Hérité : ${selectedCategory?.price3to6Days ?? vehicle?.category.price3to6Days ?? "—"}`}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="price7plusDays" className="text-xs">Prix / jour (7 j et +)</Label>
                <Input
                  id="price7plusDays" name="price7plusDays" type="number" min="0" inputMode="numeric"
                  defaultValue={vehicle?.price7plusDays ?? ""}
                  placeholder={`Hérité : ${selectedCategory?.price7plusDays ?? vehicle?.category.price7plusDays ?? "—"}`}
                />
              </div>
            </div>
          </div>

          {/* Caractéristiques */}
          <div className="grid grid-cols-2 gap-2 sm:gap-3 sm:grid-cols-4">
            <div className="space-y-1.5">
              <Label htmlFor="fuelType">Carburant</Label>
              <Select name="fuelType" defaultValue={vehicle?.fuelType || "essence"}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(FUEL_TYPES).map(([k, v]) => (
                    <SelectItem key={k} value={k}>{v}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="transmission">Boîte</Label>
              <Select name="transmission" defaultValue={vehicle?.transmission || "manuelle"}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(TRANSMISSION_TYPES).map(([k, v]) => (
                    <SelectItem key={k} value={k}>{v}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="seats">Places</Label>
              <Input id="seats" name="seats" type="number" inputMode="numeric" defaultValue={vehicle?.seats || 5} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="doors">Portes</Label>
              <Input id="doors" name="doors" type="number" inputMode="numeric" defaultValue={vehicle?.doors || 5} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="mileage">Kilométrage</Label>
              <Input id="mileage" name="mileage" type="number" inputMode="numeric" defaultValue={vehicle?.mileage || 0} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="vehicle-photo-file">Photo du véhicule</Label>
              <VehiclePhotoInput
                id="vehicle-photo-file"
                initialPhoto={initialPhoto}
                onFile={(file) => { setPhotoFile(file); setPhotoRemoved(false); }}
                onRemove={() => { setPhotoFile(null); setPhotoRemoved(true); }}
              />
            </div>
          </div>

          {/* Documents */}
          <div className="rounded-lg border border-border bg-muted/30 p-3">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Documents & échéances</p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="insuranceExpiry" className="text-xs">Assurance</Label>
                <Input id="insuranceExpiry" name="insuranceExpiry" type="date" defaultValue={vehicle?.insuranceExpiry ? new Date(vehicle.insuranceExpiry).toISOString().split("T")[0] : ""} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="technicalInspection" className="text-xs">Visite technique</Label>
                <Input id="technicalInspection" name="technicalInspection" type="date" defaultValue={vehicle?.technicalInspection ? new Date(vehicle.technicalInspection).toISOString().split("T")[0] : ""} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="vignetteExpiry" className="text-xs">Vignette</Label>
                <Input id="vignetteExpiry" name="vignetteExpiry" type="date" defaultValue={vehicle?.vignetteExpiry ? new Date(vehicle.vignetteExpiry).toISOString().split("T")[0] : ""} />
              </div>
            </div>
          </div>

          {/* AdBlue (si véhicule diesel) */}
          <div className="rounded-lg border border-info/25 bg-info/10 p-3 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-info">Configuration AdBlue (véhicules diesel)</p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="hasAdBlue" className="text-xs">AdBlue actif</Label>
                <select id="hasAdBlue" name="hasAdBlue" className="flex h-9 w-full rounded-md border border-input bg-secondary px-3 text-sm" defaultValue={vehicle?.hasAdBlue ? "true" : "false"}>
                  <option value="false">Non</option>
                  <option value="true">Oui</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="adBlueIntervalKm" className="text-xs">Intervalle (km)</Label>
                <Input id="adBlueIntervalKm" name="adBlueIntervalKm" type="number" inputMode="numeric" defaultValue={vehicle?.adBlueIntervalKm || 10000} placeholder="10000" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="lastAdBlueFillMileage" className="text-xs">Dernier remplissage (km)</Label>
                <Input id="lastAdBlueFillMileage" name="lastAdBlueFillMileage" type="number" inputMode="numeric" defaultValue={vehicle?.lastAdBlueFillMileage || ""} placeholder="0" />
              </div>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Le système générera automatiquement une maintenance quand le véhicule aura parcouru l'intervalle configuré depuis le dernier remplissage.
            </p>
          </div>

          {/* Achat */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="purchaseDate">Date d'achat</Label>
              <Input id="purchaseDate" name="purchaseDate" type="date" defaultValue={vehicle?.purchaseDate ? new Date(vehicle.purchaseDate).toISOString().split("T")[0] : ""} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="purchasePrice">Prix d'achat (MAD)</Label>
              <Input id="purchasePrice" name="purchasePrice" type="number" inputMode="numeric" defaultValue={vehicle?.purchasePrice || ""} />
            </div>
          </div>

          {/* Bloc Tasrih-Saeq (phase 2) : plaque au format portail, contrat,
              dates, statut portail saisi manuellement. État contrôlé envoyé
              séparément via PATCH /api/tasrih/vehicles/[id]. */}
          <TasrihVehicleFormBlock
            value={tasrih}
            onChange={updateTasrih}
            currentPlate={currentPlate}
            vin={currentVin}
          />

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>Annuler</Button>
            <Button type="submit" disabled={saving} variant="brand">
              {saving ? "Enregistrement..." : isEdit ? "Enregistrer" : "Ajouter"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function HistoryStat({ label, value, icon: Icon, tone }: { label: string; value: string; icon: typeof Calendar; tone: "neutral" | "success" | "info" | "warning" }) {
  return (
    <div className="rounded-lg border p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="h-eyebrow">{label}</p>
          <p className="h-amount-md mt-1 truncate">{value}</p>
        </div>
        <IconTile icon={Icon} tone={tone} />
      </div>
    </div>
  );
}

// ============ Composant: Upload photo depuis stockage local ============
// « Importer » / « Changer » doit TOUJOURS ouvrir le sélecteur de fichiers
// (galerie / Fichiers sur mobile, Explorateur / Finder sur desktop).
// ⚠️ Ne jamais remettre l'attribut `capture` sur cet input : il force l'ouverture
// directe de l'appareil photo et empêche de choisir une image existante.
// Sans `capture`, le sélecteur natif du téléphone propose de lui-même
// « Photothèque / Prendre une photo / Fichiers » : l'utilisateur garde le choix.
//
// Pipeline en deux étapes, sans limite bloquante :
//   1. recompression navigateur (canvas → JPEG ≤ 1600 px, < 1 Mo) : reste très
//      en-deçà des limites de payload des plateformes (Vercel ≈ 4,5 Mo) ;
//   2. envoi SEUL en multipart à /api/vehicles/[id]/photo, qui normalise et
//      recompresse côté serveur (sharp). Plus aucune photo ne transite dans le
//      JSON du formulaire → plus d'imports refusés silencieusement.
function VehiclePhotoInput({
  id = "vehicle-photo-file",
  initialPhoto,
  onFile,
  onRemove,
}: {
  id?: string;
  initialPhoto: string;
  onFile: (file: File) => void;
  onRemove: () => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState(initialPhoto);
  const [processing, setProcessing] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const openPicker = () => {
    if (!processing) inputRef.current?.click();
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const picked = input.files?.[0];
    // Réinitialiser la valeur : permet de re-sélectionner le même fichier
    // (sinon l'événement `change` ne se déclenche plus) et libère la référence.
    input.value = "";
    if (!picked || processing) return;
    if (picked.size > VEHICLE_PHOTO_MAX_INPUT_BYTES) {
      toast.error(
        `Image trop volumineuse (max ${Math.round(VEHICLE_PHOTO_MAX_INPUT_BYTES / 1_000_000)} Mo)`,
      );
      return;
    }
    setProcessing(true);
    try {
      // Recompression navigateur ; les formats exotiques (HEIC iPhone, WebP…)
      // sont normalisés en JPEG standard lisible partout (site public inclus).
      const dataUrl = await readAndCompressVehiclePhoto(picked);
      const blob = await (await fetch(dataUrl)).blob();
      const compressed = new File([blob], `photo-${Date.now()}.jpg`, {
        type: "image/jpeg",
      });
      setFile(compressed);
      setPreview(dataUrl);
      onFile(compressed);
    } catch (err) {
      toast.error(
        err instanceof VehiclePhotoError
          ? err.message
          : "Impossible de lire cette image",
      );
    } finally {
      setProcessing(false);
    }
  };

  const removePhoto = () => {
    setFile(null);
    setPreview("");
    onRemove();
  };

  return (
    <div className="flex items-center gap-3">
      {preview ? (
        <div className="relative h-16 w-24 shrink-0 overflow-hidden rounded-lg border border-border">
          {/* onError : l'aperçu initial pointe vers /api/vehicles/[id]/image —
              si le véhicule n'a pas de photo (404), on repasse sur le bouton
              d'import au lieu d'une vignette cassée. */}
          <img src={preview} alt="Véhicule" onError={() => setPreview("")} className="h-full w-full object-cover" />
          <button
            type="button"
            aria-label="Retirer la photo"
            title="Retirer la photo"
            onClick={removePhoto}
            className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-ink/60 text-paper-raised"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={openPicker}
          aria-label="Importer une photo du véhicule"
          className="flex h-16 w-24 shrink-0 items-center justify-center rounded-lg border-2 border-dashed border-border bg-muted/30 transition-colors hover:border-primary/40 hover:bg-muted/50"
        >
          <Car className="h-6 w-6 text-n400" />
        </button>
      )}
      {/* Sélecteur de fichiers : `accept="image/*"` SANS `capture` → galerie/fichiers
          sur mobile ET desktop (l'appareil photo reste proposé par l'OS, sans être imposé). */}
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept="image/*"
        onChange={handleFile}
        className="sr-only"
        tabIndex={-1}
      />
      <Button type="button" variant="outline" size="sm" className="gap-1.5" onClick={openPicker} disabled={processing}>
        <Upload className="h-3.5 w-3.5" />
        {file ? "Changer" : "Importer"}
      </Button>
    </div>
  );
}

// ============ Composant: Dépenses véhicule ============
const EXPENSE_TYPES: Record<string, { label: string; icon: typeof Fuel }> = {
  fuel: { label: "Carburant", icon: Fuel },
  insurance: { label: "Assurance", icon: ShieldCheck },
  maintenance: { label: "Maintenance", icon: Wrench },
  repair: { label: "Réparation", icon: Wrench },
  registration: { label: "Immatriculation", icon: FileText },
  parking: { label: "Parking", icon: Car },
  toll: { label: "Péage", icon: Receipt },
  other: { label: "Autre", icon: Receipt },
};

function VehicleExpenses({ vehicleId }: { vehicleId: string }) {
  const [expenses, setExpenses] = useState<any[]>([]);
  const [stats, setStats] = useState({ totalHT: 0, totalTTC: 0, count: 0 });
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/vehicles/${vehicleId}/expenses`);
      if (res.ok) {
        const data = await res.json();
        setExpenses(data.expenses);
        setStats({ totalHT: data.totalHT, totalTTC: data.totalTTC, count: data.count });
      }
    } finally { setLoading(false); }
  }, [vehicleId]);

  useEffect(() => { loadData(); }, [loadData]);

  const handleDelete = async (expenseId: string) => {
    if (!confirm("Supprimer cette dépense ?")) return;
    await fetch(`/api/vehicles/${vehicleId}/expenses?expenseId=${expenseId}`, { method: "DELETE" });
    toast.success("Dépense supprimée");
    loadData();
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data = Object.fromEntries(formData.entries());
    const res = await fetch(`/api/vehicles/${vehicleId}/expenses`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (res.ok) { toast.success("Dépense ajoutée"); setShowForm(false); loadData(); }
    else { toast.error("Erreur"); }
  };

  if (loading) return <div className="h-40 animate-pulse rounded-xl bg-muted" />;

  return (
    <div className="space-y-4">
      {/* Stats */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        <div className="rounded-lg border border-border p-2.5 sm:p-3">
          <p className="text-[10px] uppercase text-muted-foreground">Total dépenses HT</p>
          <p className="mt-1 text-lg font-bold">{formatMAD(stats.totalHT)}</p>
        </div>
        <div className="rounded-lg border border-border p-3">
          <p className="text-[10px] uppercase text-muted-foreground">Total TTC</p>
          <p className="mt-1 text-lg font-bold">{formatMAD(stats.totalTTC)}</p>
        </div>
        <div className="rounded-lg border border-border p-3">
          <p className="text-[10px] uppercase text-muted-foreground">Nombre</p>
          <p className="mt-1 text-lg font-bold">{stats.count}</p>
        </div>
      </div>

      <div className="flex items-center justify-between">
        <h4 className="flex items-center gap-2 text-sm font-medium">
          <TrendingDown className="h-4 w-4 text-muted-foreground" /> Dépenses ({expenses.length})
        </h4>
        <Button size="sm" onClick={() => setShowForm(!showForm)} className="gap-1.5">
          <Plus className="h-3.5 w-3.5" /> Ajouter
        </Button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="space-y-3 rounded-lg border border-border p-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="exp-type">Type</Label>
              <select id="exp-type" name="type" className="flex h-9 w-full rounded-md border border-input bg-secondary px-3 text-sm" defaultValue="fuel">
                {Object.entries(EXPENSE_TYPES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="exp-title">Titre *</Label>
              <Input id="exp-title" name="title" required placeholder="Plein de carburant" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="exp-amount">Montant HT (MAD) *</Label>
              <Input id="exp-amount" name="amountHT" type="number" inputMode="decimal" required placeholder="500" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="exp-date">Date</Label>
              <Input id="exp-date" name="expenseDate" type="date" required defaultValue={new Date().toISOString().split("T")[0]} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="exp-vendor">Fournisseur</Label>
              <Input id="exp-vendor" name="vendor" placeholder="Shell Casablanca" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="exp-tva">Taux TVA</Label>
              <select id="exp-tva" name="tvaRate" className="flex h-9 w-full rounded-md border border-input bg-secondary px-3 text-sm" defaultValue="0.2">
                <option value="0.2">20%</option>
                <option value="0.14">14%</option>
                <option value="0.1">10%</option>
                <option value="0.07">7%</option>
                <option value="0">0%</option>
              </select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="exp-desc">Description</Label>
            <Textarea id="exp-desc" name="description" rows={2} placeholder="Détails..." />
          </div>
          <div className="flex gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setShowForm(false)}>Annuler</Button>
            <Button type="submit" size="sm">Enregistrer</Button>
          </div>
        </form>
      )}

      {expenses.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
          Aucune dépense enregistrée
        </p>
      ) : (
        <PeekList items={expenses}>
          {(e) => {
            const type = EXPENSE_TYPES[e.type as keyof typeof EXPENSE_TYPES];
            return (
              <div className="flex items-center gap-3 rounded-lg border border-border/60 p-3 hover:bg-muted/40">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-neutral-tint">
                  {type && <type.icon className="h-4 w-4 text-neutral-status" />}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium">{e.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {type?.label} · {formatDate(e.expenseDate)}{e.vendor ? ` · ${e.vendor}` : ""}
                  </p>
                  {e.description && <p className="mt-0.5 text-[11px] text-muted-foreground">{e.description}</p>}
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-sm font-semibold">{formatMAD(e.amountTTC)}</p>
                  <p className="text-[10px] text-muted-foreground">HT {formatMAD(e.amountHT)} + TVA {formatMAD(e.tvaAmount)}</p>
                </div>
                <Button variant="ghost" size="icon" className="h-7 w-7 text-danger hover:bg-danger-soft" onClick={() => handleDelete(e.id)}>
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            );
          }}
        </PeekList>
      )}
    </div>
  );
}

// =================== Gestion des catégories et de leurs tarifs ===================
// Les tarifs de catégorie s'appliquent aux véhicules qui n'ont pas de tarif
// spécifique. Toute modification est répercutée immédiatement sur le site
// public (purge des caches + pages relues en continu depuis la base).
function CategoriesDialog({
  categories,
  onClose,
  onChanged,
}: {
  categories: Category[];
  onClose: () => void;
  onChanged: () => void;
}) {
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] w-[95vw] overflow-y-auto scrollbar-thin">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Tags className="h-4 w-4" /> Tarifs & catégories
          </DialogTitle>
          <DialogDescription>
            Modifiez librement les tarifs de chaque catégorie (MAD HT/jour). Les véhicules sans
            tarif spécifique suivent automatiquement ces prix — sur l'application ET le site public.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          {categories.map((c) => (
            <CategoryRow key={c.id} category={c} onChanged={onChanged} />
          ))}
          {categories.length === 0 && (
            <p className="rounded-lg border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
              Aucune catégorie — créez la première ci-dessous.
            </p>
          )}
          <NewCategoryForm onChanged={onChanged} />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Fermer</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function CategoryRow({ category, onChanged }: { category: Category; onChanged: () => void }) {
  const [saving, setSaving] = useState(false);
  const vehicleCount = category._count?.vehicles ?? 0;

  const save = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setSaving(true);
    try {
      const res = await fetch(`/api/categories/${category.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: fd.get("name"),
          basePriceDay: fd.get("basePriceDay"),
          price3to6Days: fd.get("price3to6Days") || "",
          price7plusDays: fd.get("price7plusDays") || "",
        }),
      });
      if (res.ok) {
        toast.success(`Catégorie « ${category.name} » mise à jour — site public synchronisé`);
        onChanged();
      } else {
        let message = "Erreur lors de la mise à jour";
        try {
          const err = await res.json();
          if (err?.error) message = err.error;
        } catch { /* non-JSON */ }
        toast.error(message);
      }
    } catch {
      toast.error("Erreur réseau");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!confirm(`Supprimer la catégorie « ${category.name} » ?`)) return;
    try {
      const res = await fetch(`/api/categories/${category.id}`, { method: "DELETE" });
      if (res.ok) {
        toast.success("Catégorie supprimée");
        onChanged();
      } else {
        let message = "Suppression impossible";
        try {
          const err = await res.json();
          if (err?.error) message = err.error;
        } catch { /* non-JSON */ }
        toast.error(message);
      }
    } catch {
      toast.error("Erreur réseau");
    }
  };

  return (
    <form onSubmit={save} className="rounded-lg border border-border p-3">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        <div className="space-y-1.5 sm:col-span-2">
          <Label className="text-xs">Nom</Label>
          <Input name="name" defaultValue={category.name} required />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs">Prix / jour *</Label>
          <Input name="basePriceDay" type="number" inputMode="numeric" min="1" required defaultValue={category.basePriceDay} />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs">3-6 jours</Label>
          <Input name="price3to6Days" type="number" inputMode="numeric" min="0" defaultValue={category.price3to6Days ?? ""} placeholder="—" />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs">7 jours et +</Label>
          <Input name="price7plusDays" type="number" inputMode="numeric" min="0" defaultValue={category.price7plusDays ?? ""} placeholder="—" />
        </div>
      </div>
      <div className="mt-2 flex items-center justify-between">
        <span className="h-ref">
          {vehicleCount} véhicule{vehicleCount > 1 ? "s" : ""}
        </span>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="gap-1 text-destructive hover:text-destructive"
            onClick={remove}
            disabled={saving || vehicleCount > 0}
            title={vehicleCount > 0 ? "Déplacez les véhicules vers une autre catégorie avant de supprimer" : "Supprimer"}
          >
            <Trash2 className="h-3.5 w-3.5" /> Supprimer
          </Button>
          <Button type="submit" variant="outline" size="sm" disabled={saving}>
            {saving ? "Enregistrement…" : "Enregistrer"}
          </Button>
        </div>
      </div>
    </form>
  );
}

function NewCategoryForm({ onChanged }: { onChanged: () => void }) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const create = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setSaving(true);
    try {
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: fd.get("name"),
          basePriceDay: fd.get("basePriceDay"),
          price3to6Days: fd.get("price3to6Days") || "",
          price7plusDays: fd.get("price7plusDays") || "",
        }),
      });
      if (res.ok) {
        toast.success("Catégorie créée — disponible immédiatement sur le site public");
        setOpen(false);
        onChanged();
      } else {
        let message = "Erreur lors de la création";
        try {
          const err = await res.json();
          if (err?.error) message = err.error;
        } catch { /* non-JSON */ }
        toast.error(message);
      }
    } catch {
      toast.error("Erreur réseau");
    } finally {
      setSaving(false);
    }
  };

  if (!open) {
    return (
      <Button variant="ghost" size="sm" className="gap-1.5" onClick={() => setOpen(true)}>
        <Plus className="h-3.5 w-3.5" /> Nouvelle catégorie
      </Button>
    );
  }

  return (
    <form onSubmit={create} className="rounded-lg border-2 border-dashed border-border p-3">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        <div className="space-y-1.5 sm:col-span-2">
          <Label className="text-xs">Nom *</Label>
          <Input name="name" required placeholder="Ex : Berline Premium" />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs">Prix / jour *</Label>
          <Input name="basePriceDay" type="number" inputMode="numeric" min="1" required placeholder="450" />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs">3-6 jours</Label>
          <Input name="price3to6Days" type="number" inputMode="numeric" min="0" placeholder="—" />
        </div>
        <div className="space-y-1.5">
          <Label className="text-xs">7 jours et +</Label>
          <Input name="price7plusDays" type="number" inputMode="numeric" min="0" placeholder="—" />
        </div>
      </div>
      <div className="mt-2 flex justify-end gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>Annuler</Button>
        <Button type="submit" variant="outline" size="sm" disabled={saving}>
          {saving ? "Création…" : "Créer"}
        </Button>
      </div>
    </form>
  );
}
