import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PilotKpis } from "@/components/cockpit/pilot/pilot-top";
import { buildDemoSnapshot } from "@/lib/cockpit/dashboard-demo";

describe("compact billing card", () => {
  it("keeps both zero-balance rows actionable when navigation is allowed", () => {
    const snapshot = buildDemoSnapshot({ empty: true });
    const html = renderToStaticMarkup(createElement(PilotKpis, { snapshot, lang: "fr", onBill: () => {}, onCollections: () => {} }));
    const billing = html.split('data-kpi="collect"')[1].split("</article>")[0];
    expect(billing).toContain("Aucun dossier à facturer");
    expect(billing).toContain("Rien à relancer");
    expect(billing).toContain('aria-label="Ouvrir les dossiers à facturer"');
    expect(billing).toContain('aria-label="Voir les factures impayées"');
    expect(billing).not.toContain('class="billing-visual"');
  });

  it("shows the real unpaid count and flags a positive count even when the balance is zero", () => {
    const snapshot = buildDemoSnapshot({ empty: true });
    snapshot.kpis = snapshot.kpis.map(kpi => kpi.id === "unpaid" ? { ...kpi, value: 0, unpaidCount: 2 } : kpi);
    const html = renderToStaticMarkup(createElement(PilotKpis, { snapshot, lang: "fr" }));
    const billing = html.split('data-kpi="collect"')[1].split("</article>")[0];
    expect(billing).toContain("2 factures à relancer");
    expect(billing).toContain('data-due="true"');
    expect(billing).not.toContain("Rien à relancer");
  });

  it("does not describe missing or incomplete financial data as an empty balance", () => {
    const snapshot = buildDemoSnapshot({ empty: true });
    snapshot.warnings = ["kpis.unpaid", "kpis.unbilledReservations"];
    const html = renderToStaticMarkup(createElement(PilotKpis, { snapshot, lang: "fr" }));
    const billing = html.split('data-kpi="collect"')[1].split("</article>")[0];
    expect(billing.match(/Données incomplètes/g)).toHaveLength(2);
    expect(billing).not.toContain("Rien à relancer");
    expect(billing).not.toContain("Aucun dossier à facturer");
  });
});
