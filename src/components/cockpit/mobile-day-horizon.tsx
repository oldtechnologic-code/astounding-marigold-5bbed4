"use client";

import * as React from "react";
import { ArrowDownLeft, ArrowUpRight, Plus, RefreshCw } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { civilHour } from "@/lib/cockpit/day-horizon";
import { formatCount, todayLabel } from "@/lib/cockpit/dashboard-cockpit";
import { mobileHorizonStops, mobileSkyPhase } from "@/lib/cockpit/mobile-day-horizon";
import { cleJour, jourCivilMaroc } from "@/lib/date-maroc";
import type { DashboardSnapshot, Locale, MovementRow } from "@/lib/cockpit/dashboard-types";

type Movement = "departures" | "returns";
const xy = (hour: number) => 20 + Math.max(0, Math.min(24, hour)) / 24 * 316;

/** Animate from the snapshot clock without changing its data or reading the clock during render. */
function useSnapshotClock(value: string) {
  const [clock, setClock] = React.useState(value);
  React.useEffect(() => {
    const update = () => setClock(new Date().toISOString());
    const first = window.setTimeout(update, 0);
    let timer: number | undefined;
    const nextMinute = window.setTimeout(() => {
      update();
      timer = window.setInterval(update, 60_000);
    }, 60_000 - Date.now() % 60_000);
    return () => { window.clearTimeout(first); window.clearTimeout(nextMinute); window.clearInterval(timer); };
  }, [value]);
  return clock;
}

