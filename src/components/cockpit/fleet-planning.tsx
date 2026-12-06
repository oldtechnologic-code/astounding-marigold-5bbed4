"use client";

import * as React from "react";
import { ArrowDownToLine, ArrowUpFromLine, ChevronLeft, ChevronRight } from "lucide-react";
import { PlateBadge } from "./ck-primitives";
import { Button } from "@/components/ui/button";
import { LinkAction } from "@/components/shared/semantic-colors";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Skeleton } from "@/components/ui/skeleton";
import type { Locale, PlanningRow } from "@/lib/cockpit/dashboard-types";
import { layoutFleetPlanning, planningWindow, type PlanningCalendar, type PlanningSegment, type PlanningTone, type PlanningVehicle } from "@/lib/cockpit/fleet-planning";

const labels: Record<PlanningTone, Record<Locale, string>> = {
  free: { fr: "Disponible", ar: "متاحة" },
  rented: { fr: "En location", ar: "مكتراة" },
  reserved: { fr: "Départ prévu", ar: "انطلاق مجدول" },
  pending: { fr: "En attente", ar: "قيد الانتظار" },
  overdue: { fr: "Retour en retard", ar: "إرجاع متأخر" },
  unavailable: { fr: "Indisponible", ar: "غير متاحة" },
  completed: { fr: "Terminée", ar: "مكتملة" },
};

const date = (key: string) => new Date(`${key}T12:00:00Z`);

