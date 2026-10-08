"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  countUnread,
  isUnread,
  timeAgoLabel,
  type AppNotification,
  type NotificationKind,
  type NotificationTone,
  type NotificationsPayload,
} from "@/lib/notifications";
import { onCountersRefresh } from "@/lib/refresh-bus";

import {
  AppIcon,
  AppIconPill,
  type AppIconName,
} from "@/components/shared/app-icon";

/* ============================================================
   Centre de notifications (bouton cloche de l'en-tête).

   Auparavant la cloche n'affichait qu'un compteur de maintenances et
   renvoyait vers l'onglet Maintenance : aucune nouvelle réservation,
   aucun retour en retard, aucun impayé n'était visible. Elle ouvre
   désormais un vrai fil d'événements, daté, avec les **nouvelles
   réservations en tête**.

   - actualisation automatique toutes les 60 s + au retour sur l'onglet ;
   - pastille = nombre d'événements apparus depuis la dernière lecture
     (mémorisée localement, bouton « Tout marquer comme lu ») ;
   - un clic sur une ligne ouvre l'écran concerné.
   ============================================================ */

const STORAGE_KEY = "arc.notifications.lastReadAt";
/** Lectures unitaires : ids des notifications cliquées (lues une à une). */
const STORAGE_READ_IDS_KEY = "arc.notifications.readIds";
const REFRESH_MS = 60_000;
/** Au-delà de ce nombre, la pastille affiche « 99+ » (nombre exact avant). */
const BADGE_MAX = 99;

const KIND_ICON: Record<NotificationKind, AppIconName> = {
  reservation_new: "calendar-add",
  reservation_pending: "deadline",
  departure_soon: "vehicle",
  return_overdue: "warning",
  return_soon: "clock",
  signature_missing: "signature",
  maintenance_overdue: "maintenance",
  maintenance_soon: "maintenance",
  payment_unpaid: "cash",
  infraction_action: "infraction",
  sinistre_deadline: "claims",
};

const TONE_TEXT: Record<NotificationTone, string> = {
  danger: "text-destructive",
  warning: "text-warning",
  info: "text-info",
  success: "text-success",
  neutral: "text-muted-foreground",
};

/** Dernière lecture mémorisée sur le poste (pas de table supplémentaire). */
function readLastReadAt(): string | null {
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null; // stockage indisponible : tout est considéré comme non lu
  }
}

