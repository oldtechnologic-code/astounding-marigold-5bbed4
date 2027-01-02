import { ArrowDownLeft, ChevronRight } from "lucide-react";
import { daysDiff } from "@/lib/cockpit/dashboard-period";
import type { Locale, MovementRow } from "@/lib/cockpit/dashboard-types";
import { PlateBadge } from "./ck-primitives";

export function MobileHeroReturn({ row, now, lang, onOpen, horizon = false }: {
  row: MovementRow; now: string; lang: Locale; onOpen: (row: MovementRow) => void; horizon?: boolean;
}) {
  const fr = lang === "fr";
  const locale = fr ? "fr-MA" : "ar-MA";
  const at = new Date(row.at);
  const offsetDays = horizon ? daysDiff(new Date(now), at) : row.offsetDays;
  const late = offsetDays < 0;
  const time = new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    numberingSystem: "latn", timeZone: "Africa/Casablanca" }).format(at);
  const date = offsetDays !== 0 ? new Intl.DateTimeFormat(locale, { day: "numeric", month: "short",
    numberingSystem: "latn", timeZone: "Africa/Casablanca" }).format(at) : undefined;
  const pastToday = !late && offsetDays === 0 && Date.parse(row.at) < Date.parse(now);
  const title = late ? (fr ? "Retour en retard" : "إرجاع متأخر")
    : pastToday ? (fr ? "Retour attendu" : "إرجاع منتظر")
    : horizon ? offsetDays === 0 ? (fr ? "Retour aujourd’hui" : "العودة اليوم")
      : offsetDays === 1 ? (fr ? "Retour demain" : "العودة غدًا")
        : (fr ? `Retour le ${date}` : `العودة في ${date}`)
      : (fr ? "Prochain retour" : "الإرجاع التالي");

  return <button type="button" className="mobile-hero-return" data-late={late || undefined}
    onClick={() => onOpen(row)} aria-label={`${title} : ${row.vehicle}, ${row.plate}, ${date ? date + " " : ""}${time}`}>
    <span className="mobile-hero-return-icon" aria-hidden="true"><ArrowDownLeft size={20} /></span>
    <span className="mobile-hero-return-copy">
      <strong>{title}{horizon && !late ? (fr ? " à " : " · ") : " · "}<time dateTime={row.at} dir="ltr">{date && (!horizon || late) && <>{date}{horizon && fr ? " à " : " · "}</>}{time}</time></strong>
      <span><bdi>{row.vehicle}</bdi> <PlateBadge plate={row.plate} compact /></span>
    </span>
    <ChevronRight className="pilot-dir" size={19} aria-hidden="true" />
  </button>;
}
