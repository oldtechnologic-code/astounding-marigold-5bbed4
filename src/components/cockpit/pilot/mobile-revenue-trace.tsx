"use client";

import { useId, useState } from "react";
import { ajouterJours, jourCivilMaroc, cleJour } from "@/lib/date-maroc";
import { formatMAD } from "@/lib/cockpit/dashboard-cockpit";
import type { Locale } from "@/lib/cockpit/dashboard-types";

export function revenueRoadGeometry(values: readonly number[]) {
  let sum = 0;
  const totals = values.map(value => sum += value);
  const high = Math.max(0, ...totals), low = Math.min(0, ...totals);
  const x = (i: number) => totals.length < 2 ? 4 : 4 + 144 * i / (totals.length - 1);
  const y = (v: number) => high === low ? 62 : 62 - 34 * (v - low) / (high - low);
  const points = totals.map((v, i) => ({ x: x(i), y: y(v) }));
  let path = points.length ? `M${points[0].x} ${points[0].y}` : "M4 62";
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i], mx = (a.x + b.x) / 2;
    path += ` C${mx} ${a.y} ${mx} ${b.y} ${b.x} ${b.y}`;
  }
  if (points.length < 2) path += ` H148`;
  const largest = Math.max(0, ...values);
  const peak = largest > 0 ? values.indexOf(largest) : -1;
  let carY = points.at(-1)?.y ?? 62, angle = 0;
  const segment = points.findIndex((p, i) => i > 0 && p.x >= 130);
  if (segment > 0) {
    const a = points[segment - 1], b = points[segment];
    let lo = 0, hi = 1;
    const mx = (a.x + b.x) / 2;
    for (let n = 0; n < 16; n++) {
      const t = (lo + hi) / 2, u = 1 - t;
      const at = u ** 3 * a.x + 3 * u * u * t * mx + 3 * u * t * t * mx + t ** 3 * b.x;
      if (at < 130) lo = t; else hi = t;
    }
    const t = (lo + hi) / 2;
    carY = a.y + (b.y - a.y) * (3 * t * t - 2 * t * t * t);
    const dx = 3 * ((1 - t) ** 2 * (mx - a.x) + t * t * (b.x - mx));
    const dy = 6 * (1 - t) * t * (b.y - a.y);
    angle = Math.atan2(dy, dx) * 180 / Math.PI;
  }
  return { points, totals, path, peak, carY, angle };
}

export function MobileRevenueTrace({ values, from, lang }: { values: readonly number[]; from: string; lang: Locale }) {
  const id = useId().replace(/:/g, "");
  const [cursor, setCursor] = useState<number | null>(null);
  const { points, totals, path, peak, carY, angle } = revenueRoadGeometry(values);
  const index = cursor == null ? peak : Math.min(cursor, points.length - 1);
  const selected = index >= 0 && index < points.length ? points[index] : null;
  const start = jourCivilMaroc(new Date(from));
  const day = index >= 0 ? cleJour(ajouterJours(start, index)) : null;
  const date = day ? new Intl.DateTimeFormat(lang === "fr" ? "fr-FR" : "ar-MA", { day: "numeric", month: "short", timeZone: "UTC", numberingSystem: "latn" }).format(new Date(`${day}T12:00:00Z`)) : "";
  const aria = selected ? `${date} · ${formatMAD(totals[index])}` : lang === "fr" ? "Aucun encaissement" : "لا توجد مبالغ محصلة";
  const mirror = lang === "ar";
  return <div className="mobile-revenue-trace" dir="ltr">
    <svg viewBox="0 0 156 72" role="img" aria-label={aria}>
      <defs>
        <linearGradient id={`${id}-line`}><stop stopColor="#9C86FF" stopOpacity="0"/><stop offset=".5" stopColor="#9C86FF"/><stop offset="1" stopColor="#7FE9FF"/></linearGradient>
        <linearGradient id={`${id}-area`} x2="0" y2="1"><stop stopColor="#7FE9FF" stopOpacity=".3"/><stop offset="1" stopColor="#7FE9FF" stopOpacity="0"/></linearGradient>
        <linearGradient id={`${id}-beam`}><stop stopColor="#7FE9FF" stopOpacity=".9"/><stop offset="1" stopColor="#7FE9FF" stopOpacity="0"/></linearGradient>
      </defs>
      <g transform={mirror ? "translate(156 0) scale(-1 1)" : undefined}>
        <path d={`${path} L148 72 H4 Z`} style={{ fill: `url(#${id}-area)` }}/><path d={path} fill="none" stroke={`url(#${id}-line)`} strokeWidth="2.5"/>
        {selected && selected.x <= 112 && <><circle cx={selected.x} cy={selected.y} r="8" fill="#7FE9FF" opacity=".25"/><circle cx={selected.x} cy={selected.y} r="3.5" fill="#fff"/></>}
        <g transform={`translate(130 ${carY - 2}) rotate(${angle})`}><path d="M16-7L30-11V0Z" style={{ fill: `url(#${id}-beam)` }}/><path d="M-15-3V-8L-8-9L-3-14H6L11-9L16-8V-3Z" fill="#fff"/><path d="M-5-9L-2-12H1V-9ZM3-12H5L8-9H3Z" fill="#0A2540"/><g fill="#0A2540" stroke="#fff" strokeWidth="1.5"><circle cx="-8" cy="-3" r="3.2"/><circle cx="9" cy="-3" r="3.2"/></g></g>
      </g>
      {selected && <text x={mirror ? 156 - Math.min(136, selected.x) : Math.min(136, selected.x)} y={Math.max(11, selected.y - 14)} textAnchor="middle" fontSize="10" fontWeight="700" fill="#B8C6DA">{date}</text>}
    </svg>
    {values.length > 1 && <input dir={mirror ? "rtl" : "ltr"} type="range" min={0} max={values.length - 1} value={Math.max(0, index)} aria-label={lang === "fr" ? "Encaissements cumulés" : "المبالغ المحصلة التراكمية"} aria-valuetext={aria} onChange={e => setCursor(e.currentTarget.valueAsNumber)} onBlur={() => setCursor(null)} onKeyDown={e => { if (e.key === "Escape") setCursor(null); }} />}
  </div>;
}
