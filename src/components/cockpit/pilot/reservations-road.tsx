"use client";

import { useId, useState } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { formatCount, formatMAD } from "@/lib/cockpit/dashboard-cockpit";
import type { DashboardSnapshot, Locale, RevenueReservation } from "@/lib/cockpit/dashboard-types";
import { reservationRoadSegments } from "@/lib/cockpit/reservation-road";

export function ReservationOdometer({ value, lang }: { value?: number; lang: Locale }) {
  const digits = value == null ? "—" : new Intl.NumberFormat("en", { useGrouping: false, maximumFractionDigits: 0 }).format(value);
  const digitCount = [...digits].filter(c => /\d/.test(c)).length;
  return <div className="road-odometer">
    <span>{lang === "fr" ? "Cumul en MAD" : "المجموع بالدرهم"}</span>
    <span className="sr-only">{formatMAD(value)}</span>
    <bdi className="road-digits" data-compact={digitCount >= 6 || undefined} dir="ltr" aria-hidden="true">
      {Array.from(digits, (digit, i) => <span key={i} data-group={/\d/.test(digit) && (digits.length - i) % 3 === 0 && i > 0 && /\d/.test(digits[i - 1]) || undefined}>{digit}</span>)}
    </bdi>
  </div>;
}

export function ReservationsRoad({ period, records, lang }: {
  period: DashboardSnapshot["period"];
  records?: readonly RevenueReservation[];
  lang: Locale;
}) {
  const fr = lang === "fr";
  const id = useId().replace(/:/g, "");
  const [selected, setSelected] = useState<number | null>(null);
  const locale = fr ? "fr-FR" : "ar-MA";
  const dateFormat = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", timeZone: "UTC", numberingSystem: "latn" });
  const date = (day: string) => new Date(`${day}T12:00:00Z`);
  const segments = reservationRoadSegments(period, records ?? []);
  const empty = !records?.some(record => record.amount !== 0);
  const noReceipts = fr ? "Aucun encaissement" : "لا توجد مبالغ محصلة";
  const unavailable = fr ? "Encaissements indisponibles" : "المبالغ المحصلة غير متاحة";
  const max = Math.max(0, ...segments.map(s => s.amount));
  const peak = max > 0 ? segments.findIndex(s => s.amount === max) : -1;
  const highlight = selected ?? peak;
  const center = (i: number) => 12 + 312 / segments.length * (i + .5);
  const displayX = (i: number) => fr ? center(i) : 336 - center(i);
  const amountText = highlight >= 0 && segments[highlight]?.amount !== 0
    ? `${segments[highlight].amount > 0 ? "+" : ""}${formatCount(segments[highlight].amount)}` : "";
  const badgeWidth = Math.min(320, Math.max(52, 16 + amountText.length * 7));
  const badgeX = Math.max(4, Math.min(332 - badgeWidth, displayX(highlight) - badgeWidth / 2));

  return <div className="reservation-road night-reservation-road">
    <svg viewBox="0 0 336 168" className="night-road-scene" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-road`} x2="0" y2="1"><stop stopColor="#2B2372"/><stop offset="1" stopColor="#120E3A"/></linearGradient>
        <linearGradient id={`${id}-glow`} x2="0" y2="1"><stop stopColor="#7FE9FF" stopOpacity=".3"/><stop offset="1" stopColor="#7FE9FF" stopOpacity="0"/></linearGradient>
        <linearGradient id={`${id}-beam`}><stop stopColor="#7FE9FF" stopOpacity=".6"/><stop offset="1" stopColor="#7FE9FF" stopOpacity="0"/></linearGradient>
        <linearGradient id={`${id}-body`} x2="0" y2="1"><stop stopColor="#fff"/><stop offset="1" stopColor="#BFC0F0"/></linearGradient>
        <g id={`${id}-car`}><ellipse cy="4" rx="22" ry="11" fill="#000" opacity=".3"/><path d="M4-9L2-13H6L8-9ZM4 9L2 13H6L8 9Z" fill="#D5D6F8"/><rect x="-19" y="-10" width="38" height="20" rx="8" fill={`url(#${id}-body)`}/><path d="M-11-7H4Q11-6 11 0T4 7H-11Q-13 0-11-7Z" fill="#1B1750"/><rect x="-7" y="-7" width="10" height="14" rx="3" fill={`url(#${id}-body)`}/><path d="M16-7h2.5v4H16zM16 3h2.5v4H16z" fill="#7FE9FF"/><path d="M-19-6h2v4h-2zM-19 2h2v4h-2z" fill="#FF5C7A"/></g>
      </defs>
      <rect width="336" height="168" fill={`url(#${id}-road)`}/>
      <g transform={fr ? undefined : "translate(336 0) scale(-1 1)"}>
        {segments.map((s, i) => s.amount !== 0 && !empty ? <rect key={s.from} x={12 + 312 / segments.length * i} width={312 / segments.length} height="168" fill={`url(#${id}-glow)`}/> : null)}
        <path d="M0 34H336M0 130H336" stroke="#fff" opacity=".18"/><path d="M6 82H336" stroke="#9C8FF0" strokeWidth="2" strokeDasharray="14 12" opacity=".6"/>
        {segments.flatMap((s, i) => {
          const n = empty || s.amount === 0 ? 0 : Math.min(2, s.reservations.length);
          const lanes = n === 1 ? [106] : n === 2 ? [58, 106] : [];
          return lanes.map(y => <g key={`${s.from}-${y}`}><path d={`M${center(i) + 17} ${y - 6}l74 -12v36l-74 -12Z`} style={{ fill: `url(#${id}-beam)` }}/><use href={`#${id}-car`} x={center(i)} y={y}/></g>);
        })}
      </g>
      {segments.map((s, i) => !empty && s.amount !== 0 && s.reservations.length > 2 && <g key={`count-${s.from}`}><circle cx={displayX(i)} cy="82" r="11" fill="#A8F2CF"/><text x={displayX(i)} y="86" textAnchor="middle" fontSize="11" fontWeight="800" fill="#0B4A34">{formatCount(s.reservations.length)}</text></g>)}
      {amountText && <g><rect x={badgeX} y="8" width={badgeWidth} height="20" rx="10" fill="#A8F2CF"/><text x={badgeX + badgeWidth / 2} y="22" direction="ltr" unicodeBidi="isolate" textAnchor="middle" fontSize="11" fontWeight="800" fill="#0B4A34">{amountText}</text></g>}
      {segments.map((s, i) => {
        const fullDate = s.from === s.to ? dateFormat.format(date(s.from)) : dateFormat.formatRange(date(s.from), date(s.to));
        const shortDate = s.from !== s.to ? `${date(s.from).getUTCDate()}–${date(s.to).getUTCDate()}` : i === 0 || i === segments.length - 1 ? fullDate : String(date(s.from).getUTCDate());
        return <text key={`label-${s.from}`} x={displayX(i)} y="153" textAnchor="middle" fontSize="11" fontWeight="700" fill={i === highlight && s.amount !== 0 ? "#7FE9FF" : "#BDB9E8"}>{shortDate}</text>;
      })}
    </svg>
    <div className="night-road-controls" style={{ gridTemplateColumns: `repeat(${segments.length}, minmax(0, 1fr))` }} dir="ltr">
      {segments.map(({ from, to, amount, reservations }, i) => {
        const fullDate = from === to ? dateFormat.format(date(from)) : dateFormat.formatRange(date(from), date(to));
        const count = reservations.length;
        const details = count ? fr ? `${formatCount(count)} ${count === 1 ? "réservation" : "réservations"} · ${formatMAD(amount)}` : `${formatCount(count)} حجز · ${formatMAD(amount)}` : records ? `${noReceipts} · ${formatCount(0)} ${fr ? "réservation" : "حجز"} · ${formatMAD(amount)}` : unavailable;
        return <Popover key={from} onOpenChange={open => { if (open) setSelected(i); }}>
          <PopoverTrigger asChild><button type="button" className="road-segment" style={{ gridColumn: fr ? i + 1 : segments.length - i }} aria-label={`${fullDate} · ${details}`} /></PopoverTrigger>
          <PopoverContent className="road-detail" collisionPadding={12} dir={fr ? "ltr" : "rtl"}>
            <h4>{fullDate}</h4><p>{details}</p>
            {count > 0 && <ul>{reservations.map(row => <li key={row.reference}><bdi>{row.reference}</bdi><bdi>{formatMAD(row.amount)}</bdi></li>)}</ul>}
          </PopoverContent>
        </Popover>;
      })}
    </div>
    {(!records || empty) && <p className="road-empty" role="status">{records ? noReceipts : unavailable}</p>}
  </div>;
}
