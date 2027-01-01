import { Check } from "lucide-react";
import { formatCount, formatMAD } from "@/lib/cockpit/dashboard-cockpit";
import type { Locale } from "@/lib/cockpit/dashboard-types";

/** Montant moyen par dossier : le seul repère utile à côté du total. */
export function AverageFile({ count, amount, lang }: { count: number; amount: number; lang: Locale }) {
  if (count < 2 || amount <= 0) return null;
  return <div className="billing-visual">
    <p><bdi dir="ltr">{formatMAD(amount / count)}</bdi><small>{lang === "fr" ? "en moyenne par dossier" : "متوسط كل ملف"}</small></p>
  </div>;
}

/** Part des impayés déjà échue. Sans impayé : anneau plein, à jour. */
export function DueRing({ share, lang }: { share: number | null; lang: Locale }) {
  const radius = 27, length = 2 * Math.PI * radius;
  const ratio = share == null ? 1 : Math.max(0, Math.min(1, share));
  return <div className="billing-visual" data-clear={share == null || undefined}>
    <span className="due-ring">
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r={radius} />
        {ratio > 0 && <circle className="due-ring-value" cx="32" cy="32" r={radius} transform="rotate(-90 32 32)"
          strokeDasharray={`${ratio * length} ${length}`} style={{ "--ring": length } as React.CSSProperties} />}
      </svg>
      {share == null ? <Check size={24} aria-hidden="true" /> : <b dir="ltr">{formatCount(Math.round(ratio * 100))} %</b>}
    </span>
    <p>{share == null ? (lang === "fr" ? "Rien à relancer" : "لا شيء للمتابعة") : <small>{lang === "fr" ? "du montant déjà échu" : "من المبلغ متأخر"}</small>}</p>
  </div>;
}
