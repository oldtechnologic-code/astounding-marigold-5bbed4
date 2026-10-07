"use client";

import { useState } from "react";
import { DashboardView } from "@/components/views/dashboard-view";
import { VehiclesView } from "@/components/views/vehicles-view";
import { ReservationsView } from "@/components/views/reservations-view";
import { ClientsView } from "@/components/views/clients-view";
import { InvoicesView } from "@/components/views/invoices-view";
import { MaintenanceView } from "@/components/views/maintenance-view";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { NotificationsMenu } from "@/components/shared/notifications-menu";
import { UserMenu, type MenuUser } from "@/components/shared/user-menu";
import { Toaster } from "@/components/ui/sonner";
import { toast } from "@/lib/sonner-util";
import { cn } from "@/lib/utils";
import { buildNotifications, NEW_RESERVATION_WINDOW_DAYS } from "@/lib/notifications";
import { buildReservationsByStatus } from "@/lib/constants";
import * as M from "./mock-data";

/* ============================================================
   Aperçu de conception — page de démonstration hors base de données.
   Les composants réels sont rendus, alimentés par db/export/*.json
   via un stub de fetch. À retirer avant la mise en production.
   ============================================================ */

type Resp = { ok: boolean; status: number; json: () => Promise<unknown> };
const okJson = (data: unknown, status = 200): Resp => ({ ok: status < 400, status, json: async () => data });

const sum = (arr: Array<Record<string, unknown>>, key: string) =>
  arr.reduce((s, e) => s + (Number(e[key]) || 0), 0);

/* ---- Recalage temporel de l'aperçu (démo uniquement) ------------------
   L'export figé date du 06/09/2026 : sans recalage, toutes les échéances
   apparaissent périmées et aucune réservation n'est « nouvelle ». On
   décale donc l'ensemble des dates pour qu'elles restent vivantes, et on
   étale les dates de création des réservations sur les derniers jours
   afin d'illustrer le tri « nouvelles d'abord ». */
const DEMO_REFERENCE = Date.parse("2026-09-06T08:16:30.521Z");
const DEMO_OFFSET = Date.now() - DEMO_REFERENCE;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/;
const HOUR = 60 * 60 * 1000;

function shiftDates<T>(value: T): T {
  if (typeof value === "string") {
    return (ISO_DATE.test(value)
      ? new Date(Date.parse(value) + DEMO_OFFSET).toISOString()
      : value) as unknown as T;
  }
  if (Array.isArray(value)) return value.map((v) => shiftDates(v)) as unknown as T;
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) out[k] = shiftDates(v);
    return out as unknown as T;
  }
  return value;
}

type DemoReservation = Record<string, any> & { createdAt: string; status: string };

/**
 * Démo de réservation : 19 dossiers, avec la répartition présentée dans la
 * maquette (2 à traiter, 10 confirmés, 6 en cours, 1 terminé). Les véhicules,
 * clients et montants restent dérivés des fixtures de l'application.
 */
const BASE_RESERVATIONS = (shiftDates(M.RESERVATIONS) as DemoReservation[])
  .slice()
  .sort((a, b) => String(a.reference).localeCompare(String(b.reference)));