export function MobileDayHorizon({ snapshot, lang, onNew, onRefresh, pending, stale, showMovements, onMovement, onOpen, mobileReturn }: {
  snapshot: DashboardSnapshot; lang: Locale; onNew?: () => void; onRefresh?: () => void;
  pending?: boolean; stale?: boolean; showMovements?: boolean; onMovement?: (movement: Movement) => void;
  onOpen?: (row: MovementRow) => void; mobileReturn?: React.ReactNode;
}) {
  const fr = lang === "fr";
  const clock = useSnapshotClock(snapshot.now);
  const hour = civilHour(clock) ?? 0;
  const phase = mobileSkyPhase(hour);
  const id = React.useId();
  const time = new Intl.DateTimeFormat(fr ? "fr-MA" : "ar-MA", {
    hour: "2-digit", minute: "2-digit", hourCycle: "h23", numberingSystem: "latn", timeZone: "Africa/Casablanca",
  });
  const clockLabel = time.format(new Date(clock));
  const sameDay = cleJour(jourCivilMaroc(new Date(snapshot.now))) === cleJour(jourCivilMaroc(new Date(clock)));
  const departureCount = sameDay && showMovements ? snapshot.todayCounts?.departures : null;
  const returnCount = sameDay && showMovements ? snapshot.todayCounts?.returns : null;
  const complete = departureCount != null && returnCount != null;
  const date = todayLabel(new Date(clock), lang);
  const description = !showMovements || !complete
    ? (fr ? `${date}, mouvements indisponibles.` : `${date}، الحركات غير متاحة.`)
    : departureCount === 0 && returnCount === 0
      ? (fr ? `${date}, la route est libre.` : `${date}، الطريق خالٍ.`)
      : (fr ? `${date}, ${formatCount(departureCount)} ${departureCount === 1 ? "départ" : "départs"} et ${formatCount(returnCount)} ${returnCount === 1 ? "retour" : "retours"}.`
        : `${date}، ${formatCount(departureCount)} مغادرات و${formatCount(returnCount)} إرجاعات.`);
  const stops = showMovements && sameDay ? mobileHorizonStops({ ...snapshot, now: clock }) : [];
  const kind = (row: MovementRow) => row.kind === "departure" ? (fr ? "Départ" : "مغادرة") : (fr ? "Retour" : "إرجاع");
  const label = (row: MovementRow) => `${time.format(new Date(row.at))} · ${kind(row)} · ${row.vehicle} · ${row.plate}`;
  const summary = `${clockLabel} · ${description}`;
  const glow = phase === "night" || phase === "evening";
  const position = xy(hour);

  return <section className="reference-day-detail mobile-day" data-phase={phase} aria-labelledby="mobile-day-heading">
    <div className="mobile-day-heading" id="mobile-day-heading">{fr ? "Horizon du jour" : "نظرة على اليوم"}</div>
    <div className="mobile-day-scene" role="group" aria-label={summary}>
      <svg className="mobile-day-art" viewBox="0 0 356 200" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            {phase === "night" ? <><stop stopColor="#14103F" /><stop offset=".55" stopColor="#2B2375" /><stop offset="1" stopColor="#5844C0" /></>
              : phase === "morning" ? <><stop stopColor="#BDB4FF" /><stop offset="1" stopColor="#FFD8C2" /></>
                : phase === "day" ? <><stop stopColor="#BFD6FF" /><stop offset="1" stopColor="#EEF4FF" /></>
                  : <><stop stopColor="#32277F" /><stop offset=".45" stopColor="#32277F" /><stop offset="1" stopColor="#D9743F" /></>}
          </linearGradient>
        </defs>
        <path d="M0 0H356V142H0Z" style={{ fill: `url(#${id})` }} />
        {glow ? <path d="M304 55a18 18 0 1 0 14 29 18 18 0 0 1-14-29Z" fill="#FFF1C9" />
          : <circle cx="302" cy="74" r="17" fill="#FFC94D" />}
        <path d="M0 142H356V200H0Z" fill="#100D30" />
        <path d="M0 142H356" fill="none" stroke="#A896FF" strokeWidth="2" />
        <path d="M20 165H336" fill="none" stroke="rgba(255,255,255,.4)" strokeWidth="2" strokeDasharray="8 7" />
        {[0, 6, 12, 18, 24].map(h => <text key={h} x={xy(h)} y="190" fill="#C9C5FF"
          fontSize="11" textAnchor={h === 0 ? "start" : h === 24 ? "end" : "middle"}>{h} h</text>)}
        <g transform={`translate(${Math.max(20, Math.min(336, position))}, 160)`}>
          {glow && <path d="M16 -4L80 -12V5L16 2Z" fill="#FFF1A6" opacity=".26" />}
          <path d="M-17 -2H-12L-7 -9H5L11 -4L16 -2V3H-17Z" fill="#fff" />
          <path d="M-6 -8H0V-4H-10ZM2 -8H5L9 -4H2Z" fill="#6A4CE2" />
          <circle cx="-9" cy="3" r="3" fill="#100D30" stroke="#fff" strokeWidth="1.5" />
          <circle cx="9" cy="3" r="3" fill="#100D30" stroke="#fff" strokeWidth="1.5" />
        </g>
        <g transform={`translate(${Math.max(27, Math.min(329, position))}, 120)`}>
          <rect x="-24" y="-11" width="48" height="20" rx="10" fill="#fff" />
          <text x="0" y="4" textAnchor="middle" fill="#0A2540" fontSize="11" fontWeight="800">{clockLabel}</text>
        </g>
      </svg>
      <div className="mobile-day-intro">
        <h1><bdi>{fr ? `Bonjour${snapshot.user.firstName?.trim() ? `, ${snapshot.user.firstName.trim()}` : ""}` : `صباح الخير ${snapshot.user.firstName?.trim() || ""}`}</bdi></h1>
        <p>{description}</p>
      </div>
      {stops.map(stop => {
        const row = stop.rows[0], many = stop.rows.length > 1;
        const Icon = row.kind === "departure" ? ArrowUpRight : ArrowDownLeft;
        const marker = <span className="mobile-day-dot">{many ? formatCount(stop.rows.length) : <Icon size={14} aria-hidden="true" />}</span>;
        return <span className="mobile-day-stop" key={`${row.kind}:${row.id}`} style={{ left: `${xy(stop.hour) / 356 * 100}%` }}>
          {many ? <Popover><PopoverTrigger asChild><button type="button" aria-label={`${formatCount(stop.rows.length)} ${fr ? "mouvements" : "حركات"} : ${stop.rows.map(label).join(" ; ")}`}>{marker}</button></PopoverTrigger>
            <PopoverContent className="mobile-day-stop-list" collisionPadding={12} dir={fr ? "ltr" : "rtl"}>
              {stop.rows.map(item => <button type="button" key={`${item.kind}:${item.id}`} onClick={() => onOpen?.(item)} disabled={!onOpen}>{label(item)}</button>)}
            </PopoverContent>
          </Popover> : <button type="button" aria-label={label(row)} onClick={() => onOpen?.(row)} disabled={!onOpen}>{marker}</button>}
        </span>;
      })}
    </div>
    <div className="mobile-day-content">
      {showMovements && <div className="mobile-day-movements" role="group" aria-label={fr ? "Mouvements du jour" : "حركات اليوم"}>
        {(["departures", "returns"] as const).map(movement => {
          const n = movement === "departures" ? departureCount : returnCount;
          const title = movement === "departures" ? (fr ? "Départs" : "المغادرات") : (fr ? "Retours" : "الإرجاعات");
          const Icon = movement === "departures" ? ArrowUpRight : ArrowDownLeft;
          return <button key={movement} type="button" data-compact="true" onClick={() => onMovement?.(movement)} disabled={!onMovement}
            aria-label={`${title} · ${fr ? "aujourd’hui" : "اليوم"} : ${n == null ? (fr ? "indisponible" : "غير متاح") : formatCount(n)}`}>
            <Icon size={16} aria-hidden="true" />{title}<strong>{n == null ? "—" : formatCount(n)}</strong>
          </button>;
        })}
      </div>}
      {React.isValidElement<{ now: string }>(mobileReturn) ? React.cloneElement(mobileReturn, { now: clock }) : mobileReturn}
      {(onNew || onRefresh) && <div className="mobile-day-actions">
        {onNew && <button type="button" className="mobile-day-create" onClick={onNew}><Plus size={18} aria-hidden="true" />{fr ? "Nouvelle réservation" : "حجز جديد"}</button>}
        {onRefresh && <button type="button" className="mobile-day-refresh" disabled={pending} onClick={onRefresh}
          aria-label={pending ? (fr ? "Actualisation en cours" : "جارٍ التحديث") : (fr ? "Actualiser" : "تحديث")}><RefreshCw size={19} aria-hidden="true" /></button>}
      </div>}
      {stale && <small>{fr ? "Données à actualiser" : "يجب تحديث البيانات"}</small>}
      <span className="sr-only" role="status">{pending ? (fr ? "Actualisation en cours" : "جارٍ التحديث") : ""}</span>
    </div>
  </section>;
}
