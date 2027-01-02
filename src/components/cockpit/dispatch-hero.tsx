"use client";
import { useState, type ReactNode } from "react";
import { ArrowDownLeft, ArrowUpRight, Plus, RefreshCw } from "lucide-react";
import { formatCount, greetingFirst, todayLabel } from "@/lib/cockpit/dashboard-cockpit";
import { cleJour, jourCivilMaroc } from "@/lib/date-maroc";
import type { DashboardSnapshot, Locale, MovementRow } from "@/lib/cockpit/dashboard-types";
import { HERO_IMAGE, type HeroImage } from "@/lib/cockpit/hero-image";
import { IconTip } from "./icon-tip";
import { DayHorizon } from "./day-horizon";
import { MobileDayHorizon } from "./mobile-day-horizon";

type Movement = "departures" | "returns";

/** Photo décorative et remplaçable (voir hero-image.ts). Le CSS choisit la version
 * claire ou sombre ; une version nuit introuvable laisse la photo de jour, une photo
 * de jour introuvable ramène le bandeau sans photo. */
function HeroPhoto({ image, onMissing }: { image: HeroImage; onMissing: (version: keyof HeroImage) => void }) {
  // L'échec peut précéder l'hydratation : on le vérifie aussi au montage.
  const check = (version: keyof HeroImage) => (node: HTMLImageElement | null) => { if (node?.complete && node.naturalWidth === 0) onMissing(version); };
  return <div className="hero-photo" aria-hidden="true">
    <img ref={check("light")} src={image.light} alt="" data-theme-photo={image.dark ? "light" : undefined} onError={() => onMissing("light")} />
    {image.dark && <img ref={check("dark")} src={image.dark} alt="" data-theme-photo="dark" onError={() => onMissing("dark")} />}
  </div>;
}

export function DispatchHero({snapshot, lang, onNew, onRefresh, pending, stale, loading, error, showMovements, canViewFleet = true, onMovement, onOpenMovement, attention, mobileReturn, mobile = false, image = HERO_IMAGE}: {
  snapshot: DashboardSnapshot; lang: Locale; onNew?: () => void; onRefresh?: () => void; pending?: boolean; stale?: boolean;
  loading?: boolean; error?: boolean; showMovements?: boolean; canViewFleet?: boolean; onMovement?: (movement: Movement) => void; onOpenMovement?: (row: MovementRow) => void;
  attention?: ReactNode; mobileReturn?: ReactNode; mobile?: boolean; image?: HeroImage | null;
}) {
  const now = new Date(snapshot.now), fr = lang === "fr";
  const [missing, setMissing] = useState<{ light?: boolean; dark?: boolean }>({});
  if (mobile && !loading && !error) return <MobileDayHorizon snapshot={snapshot} lang={lang} onNew={onNew} onRefresh={onRefresh}
    pending={pending} stale={stale} showMovements={showMovements} onMovement={onMovement} onOpen={onOpenMovement}
    mobileReturn={mobileReturn} />;
  const photo = !image || missing.light ? null : missing.dark ? { light: image.light } : image;
  // Une photo remplace la course du jour.
  const showHorizon = !photo && !loading && !error;
  const refreshLabel = pending ? (fr ? "Actualisation en cours" : "جارٍ التحديث") : (fr ? "Actualiser" : "تحديث");
  const availability = canViewFleet && !loading && !error && !stale && !snapshot.warnings?.includes("fleet")
    ? snapshot.kpis.find(kpi => kpi.id === "available")
    : undefined;
  const summary = availability && availability.totalActive != null && availability.totalActive > 0
    ? fr
      ? `${formatCount(availability.value)} ${availability.value === 1 ? "véhicule disponible" : "véhicules disponibles"} sur ${formatCount(availability.totalActive)} aujourd’hui.`
      : `المركبات المتوفرة اليوم: ${formatCount(availability.value)} من أصل ${formatCount(availability.totalActive)}`
    : null;
  return <header className="command-hero" data-photo={photo ? "" : undefined}>
    <div className="shift-heading">
      <div className="shift-console">
        <div className="shift-intro">
          {!loading && !error && <p className="shift-context"><bdi>{snapshot.user.agency}</bdi><span aria-hidden="true">·</span><time dateTime={cleJour(jourCivilMaroc(now))}>{todayLabel(now, lang)}</time></p>}
          <h1><bdi>{loading || error ? (fr ? "Tableau de bord" : "لوحة التحكم") : greetingFirst(snapshot.user.firstName, now, lang)}</bdi></h1>
          {summary && <p className="shift-summary">{summary}</p>}
        </div>
        <div className="shift-controls">
          {(onNew || onRefresh) && <div className="shift-primary-actions">
            {onNew && <button type="button" className="shift-create" onClick={onNew}><Plus size={18} aria-hidden="true"/>{fr ? "Nouvelle réservation" : "حجز جديد"}</button>}
            {onRefresh && <IconTip label={refreshLabel}><button type="button" className="shift-refresh" disabled={pending} onClick={onRefresh} aria-label={refreshLabel}><RefreshCw size={16} className={pending ? "shift-refreshing" : undefined} aria-hidden="true" /></button></IconTip>}
          </div>}
          {showMovements && <div className="shift-movements" role="group" aria-label={fr ? "Mouvements du jour" : "حركات اليوم"}>
            {(["departures", "returns"] as const).map((movement) => {
              const count = loading || error ? null : snapshot.todayCounts?.[movement];
              const label = movement === "departures" ? (fr ? "Départs" : "المغادرات") : (fr ? "Retours" : "الإرجاعات");
              const Icon = movement === "departures" ? ArrowUpRight : ArrowDownLeft;
              return <button key={movement} type="button" className="shift-movement" data-has-movements={count != null && count > 0 || undefined} disabled={loading || error || !onMovement}
                aria-label={`${label} · ${fr ? "aujourd’hui" : "اليوم"} : ${count == null ? (fr ? "indisponible" : "غير متاح") : formatCount(count)}`}
                aria-controls={onMovement && !loading && !error ? "ck-activity" : undefined}
                onClick={() => onMovement?.(movement)}>
                <span className="shift-movement-icon" data-movement={movement}><Icon size={16} aria-hidden="true" /></span>
                {label}
                <strong dir="ltr">{count == null ? "—" : formatCount(count)}</strong>
              </button>;
            })}
          </div>}
          {stale && <small>{fr ? "Données à actualiser" : "يجب تحديث البيانات"}</small>}
          <span className="sr-only" role="status">{pending ? (fr ? "Actualisation en cours" : "جارٍ التحديث") : ""}</span>
        </div>
      </div>
      {photo && <HeroPhoto image={photo} onMissing={version => setMissing(current => current[version] ? current : { ...current, [version]: true })} />}
      {showHorizon && <DayHorizon snapshot={snapshot} lang={lang} showMovements={showMovements} onOpen={onOpenMovement} onAgenda={onMovement} />}
      {mobileReturn}
    </div>
    {attention}
  </header>;
}