/** Ids des notifications lues une à une (clic sur la ligne). */
function readReadIds(): Set<string> {
  try {
    const raw = window.localStorage.getItem(STORAGE_READ_IDS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return new Set(
      Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string") : [],
    );
  } catch {
    return new Set();
  }
}

function persistReadIds(ids: Set<string>): void {
  try {
    window.localStorage.setItem(STORAGE_READ_IDS_KEY, JSON.stringify([...ids]));
  } catch {
    /* stockage indisponible : la lecture unitaire ne survivra pas au rechargement */
  }
}

export function NotificationsMenu({
  onNavigate,
  className,
}: {
  onNavigate?: (tab: string) => void;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<AppNotification[]>([]);
  const [generatedAt, setGeneratedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [lastReadAt, setLastReadAt] = useState<string | null>(null);
  const [readIds, setReadIds] = useState<Set<string>>(() => new Set());
  const [reloadKey, setReloadKey] = useState(0);

  const refresh = () => setReloadKey((k) => k + 1);

  // Chargement du fil : au montage, à chaque actualisation demandée
  // (bouton, minuterie, retour sur l'onglet, ouverture du panneau).
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/notifications", {
          credentials: "include",
        });
        if (!res.ok) throw new Error(String(res.status));
        const data: NotificationsPayload = await res.json();
        if (cancelled) return;
        const list = Array.isArray(data?.notifications)
          ? data.notifications
          : [];
        setItems(list);
        setGeneratedAt(data?.generatedAt ?? new Date().toISOString());
        setLastReadAt(readLastReadAt());
        // Purge : on ne conserve que les lectures d'éléments encore présents
        // (les éléments traités sortent du fil — inutile de garder leur id).
        const stored = readReadIds();
        const present = new Set(list.map((n) => n.id));
        const pruned = new Set([...stored].filter((id) => present.has(id)));
        if (pruned.size !== stored.size) persistReadIds(pruned);
        setReadIds(pruned);
        setError(false);
      } catch {
        if (!cancelled) setError(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  // Actualisation automatique toutes les 60 s + au retour sur l'onglet
  // + immédiatement après chaque action réussie ailleurs dans l'application
  // (confirmation, maintenance terminée, retour, paiement…) via le bus.
  useEffect(() => {
    const timer = setInterval(() => setReloadKey((k) => k + 1), REFRESH_MS);
    const onFocus = () => setReloadKey((k) => k + 1);
    window.addEventListener("focus", onFocus);
    const offRefresh = onCountersRefresh(() => setReloadKey((k) => k + 1));
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", onFocus);
      offRefresh();
    };
  }, []);

  const unreadCount = useMemo(
    () => countUnread(items, lastReadAt, readIds),
    [items, lastReadAt, readIds],
  );
  const newItems = useMemo(
    () => items.filter((n) => n.group === "new"),
    [items],
  );
  const alertItems = useMemo(
    () => items.filter((n) => n.group === "alert"),
    [items],
  );
  const [filter, setFilter] = useState<"all" | "alert" | "new">("all");
  const filteredItems = useMemo(() => {
    const selected =
      filter === "all"
        ? items
        : items.filter((n) => n.group === (filter === "new" ? "new" : "alert"));
    return [...selected].sort((a, b) =>
      filter === "all"
        ? a.group === b.group
          ? 0
          : a.group === "alert"
            ? -1
            : 1
        : 0,
    );
  }, [filter, items]);

  const markAllRead = () => {
    const stamp = generatedAt ?? new Date().toISOString();
    setLastReadAt(stamp);
    try {
      window.localStorage.setItem(STORAGE_KEY, stamp);
    } catch {
      /* ignoré */
    }
    // Les lectures unitaires deviennent redondantes : on repart à zéro.
    const empty = new Set<string>();
    setReadIds(empty);
    persistReadIds(empty);
  };

  // Cliquer une notification la marque LUE (et ouvre l'écran concerné).
  const handleSelect = (n: AppNotification) => {
    setReadIds((prev) => {
      if (prev.has(n.id)) return prev;
      const next = new Set(prev);
      next.add(n.id);
      persistReadIds(next);
      return next;
    });
    setOpen(false);
    onNavigate?.(n.target);
  };

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        // Rafraîchit à l'ouverture pour ne jamais afficher un fil périmé.
        if (next) refresh();
      }}
    >
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className={cn("relative rounded-full", className)}
          title={
            unreadCount > 0
              ? `${unreadCount} nouvel(le)s événement(s)`
              : items.length > 0
                ? `${items.length} élément(s) en cours`
                : "Aucune notification"
          }
          aria-label={
            unreadCount > 0
              ? `Notifications — ${unreadCount} nouvelle(s)`
              : "Notifications"
          }
        >
          <AppIcon name="notification" size="sm" />
          {unreadCount > 0 ? (
            // Nombre exact jusqu'à 99, puis « 99+ » (l'ancien plafond « 9+ »
            // masquait toute évolution du compteur).
            <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-info px-1 text-[10px] font-bold tabular-nums text-info-foreground">
              {unreadCount > BADGE_MAX ? `${BADGE_MAX}+` : unreadCount}
            </span>
          ) : (
            // Tout est lu mais des dossiers restent ouverts : point discret,
            // la cloche ne paraît jamais « vide » quand il reste du travail.
            items.length > 0 && (
              <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-n500" />
            )
          )}
        </Button>
      </PopoverTrigger>

      <PopoverContent
        align="end"
        sideOffset={8}
        className="notification-popover w-[min(26rem,calc(100vw-1.5rem))] overflow-hidden p-0"
      >
        {/* En-tête */}
        <div className="flex items-start justify-between gap-2 px-4 pb-2 pt-3">
          <div>
            <p className="h-data-1">Notifications</p>
            <p className="h-meta mt-0.5">
              {loading
                ? "Chargement…"
                : error
                  ? "Connexion interrompue"
                  : items.length === 0
                    ? "Aucun événement en cours"
                    : `${newItems.length} nouvelle${newItems.length > 1 ? "s" : ""} réservation${newItems.length > 1 ? "s" : ""} · ${alertItems.length} alerte${alertItems.length > 1 ? "s" : ""}`}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-muted-foreground"
              onClick={() => {
                setLoading(true);
                refresh();
              }}
              title="Actualiser"
            >
              {loading ? (
                <AppIcon name="loading" size="sm" className="animate-spin" />
              ) : (
                <AppIcon name="refresh" size="sm" />
              )}
            </Button>
            {unreadCount > 0 && (
              <Button
                variant="ghost"
                size="sm"
                className="h-7 gap-1 px-2 text-[11px] font-medium text-muted-foreground"
                onClick={markAllRead}
                title="Tout marquer comme lu"
              >
                <AppIcon name="check-all" size="sm" /> Tout lu
              </Button>
            )}
          </div>
        </div>

        <div className="flex gap-2 px-4 pb-3">
          {(
            [
              ["all", "Tout", items.length],
              ["alert", "Alertes", alertItems.length],
              ["new", "Réservations", newItems.length],
            ] as const
          ).map(([value, label, count]) => (
            <button
              key={value}
              type="button"
              onClick={() => setFilter(value)}
              className={cn(
                "rounded-full px-3 py-1 text-xs font-semibold",
                filter === value
                  ? "bg-[#2563EB] text-white"
                  : "bg-slate-100 text-[#475569]",
              )}
            >
              {label} <span className="tabular-nums">{count}</span>
            </button>
          ))}
        </div>

        {/* Corps */}
        <div
          data-notification-scroll
          className="max-h-[min(30rem,70vh)] overflow-y-auto scrollbar-thin"
        >
          {loading && items.length === 0 ? (
            <div className="space-y-2 p-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <div
                  key={i}
                  className="h-16 animate-pulse rounded-lg bg-surface-card-hover"
                />
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
              <AppIcon name="empty" tone="neutral" size="xl" className="mb-2" />
              <p className="h-data-2">Aucune notification</p>
              <p className="h-meta mt-1">
                {error
                  ? "Impossible de joindre le serveur — réessayez."
                  : "Nouvelles réservations et alertes apparaîtront ici."}
              </p>
            </div>
          ) : (
            <NotificationList
              items={filteredItems}
              lastReadAt={lastReadAt}
              readIds={readIds}
              onSelect={handleSelect}
            />
          )}
        </div>

        {/* Pied */}
        <div className="sticky bottom-0 flex items-center justify-between gap-2 border-t border-slate-100 bg-white px-4 py-2.5">
          <span className="text-xs text-[#94A3B8]">
            {generatedAt
              ? `Actualisé à ${new Date(generatedAt).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}`
              : "—"}
          </span>
          <button
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2563EB] transition-colors hover:text-info/80"
            onClick={() => {
              setOpen(false);
              onNavigate?.("reservations");
            }}
          >
            Voir les réservations <AppIcon name="chevron-right" size="sm" />
          </button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

