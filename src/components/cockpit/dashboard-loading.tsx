import { Skeleton } from "@/components/ui/skeleton";
import type { DashboardPeriodKey, Locale } from "@/lib/cockpit/dashboard-types";

/** Decorative shapes only: a missing response is never represented as fleet or financial data. */
export function DashboardLoading({ lang, canNavigate, period, periodLabels, onPeriodChange }: {
  lang: Locale; canNavigate: (tab: string) => boolean; period: DashboardPeriodKey;
  periodLabels: { key: DashboardPeriodKey; label: string }[]; onPeriodChange: (value: string) => void;
}) {
  const fr = lang === "fr";
  const canPlan = canNavigate("calendar");
  const canFinance = canNavigate("reservations");
  const canInvoice = canNavigate("invoices");
  return <div className="feedback-skeleton">
    <section className="pilot-kpis" aria-hidden="true">
      {canNavigate("vehicles") && <article className="pilot-kpi pilot-kpi-card" data-kpi="available">
        <h3>{fr ? "Flotte disponible" : "توفر الأسطول"}</h3><KpiShapes />
      </article>}
      {canFinance && <article className="pilot-kpi pilot-kpi-card" data-kpi="revenue">
        <h3>{fr ? "Encaissements" : "المبالغ المحصلة"}</h3><KpiShapes />
      </article>}
      {canInvoice && <article className="pilot-kpi pilot-billing" data-kpi="collect">
        {canFinance && <div className="pilot-billing-side pilot-kpi-card"><h3>{fr ? "À facturer" : "للفوترة"}</h3><KpiShapes /></div>}
        <div className="pilot-billing-side pilot-kpi-card"><h3>{fr ? "Factures impayées" : "فواتير غير مسددة"}</h3><KpiShapes /></div>
      </article>}
    </section>
    <div className="shift-grid-primary" aria-hidden="true">
      <section className="shift-panel feedback-panel"><h2>{fr ? "Actions prioritaires" : "الإجراءات ذات الأولوية"}</h2>
        {[0, 1, 2, 3].map(i => <div className="feedback-row" key={i}><div><Skeleton className="feedback-line" /><Skeleton className="feedback-line feedback-short" /></div><Skeleton className="feedback-amount" /></div>)}
      </section>
      {canNavigate("reservations") && canNavigate("vehicles") && canNavigate("clients") && <section className="dispatch-ticket feedback-panel">
        <h2>{fr ? "Mouvements du jour" : "حركات اليوم"}</h2><Skeleton className="feedback-time" /><Skeleton className="feedback-line" /><Skeleton className="feedback-line feedback-short" /><div className="feedback-spacer" /><Skeleton className="feedback-action" />
      </section>}
    </div>
    {canFinance && <section className="finance-mini"><div className="finance-performance feedback-panel">
      <header className="finance-performance-head"><h2>{fr ? "Performance financière" : "الأداء المالي"}</h2>
        <select aria-label={fr ? "Période financière" : "الفترة المالية"} value={period} onChange={event => onPeriodChange(event.target.value)}>
          {periodLabels.map(option => <option key={option.key} value={option.key}>{option.label}</option>)}
        </select>
      </header>
      <div className="feedback-finance-visual" aria-hidden="true"><Skeleton className="feedback-value" /><Skeleton className="feedback-line" /><Skeleton className="feedback-finance-plot" /></div>
    </div><div className="finance-analysis feedback-panel" aria-hidden="true"><Skeleton className="feedback-line" /><Skeleton className="feedback-value" /><Skeleton className="feedback-chart" /></div></section>}
    {canPlan && <section className="gantt feedback-panel" aria-hidden="true"><h2>{fr ? "Planning de la flotte" : "تخطيط الأسطول"}</h2>
      <p className="feedback-loading-label">{fr ? "Chargement du planning : disponibilités non confirmées." : "جارٍ تحميل التخطيط: لم يتم تأكيد التوفر بعد."}</p>
      <PlanningLoading />
    </section>}
  </div>;
}

/** Même anatomie que les cartes chargées : chiffre, précision, lecture visuelle. */
function KpiShapes() {
  return <><Skeleton className="feedback-value" /><Skeleton className="feedback-line" /><Skeleton className="feedback-chart" /></>;
}

export function PlanningLoading() {
  return <div className="feedback-planning" aria-hidden="true">
    <Skeleton className="feedback-planning-head" />
    {[0, 1, 2, 3, 4, 5, 6, 7].map(i => <div className="feedback-planning-row" key={i}><Skeleton className="feedback-line" /><Skeleton className="feedback-planning-track" /></div>)}
  </div>;
}