export function FleetPlanning({ now, lang, live, allowed, preview, onOpen }: {
  now: string; lang: Locale; live: boolean; allowed: boolean; preview: PlanningRow[]; onOpen: () => void;
}) {
  const [week, setWeek] = React.useState(0);
  const [expanded, setExpanded] = React.useState(false);
  const [retry, setRetry] = React.useState(0);
  const viewport = React.useRef<HTMLDivElement>(null);
  const today = planningWindow(new Date(now), 0).keys[0];
  const { keys, months } = planningWindow(new Date(now), week);
  const monthKey = months.join(",");
  const query = `${monthKey}:${retry}`;
  const [response, setResponse] = React.useState<{
    query: string;
    payload: { vehicles: PlanningVehicle[]; calendar: PlanningCalendar } | null;
  }>();

  React.useEffect(() => {
    if (!live || !allowed) return;
    const controller = new AbortController();
    const options = { signal: controller.signal, cache: "no-store" } as const;
    const read = async <T,>(url: string): Promise<T> => {
      const res = await fetch(url, options);
      if (!res.ok) throw new Error("Planning unavailable");
      return res.json() as Promise<T>;
    };
    Promise.all([read<PlanningVehicle[]>("/api/vehicles"), ...monthKey.split(",").map(month =>
      read<PlanningCalendar>(`/api/calendar?month=${month}`))])
      .then(([vehicles, ...calendar]) => {
        if (!controller.signal.aborted) setResponse({ query, payload: { vehicles, calendar: {
          events: calendar.flatMap(month => month.events), blocks: calendar.flatMap(month => month.blocks),
        } } });
      })
      .catch(() => { if (!controller.signal.aborted) setResponse({ query, payload: null }); });
    return () => controller.abort();
  }, [live, allowed, monthKey, query, now]);

  const tx = (fr: string, ar: string) => lang === "fr" ? fr : ar;
  const direction = lang === "ar" ? "rtl" : "ltr";
  const locale = lang === "ar" ? "ar-MA" : "fr-MA";
  const summary = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  const weekday = new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" });
  const dayNumber = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", timeZone: "UTC" });
  const payload = response?.query === query ? response.payload : undefined;
  const rows = payload ? layoutFleetPlanning(payload.vehicles, payload.calendar, keys, today) : !live
    ? preview.map(row => ({ ...row, lanes: 1, overlap: false, segments: [{ id: row.id, start: row.start, end: row.end,
      tone: (row.late ? "overdue" : row.state === "maintenance" ? "unavailable" : row.state) as PlanningTone,
      lane: 0, client: row.client }] }))
    : [];
  const visible = expanded ? rows : rows.slice(0, 8);
  /* « 8 véhicules sur 8 » ne veut rien dire : on distingue « tout est
     affiché » de « tronqué à 8 lignes sur 14 ». */
  const allVisible = visible.length >= rows.length;
  const rowCount = lang === "fr"
    ? allVisible
      ? `${rows.length} véhicule${rows.length === 1 ? "" : "s"}`
      : `${visible.length} véhicules affichés sur ${rows.length}`
    : allVisible
      ? `${rows.length} مركبة`
      : `${visible.length} من ${rows.length} مركبة`;
  const changeWeek = (offset: number) => { setWeek(offset); viewport.current?.scrollTo({ left: 0 }); };
  const loading = live && allowed && payload === undefined;
  const activeLegends: PlanningTone[] = ["free", "rented", "reserved", "pending", "overdue", "unavailable"];
  if (rows.some(row => row.segments.some(s => s.tone === "completed"))) activeLegends.push("completed");

  const segmentSummary = (s: PlanningSegment) => {
    if (s.tone === "overdue" && !s.from && s.to) return `${tx("Retour prévu", "موعد الإرجاع")}: ${summary.format(date(s.to))}`;
    const start = s.from ?? keys[s.start];
    const end = s.to ?? keys[s.end];
    if (s.from && !s.to && s.tone === "unavailable") return `${summary.format(date(start))} · ${tx("Fin non renseignée", "النهاية غير محددة")}`;
    return start === end ? summary.format(date(start)) : summary.formatRange(date(start), date(end));
  };

  return (
    <section className="fleet-planning" aria-labelledby="fleet-planning-title" aria-busy={loading || undefined}>
      <header className="dispatch-ops-header">
        <div>
          <h2 id="fleet-planning-title">{tx("Planning de la flotte · 7 jours", "تخطيط الأسطول · 7 أيام")}</h2>
          <p>{tx("Disponibilités et mouvements par véhicule", "التوافر والحركات حسب المركبة")}</p>
        </div>
        <LinkAction onClick={onOpen}>{tx("Ouvrir le calendrier", "فتح التقويم")}</LinkAction>
      </header>

      {(!live || allowed) && <>
        <div className="fleet-planning-toolbar">
          <div className="fleet-planning-range">
            {live && <Button variant="ghost" size="icon" onClick={() => changeWeek(week - 1)}
              aria-label={tx("7 jours précédents", "الأيام السبعة السابقة")}><ChevronLeft className="rtl:rotate-180" /></Button>}
            <strong aria-live="polite">{summary.formatRange(date(keys[0]), date(keys[6]))}</strong>
            {live && <Button variant="ghost" size="icon" onClick={() => changeWeek(week + 1)}
              aria-label={tx("7 jours suivants", "الأيام السبعة التالية")}><ChevronRight className="rtl:rotate-180" /></Button>}
          </div>
          {live && <Button variant="outline" size="sm" disabled={week === 0} onClick={() => changeWeek(0)}>
            {tx("Aujourd’hui", "اليوم")}
          </Button>}
        </div>
        <div className="fleet-planning-legend">
          {activeLegends.map(tone => <span key={tone}><i data-planning-tone={tone} aria-hidden="true" />{labels[tone][lang]}</span>)}
          <span><ArrowUpFromLine aria-hidden="true" />{tx("Départ", "انطلاق")}</span>
          <span><ArrowDownToLine aria-hidden="true" />{tx("Retour", "إرجاع")}</span>
        </div>
      </>}

      {loading ? <div className="fleet-planning-message" role="status">
        <p>{tx("Chargement du planning…", "جارٍ تحميل التخطيط…")}</p><Skeleton className="h-24" />
      </div> : live && !allowed ? <p className="fleet-planning-message">{tx("Le détail du planning est réservé aux personnes autorisées.", "تفاصيل التخطيط متاحة للمستخدمين المصرح لهم.")}</p>
      : payload === null ? <div className="fleet-planning-message" role="status">
        <p>{tx("Le planning est indisponible.", "التخطيط غير متاح.")}</p>
        <Button variant="outline" size="sm" onClick={() => setRetry(value => value + 1)}>{tx("Réessayer", "إعادة المحاولة")}</Button>
      </div> : rows.length === 0 ? <p className="fleet-planning-message">{tx("Aucun véhicule à afficher.", "لا توجد مركبات لعرضها.")}</p> :
        <>
          <p className="fleet-planning-scroll-hint">{tx("Faites défiler pour voir les 7 jours.", "مرّر لعرض الأيام السبعة.")}</p>
          <div className="fleet-planning-scroll ck-scroll" dir="ltr" ref={viewport} tabIndex={0} role="region"
            aria-label={tx("Planning détaillé, défilement horizontal", "التخطيط المفصل، تمرير أفقي")}>
            <table className="fleet-planning-table">
              <colgroup><col className="fleet-planning-identity-col" />{keys.map(key => <col key={key} />)}</colgroup>
              <thead><tr>
                <th scope="col" dir={direction}>{tx("Véhicule", "المركبة")}</th>
                {keys.map(key => <th scope="col" key={key} dir={direction} data-today={key === today}>
                  <small>{weekday.format(date(key))}</small>
                  <time dateTime={key} aria-current={key === today ? "date" : undefined}>{dayNumber.format(date(key))}</time>
                  {key === today && <small>{tx("Aujourd’hui", "اليوم")}</small>}
                </th>)}
              </tr></thead>
              <tbody>{visible.map(row => <tr key={row.id}>
                <th scope="row" dir={direction}>
                  <strong>{row.vehicle}</strong><PlateBadge plate={row.plate} compact />
                  {row.overlap && <small className="fleet-planning-overlap">{tx("Chevauchement", "تداخل")}</small>}
                </th>
                <td colSpan={7}>
                  <div className="fleet-planning-track" style={{ gridTemplateRows: `repeat(${row.lanes}, auto)` }}>
                    {keys.map((key, index) => <i key={key} aria-hidden="true" data-today={key === today}
                      style={{ gridColumn: index + 1, gridRow: "1 / -1" }} />)}
                    {row.segments.length === 0 && <span className="fleet-planning-no-event" dir={direction}>
                      {tx("Aucune période enregistrée", "لا توجد فترة مسجلة")}
                    </span>}
                    {row.segments.map(s => {
                      const style = { gridColumn: `${s.start + 1} / ${s.end + 2}`, gridRow: s.lane + 1 };
                      const label = labels[s.tone][lang];
                      if (s.tone === "free" || s.id.startsWith("gap-")) return (
                        <span className="fleet-planning-segment" data-planning-tone={s.tone} style={style} key={s.id}><span className="fleet-planning-segment-label" dir={direction}>{label}</span></span>
                      );
                      return <Popover key={s.id}>
                        <PopoverTrigger asChild>
                          <button type="button" className="fleet-planning-segment" data-planning-tone={s.tone}
                            style={style}
                            aria-label={`${row.vehicle} · ${label} · ${segmentSummary(s)}`} title={`${label} · ${segmentSummary(s)}`}>
                            {s.departure && <ArrowUpFromLine className="fleet-planning-departure" aria-hidden="true" />}
                            <span className="fleet-planning-segment-label" dir={direction}>
                              {label}
                              {s.from && s.to && s.end > s.start && <small>{dayNumber.formatRange(date(s.from), date(s.to))}</small>}
                            </span>
                            {s.returnDue && <ArrowDownToLine className="fleet-planning-return" aria-hidden="true" />}
                          </button>
                        </PopoverTrigger>
                        <PopoverContent className="w-64 space-y-2" dir={direction} aria-label={`${row.vehicle} · ${label}`}>
                          <p className="font-semibold">{row.vehicle} · {label}</p>
                          {s.from && s.to && s.tone !== "unavailable" ? (
                            <dl className="text-sm text-ck-muted">
                              <div><dt className="inline font-medium">{tx("Départ", "انطلاق")} : </dt><dd className="inline">{summary.format(date(s.from))}</dd></div>
                              <div><dt className="inline font-medium">{tx("Retour prévu", "موعد الإرجاع")} : </dt><dd className="inline">{summary.format(date(s.to))}</dd></div>
                            </dl>
                          ) : <p className="text-sm text-ck-muted">{segmentSummary(s)}</p>}
                          {(s.reference || s.client) && <p className="text-sm">{[s.reference, s.client].filter(Boolean).join(" · ")}</p>}
                        </PopoverContent>
                      </Popover>;
                    })}
                  </div>
                </td>
              </tr>)}</tbody>
            </table>
          </div>
          <footer className="fleet-planning-footer">
            <span>{rowCount}</span>
            {rows.length > 8 && <Button size="sm" variant="ghost" aria-expanded={expanded} onClick={() => setExpanded(value => !value)}>
              {expanded ? tx("Réduire", "عرض أقل") : tx("Afficher toute la flotte", "عرض الأسطول كاملاً")}
            </Button>}
          </footer>
        </>}
    </section>
  );
}
