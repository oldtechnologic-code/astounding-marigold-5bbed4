"use client";

import * as React from "react";
import { Plus, RefreshCw } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { civilHour } from "@/lib/cockpit/day-horizon";
import { formatCount, todayLabel } from "@/lib/cockpit/dashboard-cockpit";
import { mobileHorizonStops, mobileSunPosition } from "@/lib/cockpit/mobile-day-horizon";
import { cleJour, jourCivilMaroc } from "@/lib/date-maroc";
import type { DashboardSnapshot, Locale, MovementRow } from "@/lib/cockpit/dashboard-types";

import { upcomingHeroReturn } from "@/lib/cockpit/hero-return";
import { MobileHeroReturn } from "./mobile-hero-return";

type Movement = "departures" | "returns";
const arc = "M8 84 Q163 -50 318 84";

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

export function MobileDayHorizon({ snapshot, lang, onNew, onRefresh, pending, stale, showMovements, onMovement, onOpen }: {
  snapshot: DashboardSnapshot; lang: Locale; onNew?: () => void; onRefresh?: () => void;
  pending?: boolean; stale?: boolean; showMovements?: boolean; onMovement?: (movement: Movement) => void;
  onOpen?: (row: MovementRow) => void;
}) {
  const fr = lang === "fr";
  const clock = useSnapshotClock(snapshot.now);
  const hour = civilHour(clock) ?? 0;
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
  const { x, y } = mobileSunPosition(hour);
  const carX = Math.max(23, Math.min(303, x));
  const timeOnLeft = hour >= 14.5;
  const nextReturn = showMovements && !stale && onOpen ? upcomingHeroReturn({ ...snapshot, now: clock }) : undefined;

  return <section className="reference-day-detail mobile-day" aria-labelledby="mobile-day-heading">
    <div className="mobile-day-top">
      <div className="mobile-day-heading" id="mobile-day-heading">{fr ? "Horizon du jour" : "نظرة على اليوم"}</div>
      {onRefresh && <button type="button" className="mobile-day-refresh" disabled={pending} onClick={onRefresh}
        aria-label={pending ? (fr ? "Actualisation en cours" : "جارٍ التحديث") : (fr ? "Actualiser" : "تحديث")}><RefreshCw size={17} aria-hidden="true" /></button>}
    </div>
    <div className="mobile-day-intro">
      <h1><bdi>{fr ? `Bonjour${snapshot.user.firstName?.trim() ? `, ${snapshot.user.firstName.trim()}` : ""}` : `صباح الخير ${snapshot.user.firstName?.trim() || ""}`}</bdi></h1>
      <p>{description}</p>
    </div>
    <div className="mobile-day-scene" role="group" aria-label={summary}>
      <svg className="mobile-day-art" viewBox="0 0 326 109" aria-hidden="true">
        <defs><clipPath id={id}><rect x="0" y="0" width={x} height="109" /></clipPath></defs>
        <path d={arc} fill="none" stroke="#99A9C2" strokeWidth="1" strokeDasharray="2 4" />
        <path d={arc} fill="none" stroke="#6A4CE2" strokeWidth="1.5" clipPath={`url(#${id})`} />
        <path d={`M${x} ${y}V84`} stroke="#A896FF" opacity=".65" strokeDasharray="1 4" />
        <circle cx={x} cy={y} r="19" fill="#FFC94D" opacity=".18" />
        <circle cx={x} cy={y} r="12" fill="#FFC94D" opacity=".42" />
        <circle cx={x} cy={y} r="6.5" fill="#FFC94D" />
        <text className="mobile-day-clock" x={x + (timeOnLeft ? -24 : 24)} y={y - 2} textAnchor={timeOnLeft ? "end" : "start"}>{clockLabel}</text>
        <rect y="84" width="326" height="10" rx="5" fill="#110D30" />
        <path d="M10 89H316" stroke="#fff" opacity=".55" strokeDasharray="7 7" />
        <g transform={`translate(${carX} 80)`}>
          <path d="M-22 1Q-22 -2 -17 -2.5L-11 -3.5Q-5 -8 2 -8Q9 -8 14 -3.5L20 -2Q22 -1 22 1Z" fill="#6A4CE2" />
          <path d="M-8 -4L-3 -6.5H1V-4ZM3 -6.5H6Q9 -6.5 12 -4H3Z" fill="#EAF2FF" />
          <circle cx="-12" cy="1" r="3.3" fill="#110D30" stroke="#fff" strokeWidth="1.4" />
          <circle cx="12" cy="1" r="3.3" fill="#110D30" stroke="#fff" strokeWidth="1.4" />
        </g>
        {[0, 6, 12, 18, 24].map(h => <text key={h} x={mobileSunPosition(h).x} y="106" fill="#44506B"
          fontSize="10" fontWeight="600" textAnchor={h === 0 ? "start" : h === 24 ? "end" : "middle"}>{h} h</text>)}
        {stops.flatMap(stop => stop.rows.map(row => <circle key={`${row.kind}:${row.id}`}
          cx={mobileSunPosition(civilHour(row.at) ?? 0).x} cy="89" r="2.5" fill={row.kind === "departure" ? "#A7F3D0" : "#C4B5FD"} />))}
      </svg>
      {stops.map(stop => {
        const row = stop.rows[0], many = stop.rows.length > 1;
        const marker = many ? <span className="mobile-day-dot" aria-hidden="true">{formatCount(stop.rows.length)}</span> : null;
        return <span className="mobile-day-stop" key={`${row.kind}:${row.id}`} style={{ left: `${mobileSunPosition(stop.hour).x / 326 * 100}%` }}>
          {many ? <Popover><PopoverTrigger asChild><button type="button" data-compact="true" aria-label={`${formatCount(stop.rows.length)} ${fr ? "mouvements" : "حركات"} : ${stop.rows.map(label).join(" ; ")}`}>{marker}</button></PopoverTrigger>
            <PopoverContent className="mobile-day-stop-list" collisionPadding={12} dir={fr ? "ltr" : "rtl"}>
              {stop.rows.map(item => <button type="button" key={`${item.kind}:${item.id}`} onClick={() => onOpen?.(item)} disabled={!onOpen}>{label(item)}</button>)}
            </PopoverContent>
          </Popover> : <button type="button" data-compact="true" aria-label={label(row)} onClick={() => onOpen?.(row)} disabled={!onOpen}>{marker}</button>}
        </span>;
      })}
      {showMovements && <div className="mobile-day-movements" role="group" aria-label={fr ? "Mouvements du jour" : "حركات اليوم"}>
        {(["departures", "returns"] as const).map(movement => {
          const n = movement === "departures" ? departureCount : returnCount;
          const title = movement === "departures" ? (fr ? "Départs" : "المغادرات") : (fr ? "Retours" : "الإرجاعات");
          return <button key={movement} type="button" data-compact="true" onClick={() => onMovement?.(movement)} disabled={!onMovement}
            aria-label={`${title} · ${fr ? "aujourd’hui" : "اليوم"} : ${n == null ? (fr ? "indisponible" : "غير متاح") : formatCount(n)}`}>
            <strong>{n == null ? "—" : formatCount(n)}</strong><span>{title}</span>
          </button>;
        })}
      </div>}
    </div>
    <div className="mobile-day-content">
      {nextReturn && onOpen && <MobileHeroReturn row={nextReturn} now={clock} lang={lang} onOpen={onOpen} horizon />}
      {onNew && <button type="button" className="mobile-day-create" onClick={onNew}><Plus size={16} aria-hidden="true" />{fr ? "Nouvelle réservation" : "حجز جديد"}</button>}
      {stale && <small>{fr ? "Données à actualiser" : "يجب تحديث البيانات"}</small>}
      <span className="sr-only" role="status">{pending ? (fr ? "Actualisation en cours" : "جارٍ التحديث") : ""}</span>
    </div>
  </section>;
}
