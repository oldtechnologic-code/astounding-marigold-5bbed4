import { CircleCheck } from "lucide-react";
import { formatCount, formatMAD } from "@/lib/cockpit/dashboard-cockpit";
import type { Locale } from "@/lib/cockpit/dashboard-types";

/** Montant moyen d'un dossier : l'ordre de grandeur derrière le total à facturer. */
export function AverageDossier({ count, amount, lang }: { count: number; amount: number; lang: Locale }) {
  if (count < 2 || amount <= 0) return null;
  return <div className="kpi-measure">
    <span>{lang === "fr" ? "Moyenne par dossier" : "متوسط كل ملف"}</span>
    <b><bdi dir="ltr">{formatMAD(amount / count)}</bdi></b>
  </div>;
}

/** Part des impayés déjà échue. Sans impayé : rien à relancer. */
export function DueShare({ share, lang }: { share: number | null; lang: Locale }) {
  const fr = lang === "fr";
  if (share == null) return <div className="kpi-measure" data-clear="">
    <span>{fr ? "Rien à relancer" : "لا شيء للمتابعة"}</span><CircleCheck size={18} aria-hidden="true" />
  </div>;
  const percent = Math.round(Math.max(0, Math.min(1, share)) * 100);
  return <div className="kpi-measure">
    <span>{fr ? "Part déjà échue" : "نسبة المتأخر"}</span><b dir="ltr">{formatCount(percent)} %</b>
    <span className="kpi-meter" aria-hidden="true"><i style={{ width: `${percent}%` }} /></span>
  </div>;
}