function NotificationList({
  items,
  lastReadAt,
  readIds,
  onSelect,
}: {
  items: AppNotification[];
  lastReadAt: string | null;
  readIds: ReadonlySet<string>;
  onSelect: (n: AppNotification) => void;
}) {
  const now = new Date();
  const groups = [
    [
      "Aujourd'hui",
      items.filter(
        (n) => new Date(n.occurredAt).toDateString() === now.toDateString(),
      ),
    ],
    [
      "Hier",
      items.filter((n) => {
        const d = new Date(now);
        d.setDate(d.getDate() - 1);
        return new Date(n.occurredAt).toDateString() === d.toDateString();
      }),
    ],
    [
      "Plus ancien",
      items.filter((n) => {
        const d = new Date(n.occurredAt);
        return (
          d < new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)
        );
      }),
    ],
  ] as const;
  return (
    <div className="space-y-3 px-3 pb-3">
      {groups.map(
        ([label, group]) =>
          group.length > 0 && (
            <section key={label}>
              <h3 className="px-1 pb-2 text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                {label}
              </h3>
              <div className="grid gap-3">
                {group.map((n) => (
                  <NotificationRow
                    key={n.id}
                    n={n}
                    unread={isUnread(n, lastReadAt, readIds)}
                    onSelect={onSelect}
                  />
                ))}
              </div>
            </section>
          ),
      )}
    </div>
  );
}

function NotificationRow({
  n,
  unread,
  onSelect,
}: {
  n: AppNotification;
  unread: boolean;
  onSelect: (n: AppNotification) => void;
}) {
  const icon = KIND_ICON[n.kind] ?? "notification";
  const alert = n.group === "alert";
  const severity =
    n.tone === "danger"
      ? "border-l-[#DC2626] bg-[#FEF2F2] text-[#DC2626]"
      : n.tone === "warning"
        ? "border-l-[#F59E0B] bg-[#FFFBEB] text-[#B45309]"
        : "border-l-[#2563EB] bg-[#EFF6FF] text-[#2563EB]";
  return (
    <button
      onClick={() => onSelect(n)}
      title={n.dateLabel}
      className={cn(
        "flex w-full min-w-0 gap-3 rounded-2xl border-l-4 p-4 text-start transition-colors",
        unread
          ? "border border-[#DBE6F7] bg-white shadow-sm"
          : "border border-slate-200 bg-transparent text-[#64748B]",
        unread && !alert && "border-l-[#2563EB]",
        alert && severity.split(" ")[0],
      )}
    >
      <AppIconPill
        name={icon}
        tone={n.tone}
        pill="sm"
        size="sm"
        className="mt-0.5 shrink-0"
      />
      <span className="min-w-0 flex-1">
        <span className="flex min-w-0 items-start justify-between gap-2">
          <span
            className={cn(
              "min-w-0 truncate font-semibold",
              unread ? "text-[#0F172A]" : "text-[#64748B]",
            )}
          >
            {n.subject}
          </span>
          <span className="shrink-0 text-xs text-[#64748B]" title={n.dateLabel}>
            {timeAgoLabel(n.occurredAt)}{" "}
            {unread && (
              <i className="ml-1 inline-block h-1.5 w-1.5 rounded-full bg-[#2563EB]" />
            )}
          </span>
        </span>
        <span className="mt-1 block text-sm text-[#475569]">{n.detail}</span>
        <span className="mt-1 block text-sm text-[#475569]">
          {n.periodLabel || n.dateLabel}
        </span>
        <span className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <span
            className={cn(
              "rounded-full px-2.5 py-1 text-xs font-semibold",
              alert
                ? severity.split(" ").slice(1).join(" ")
                : "bg-[#EFF6FF] text-[#2563EB]",
            )}
          >
            {n.title}
          </span>
          {n.reference && (
            <span className="break-all text-xs text-[#94A3B8]">
              {n.reference}
            </span>
          )}
        </span>
      </span>
    </button>
  );
}
