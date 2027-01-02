"use client";

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { formatCount, formatMAD } from "@/lib/cockpit/dashboard-cockpit";
import type { DashboardSnapshot, Locale, RevenueReservation } from "@/lib/cockpit/dashboard-types";
import { reservationRoadSegments } from "@/lib/cockpit/reservation-road";

export function ReservationOdometer({ value, lang }: { value?: number; lang: Locale }) {
  const digits = value == null ? "—" : new Intl.NumberFormat("en", { useGrouping: false, maximumFractionDigits: 0 }).format(value);
  return <div className="road-odometer">
    <span>{lang === "fr" ? "Cumul en MAD" : "المجموع بالدرهم"}</span>
    <span className="sr-only">{formatMAD(value)}</span>
    <bdi className="road-digits" dir="ltr" aria-hidden="true">
      {Array.from(digits, (digit, i) => <span key={i}>{digit}</span>)}
    </bdi>
  </div>;
}

export function ReservationsRoad({ period, records, lang }: {
  period: DashboardSnapshot["period"];
  records?: readonly RevenueReservation[];
  lang: Locale;
}) {
  const fr = lang === "fr";
  const locale = fr ? "fr-FR" : "ar-MA";
  const dateFormat = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", timeZone: "UTC" });
  const compact = new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1, signDisplay: "exceptZero" });
  const date = (day: string) => new Date(`${day}T12:00:00Z`);
  const segments = reservationRoadSegments(period, records ?? []);
  const empty = !records?.some(record => record.amount !== 0);
  const noReceipts = fr ? "Aucun encaissement" : "لا توجد مبالغ محصلة";
  const unavailable = fr ? "Encaissements indisponibles" : "المبالغ المحصلة غير متاحة";

  return <div className="reservation-road">
    <div className="road-segments" style={{ gridTemplateColumns: `repeat(${segments.length}, minmax(0, 1fr))` }}>
      {segments.map(({ from, to, amount, reservations }, i) => {
        const fullDate = from === to ? dateFormat.format(date(from)) : dateFormat.formatRange(date(from), date(to));
        const shortDate = from !== to ? `${date(from).getUTCDate()}–${date(to).getUTCDate()}` :
          i === 0 || i === segments.length - 1 ? fullDate : date(from).getUTCDate();
        const count = reservations.length;
        const details = count ? fr ? `${formatCount(count)} ${count === 1 ? "réservation" : "réservations"} · ${formatMAD(amount)}`
          : `${formatCount(count)} حجز · ${formatMAD(amount)}` : records ? noReceipts : unavailable;
        return <div className="road-lane" key={from}>
          <Popover>
            <PopoverTrigger asChild>
              <button type="button" className="road-segment" data-lit={amount !== 0 || undefined}
                aria-label={`${fullDate} · ${details}`}>
                {amount !== 0 && <bdi dir="ltr" className="road-amount" aria-hidden="true">
                  {Math.abs(amount) < 10_000 ? `${amount > 0 ? "+" : ""}${Math.round(amount)}` : compact.format(amount)}
                </bdi>}
                {!empty && <span className="road-cars" aria-hidden="true">
                  {reservations.slice(0, 2).map(row => <i className="road-car" key={row.reference} />)}
                </span>}
                {!empty && count > 2 && <bdi className="road-extra" aria-hidden="true">+{formatCount(count - 2)}</bdi>}
              </button>
            </PopoverTrigger>
            <PopoverContent className="road-detail" collisionPadding={12} dir={fr ? "ltr" : "rtl"}>
              <h4>{fullDate}</h4>
              <p>{details}</p>
              {count > 0 && <ul>{reservations.map(row => <li key={row.reference}>
                <bdi>{row.reference}</bdi><bdi>{formatMAD(row.amount)}</bdi>
              </li>)}</ul>}
            </PopoverContent>
          </Popover>
          <span className="road-date" data-lit={amount !== 0 || undefined} aria-hidden="true">{shortDate}</span>
        </div>;
      })}
    </div>
    {(!records || empty) && <p className="road-empty" role="status">{records ? noReceipts : unavailable}</p>}
  </div>;
}
