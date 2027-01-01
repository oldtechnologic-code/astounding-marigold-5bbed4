import type { CSSProperties } from "react";
import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { formatCount } from "@/lib/cockpit/dashboard-cockpit";
import type { DashboardSnapshot, Locale, MovementRow } from "@/lib/cockpit/dashboard-types";
import { civilHour, dayPhase, formatWait, horizonStops, sunHeight, type HorizonStop } from "@/lib/cockpit/day-horizon";
import { formatLateDuration } from "@/lib/cockpit/late-duration";
import { IconTip } from "./icon-tip";

const top = (hour: number) => 84 - sunHeight(hour) * 72;
const STEPS = Array.from({ length: 97 }, (_, i) => i / 4);
const arc = (from: number, to: number) => [from, ...STEPS.filter(h => h > from && h < to), to]
  .map((h, i) => `${i ? "L" : "M"}${(h / 24 * 1000).toFixed(1)},${top(h).toFixed(2)}`).join(" ");
const at = (hour: number): CSSProperties => ({ insetInlineStart: `${hour / 24 * 100}%`, top: `${top(hour)}%` });

/** Variables d'éclairage du bandeau : la lumière vient de la position du soleil. */
export function horizonLight(now: string, lang: Locale) {
  const hour = civilHour(now);
  return hour == null ? null : { phase: dayPhase(hour), style: { "--sun": `${(lang === "fr" ? hour : 24 - hour) / 24 * 100}%` } as CSSProperties };
}

/** La journée en une ligne : le soleil avance de 0 h à 24 h, chaque départ et retour est posé à son heure. */
export function DayHorizon({ snapshot, lang, showMovements, onOpen, onAgenda }: {
  snapshot: DashboardSnapshot; lang: Locale; showMovements?: boolean;
  onOpen?: (row: MovementRow) => void; onAgenda?: (kind: "departures" | "returns") => void;
}) {
  const fr = lang === "fr";
  const now = civilHour(snapshot.now);
  if (now == null) return null;
  const time = new Intl.DateTimeFormat(fr ? "fr-MA" : "ar-MA", {
    hour: "2-digit", minute: "2-digit", hourCycle: "h23", numberingSystem: "latn", timeZone: "Africa/Casablanca",
  });
  const partial = !!snapshot.warnings?.some(key => key.startsWith("movements."));
  const stops = showMovements ? horizonStops(snapshot) : [];
  const next = stops.find(stop => stop.state === "upcoming");
  const wait = next && formatWait(snapshot.now, next.rows[0].at, fr);
  // L'étiquette s'étend d'environ quatre heures vers l'extérieur : masquée si un autre repère s'y trouve.
  const roomy = next && stops.every(stop => stop === next || (next.hour < 13
    ? stop.hour > next.hour || next.hour - stop.hour > 4.5 : stop.hour < next.hour || stop.hour - next.hour > 4.5));
  const kind = (row: MovementRow) => row.kind === "departure" ? (fr ? "Départ" : "مغادرة") : (fr ? "Retour" : "إرجاع");
  const describe = (row: MovementRow) => {
    const late = formatLateDuration(Date.parse(row.at), Date.parse(snapshot.now), lang);
    return `${time.format(new Date(row.at))} · ${kind(row)} · ${row.vehicle} · ${row.client}${late ? (fr ? ` · en retard de ${late}` : ` · متأخر بمقدار ${late}`) : ""}`;
  };
  const caption = !showMovements ? null
    : next ? (fr ? `Prochain mouvement dans ${wait}` : `الحركة التالية خلال ${wait}`)
      : partial ? (fr ? "Mouvements du jour incomplets" : "حركات اليوم غير مكتملة")
        : stops.length ? (fr ? "Aucun autre mouvement d’ici minuit" : "لا حركات أخرى حتى منتصف الليل")
          : (fr ? "Journée libre, aucun mouvement prévu" : "يوم حر، لا توجد حركات مبرمجة");
  const open = (stop: HorizonStop) => stop.rows.length === 1 ? onOpen?.(stop.rows[0])
    : onAgenda?.(stop.rows[0].kind === "departure" ? "departures" : "returns");

  return <div className="day-horizon" role="group" aria-label={fr ? "La journée, de 0 h à 24 h" : "اليوم من 0 إلى 24"}>
    {caption && <p className="horizon-caption">{caption}</p>}
    <div className="horizon-sky">
      <svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">
        <path className="horizon-ground" d="M0,48 H1000" />
        <path className="horizon-path" d={arc(0, 24)} />
      </svg>
      {now > 0 && <svg className="horizon-trail" viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">
        <path className="horizon-done" d={arc(0, now)} />
      </svg>}
      <span className="horizon-sun" style={at(now)} aria-hidden="true" />
      {stops.map(stop => {
        const [row] = stop.rows;
        const many = stop.rows.length > 1;
        const Icon = row.kind === "departure" ? ArrowUpRight : ArrowDownLeft;
        const label = many
          ? `${formatCount(stop.rows.length)} ${fr ? "mouvements" : "حركات"} : ${stop.rows.map(describe).join(" ; ")}` : describe(row);
        return <span key={`${row.kind}:${row.id}`} className="horizon-stop" style={at(stop.hour)}
          data-state={stop.state} data-side={stop.hour < 13 ? "before" : stop.hour < 20 ? "after" : "above"}>
          <IconTip label={many ? stop.rows.map(describe).join(" — ") : label}>
            <button type="button" onClick={() => open(stop)} aria-label={label} data-kind={row.kind}>
              <span className="horizon-dot">{many ? <b dir="ltr">{formatCount(stop.rows.length)}</b> : <Icon size={15} aria-hidden="true" />}</span>
            </button>
          </IconTip>
          {stop === next && roomy && <span className="horizon-label" aria-hidden="true">
            <b dir="ltr">{time.format(new Date(row.at))}</b> {many ? (fr ? `${stop.rows.length} mouvements` : `${stop.rows.length} حركات`) : <bdi>{row.vehicle}</bdi>}
          </span>}
        </span>;
      })}
    </div>
    <div className="horizon-hours" aria-hidden="true" dir={fr ? "ltr" : "rtl"}>
      {[0, 6, 12, 18, 24].filter(h => Math.abs(h - now) > 2.6).map(h =>
        <span key={h} style={{ insetInlineStart: `${h / 24 * 100}%` }} data-edge={h === 0 ? "start" : h === 24 ? "end" : undefined}>{fr ? `${h} h` : h}</span>)}
      <span className="horizon-now" style={{ insetInlineStart: `${now / 24 * 100}%` }} data-edge={now < 1.5 ? "start" : now > 22.5 ? "end" : undefined}><bdi dir="ltr">{time.format(new Date(snapshot.now))}</bdi></span>
    </div>
  </div>;
}