const DEMO_STATUS_SEQUENCE = [
  "pending", "pending",
  ...Array.from({ length: 10 }, () => "confirmed"),
  ...Array.from({ length: 6 }, () => "active"),
  "completed",
];
const RESERVATIONS: DemoReservation[] = DEMO_STATUS_SEQUENCE.map((status, index) => {
  const base = BASE_RESERVATIONS[index % BASE_RESERVATIONS.length];
  const sourceVehicle = base.vehicle as Record<string, any>;
  const vehicle = index === 0
    ? { ...sourceVehicle, brand: "Peugeot", model: "208", plate: "24680-L-856" }
    : index === 1
      ? { ...sourceVehicle, brand: "Opel", model: "Corsa", plate: "13579-P-4" }
      : sourceVehicle;
  const client = base.client as Record<string, any>;
  const days = index === 0 ? 16 : index === 1 ? 5 : 3 + (index % 8);
  const startOffsetDays = index === 0 ? 0 : index === 1 ? 4 : index >= 12 && index <= 17 ? -1 : index === 18 ? -12 : 5 + index;
  const start = new Date(Date.UTC(2026, 9, 7 + startOffsetDays, 10, 0, 0));
  const end = new Date(start.getTime() + days * 24 * HOUR);
  const dailyPriceHT = Number(base.dailyPriceHT) || 320;
  const subtotalHT = dailyPriceHT * days;
  const tvaAmount = Math.round(subtotalHT * 0.2);
  const createdAt = index === 0
    ? new Date(Date.now() - 47 * HOUR).toISOString()
    : new Date(Date.now() - (3 + index * 2) * 24 * HOUR).toISOString();

  return {
    ...base,
    id: index < BASE_RESERVATIONS.length ? base.id : `${base.id}-demo-${index}`,
    reference: `RES-2026-${String(index + 1).padStart(4, "0")}`,
    status,
    vehicle,
    client,
    startDate: start.toISOString(),
    endDate: end.toISOString(),
    days,
    dailyPriceHT,
    subtotalHT,
    tvaAmount,
    totalTTC: subtotalHT + tvaAmount,
    depositAmount: Number(base.depositAmount) || dailyPriceHT * 2,
    createdAt,
    updatedAt: createdAt,
  };
});

const MAINTENANCE = shiftDates(M.MAINTENANCE) as Array<Record<string, unknown>>;
const VEHICLES = shiftDates(M.VEHICLES) as Array<Record<string, unknown>>;
const DASHBOARD = shiftDates(M.DASHBOARD) as Record<string, unknown>;

const newSince = Date.now() - NEW_RESERVATION_WINDOW_DAYS * 24 * HOUR;
const DEMO_DASHBOARD = {
  ...DASHBOARD,
  // Répartition par statut : même forme que /api/dashboard — tous les
  // statuts du cycle de vie, même à 0, pour une légende complète.
  reservationsByStatus: buildReservationsByStatus(
    RESERVATIONS.reduce<Record<string, number>>((acc, r) => {
      acc[r.status] = (acc[r.status] ?? 0) + 1;
      return acc;
    }, {})
  ),
  // Nouvelles réservations : les plus récentes d'abord, avec leurs dates.
  recentReservations: RESERVATIONS.filter((r) => r.status !== "cancelled").slice(0, 8),
  newReservationsCount: RESERVATIONS.filter(
    (r) => r.status !== "cancelled" && Date.parse(r.createdAt) >= newSince
  ).length,
  pendingToConfirm: RESERVATIONS.filter((r) => r.status === "pending").length,
};

function demoNotifications() {
  const now = new Date();
  const notifications = buildNotifications(
    {
      reservations: RESERVATIONS as never,
      maintenance: MAINTENANCE.filter((m) =>
        ["scheduled", "in_progress"].includes(String(m.status))
      ) as never,
      unpaid: {
        count: RESERVATIONS.filter((r) => r.paymentStatus === "unpaid" && r.status !== "cancelled").length,
        total: RESERVATIONS.filter((r) => r.paymentStatus === "unpaid" && r.status !== "cancelled")
          .reduce((s, r) => s + Number(r.totalTTC || 0), 0),
        lastCreatedAt: RESERVATIONS.find((r) => r.paymentStatus === "unpaid")?.createdAt ?? null,
      },
    },
    now
  );
  return {
    notifications,
    counts: {
      total: notifications.length,
      new: notifications.filter((n) => n.group === "new").length,
      alerts: notifications.filter((n) => n.group === "alert").length,
    },
    generatedAt: now.toISOString(),
  };
}
/** Compte fictif du menu utilisateur (aperçu : aucune session réelle). */
const DEMO_USER: MenuUser = {
  id: "demo-admin",
  email: "ahmed@ahmed-red-cars.ma",
  name: "Ahmed Bennani",
  role: "admin",
  agency: "Casablanca",
  lastLoginAt: new Date(Date.now() - 3 * HOUR).toISOString(),
  createdAt: new Date(Date.now() - 400 * 24 * HOUR).toISOString(),
  updatedAt: new Date(Date.now() - 3 * HOUR).toISOString(),
};

function mockFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Resp> {
  const url = typeof input === "string" ? input : (input as { url: string }).url;
  const u = new URL(url, "http://localhost");
  const p = u.pathname;
  const q = (k: string) => u.searchParams.get(k);

  // Les décisions de statut et la suppression restent interactives dans la démo.
  if (init?.method === "PUT" || init?.method === "DELETE") {
    const reservationMatch = p.match(/^\/api\/reservations\/([^/]+)$/);
    if (reservationMatch) {
      const index = RESERVATIONS.findIndex((reservation) => reservation.id === reservationMatch[1]);
      if (index >= 0 && init.method === "PUT") {
        let update: Record<string, unknown> = {};
        try { update = JSON.parse(String(init.body || "{}")); } catch {}
        RESERVATIONS[index] = { ...RESERVATIONS[index], ...update, updatedAt: new Date().toISOString() };
        return Promise.resolve(okJson(RESERVATIONS[index]));
      }
      if (index >= 0 && init.method === "DELETE") {
        RESERVATIONS.splice(index, 1);
        return Promise.resolve(okJson({ ok: true }));
      }
    }
  }

  // Autres mutations : succès simulé (l'aperçu ne persiste pas ces données).
  if (init?.method && init.method !== "GET") {
    // Profil : on renvoie la forme réelle pour que le menu utilisateur se
    // comporte comme en production (toasts, rafraîchissement du bandeau).
    if (p === "/api/profile") return Promise.resolve(okJson({ user: DEMO_USER, hasAvatar: false }));
    if (p === "/api/profile/avatar") {
      return Promise.resolve(okJson({ user: DEMO_USER, hasAvatar: init.method === "POST" }));
    }
    return Promise.resolve(okJson({ ok: true }));
  }

  if (p === "/api/profile") return Promise.resolve(okJson({ user: DEMO_USER, hasAvatar: false }));

  if (p === "/api/dashboard") return Promise.resolve(okJson(DEMO_DASHBOARD));
  if (p === "/api/notifications") return Promise.resolve(okJson(demoNotifications()));
  if (p === "/api/expenses/summary") return Promise.resolve(okJson(M.EXPENSES_SUMMARY));
  if (p === "/api/accounting") return Promise.resolve(okJson(M.ACCOUNTING));
  if (p === "/api/categories") return Promise.resolve(okJson(M.CATEGORIES));

  if (p === "/api/vehicles") {
    const cat = q("categoryId");
    const list = cat && cat !== "all" ? VEHICLES.filter((v) => v.categoryId === cat) : VEHICLES;
    return Promise.resolve(okJson(list));
  }
  let m = p.match(/^\/api\/vehicles\/([^/]+)$/);
  if (m) return Promise.resolve(okJson(VEHICLES.find((v) => v.id === m![1]) || null));
  m = p.match(/^\/api\/vehicles\/([^/]+)\/expenses$/);
  if (m) {
    const list = M.EXPENSES.filter((e) => e.vehicleId === m![1]);
    return Promise.resolve(okJson({
      expenses: list,
      totalHT: sum(list, "amountHT"),
      totalTTC: sum(list, "amountTTC"),
      count: list.length,
    }));
  }

  if (p === "/api/reservations") {
    let list = RESERVATIONS;
    const clientId = q("clientId");
    const vehicleId = q("vehicleId");
    const status = q("status");
    const sort = q("sort") ?? "recent";
    const search = q("search")?.toLowerCase();
    if (clientId) list = list.filter((r) => r.clientId === clientId);
    if (vehicleId) list = list.filter((r) => r.vehicleId === vehicleId);
    if (status && status !== "all") list = list.filter((r) => r.status === status);
    if (search) list = list.filter((r) =>
      `${r.reference} ${(r.client as any)?.firstName ?? ""} ${(r.client as any)?.lastName ?? ""} ${(r.vehicle as any)?.plate ?? ""}`.toLowerCase().includes(search)
    );
    // Même ordre que l'API : nouvelles réservations d'abord par défaut.
    const ts = (v: unknown) => Date.parse(String(v));
    list = [...list].sort((a, b) => {
      switch (sort) {
        case "start_asc": return ts(a.startDate) - ts(b.startDate);
        case "start_desc": return ts(b.startDate) - ts(a.startDate);
        case "end_asc": return ts(a.endDate) - ts(b.endDate);
        case "amount_desc": return Number(b.totalTTC) - Number(a.totalTTC);
        default: return ts(b.createdAt) - ts(a.createdAt);
      }
    });
    return Promise.resolve(okJson(list));
  }
  m = p.match(/^\/api\/reservations\/([^/]+)$/);
  if (m) return Promise.resolve(okJson(RESERVATIONS.find((r) => r.id === m![1]) || null));

  if (p === "/api/clients") {
    let list = M.CLIENTS;
    const search = q("search")?.toLowerCase();
    if (search) list = list.filter((c) =>
      `${c.firstName} ${c.lastName} ${c.companyName ?? ""} ${c.email ?? ""}`.toLowerCase().includes(search)
    );
    return Promise.resolve(okJson(list));
  }
  if (p === "/api/clients/blacklisted") return Promise.resolve(okJson(M.CLIENTS.filter((c) => c.blacklisted)));

  if (p === "/api/invoices") {
    let list = M.INVOICES;
    const status = q("status");
    if (status && status !== "all") list = list.filter((i) => i.status === status);
    return Promise.resolve(okJson(list));
  }

  if (p === "/api/maintenance") {
    let list = MAINTENANCE;
    const status = q("status");
    if (status && status !== "all") list = list.filter((r) => r.status === status);
    return Promise.resolve(okJson(list));
  }

  return Promise.resolve(okJson({ error: `mock non implémenté: ${p}` }, 404));
}

if (typeof window !== "undefined") {
  window.fetch = mockFetch as unknown as typeof fetch;
}

const TABS = [
  { id: "dashboard", label: "Tableau de bord" },
  { id: "vehicles", label: "Flotte" },
  { id: "reservations", label: "Réservations" },
  { id: "clients", label: "Clients" },
  { id: "invoices", label: "Factures" },
  { id: "maintenance", label: "Maintenance" },
] as const;

type TabId = (typeof TABS)[number]["id"];

export default function DemoPage() {
  const [tab, setTab] = useState<TabId>("reservations");

  return (
    <div className="min-h-dvh bg-surface-canvas">
      {/* En-tête opaque sur le canevas : ni filet, ni flou — la barre colle au fond. */}
      <header className="sticky top-0 z-30 bg-surface-canvas">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-3 px-4 lg:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-lg bg-surface-field">
              <img src="/logo-agence.png" alt="logo" className="h-full w-full object-cover" />
            </div>
            <div className="leading-tight">
              <p className="text-sm font-bold">Aperçu de conception</p>
              <p className="text-[10px] text-muted-foreground">Données de démonstration · hors base de données</p>
            </div>
          </div>
          <div className="flex flex-1 items-center justify-end gap-2">
            {/* Centre de notifications — nouvelles réservations en tête */}
            <NotificationsMenu onNavigate={(t) => setTab(t as TabId)} />
            <ThemeToggle />
            {/* Menu utilisateur : identité, profil, mot de passe, déconnexion */}
            <UserMenu
              user={DEMO_USER}
              onSignedOut={() => toast.info("Déconnexion simulée", { description: "Aperçu de conception : aucune session réelle." })}
              className="relative z-10 max-md:ms-1 max-md:h-11 max-md:w-11 max-md:justify-center max-md:rounded-xl"
            />
          </div>
        </div>
        <div className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 scrollbar-thin lg:px-6">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={cn(
                "shrink-0 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors duration-150",
                tab === t.id
                  ? "bg-surface-selected text-brand-text"
                  : "text-muted-foreground hover:bg-surface-card-hover hover:text-foreground"
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
      </header>

      {/* Feuille unique : les cartes des vues gagnent un cran de ton au-dessus. */}
      <main className="mx-auto max-w-7xl px-4 pb-6 lg:px-6 lg:pb-8">
        <div className="rounded-sheet bg-surface-sheet p-4 lg:p-6">
          {tab === "dashboard" && <DashboardView onNavigate={(t) => setTab(t as TabId)} />}
          {tab === "vehicles" && <VehiclesView />}
          {tab === "reservations" && <ReservationsView />}
          {tab === "clients" && <ClientsView />}
          {tab === "invoices" && <InvoicesView />}
          {tab === "maintenance" && <MaintenanceView />}
        </div>
      </main>

      <Toaster />
    </div>
  );
}
