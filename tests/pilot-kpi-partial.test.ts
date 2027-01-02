import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { PilotKpis } from "@/components/cockpit/pilot/pilot-top";
import { buildDemoSnapshot } from "@/lib/cockpit/dashboard-demo";

it("ne remplace pas des totaux financiers ou de flotte indisponibles par des zéros", () => {
  const demo = buildDemoSnapshot();
  const snapshot = { ...demo, source: "live" as const, warnings: ["fleet"], fleet: [],
    kpis: demo.kpis.filter(kpi => kpi.id !== "unpaid"), unbilledReservations: undefined };
  const html = renderToStaticMarkup(createElement(PilotKpis, { snapshot, lang: "fr" }));
  expect(html).not.toContain("aucune facture impayée");
  expect(html).not.toContain('aria-label="Louée : 0"');
  expect(html).toContain('data-kpi="collect"');
  expect(html).toContain("—");
});

it("ne présente pas un parc non autorisé comme vide", () => {
  const demo = buildDemoSnapshot();
  const snapshot = { ...demo, source: "live" as const, fleet: [], warnings: [],
    kpis: demo.kpis.filter(kpi => kpi.id !== "available" && kpi.id !== "occupancy") };
  const html = renderToStaticMarkup(createElement(PilotKpis, { snapshot, lang: "fr" }));
  const card = html.split('data-kpi="available"')[1].split("</article>")[0];
  expect(card).toContain("—");
  expect(card).not.toContain("Aucun véhicule");
  expect(card).not.toContain("Répartition du parc");
});


it("annonce que le bouton ouvre les dossiers à facturer", () => {
  const html = renderToStaticMarkup(createElement(PilotKpis, { snapshot: buildDemoSnapshot(), lang: "fr", onBill: () => {} }));
  expect(html).toContain("Voir les 25 dossiers à facturer");
  expect(html).toContain("Disponibilité de la flotte");
});

it("sépare le solde des factures émises du montant des dossiers à facturer", () => {
  const html = renderToStaticMarkup(createElement(PilotKpis, { snapshot: buildDemoSnapshot(), lang: "fr" }));
  const card = html.split('data-kpi="collect"')[1];
  // Phase 3A gives each balance its own labelled section instead of a
  // headline and a secondary detail block; retain the isolation assertions.
  const [details, headline] = card.split('aria-labelledby="pilot-kpi-unpaid"');
  expect(headline).toContain("Factures impayées");
  expect(headline).toContain('<span class="sr-only">0</span> <small>MAD</small>');
  expect(headline).not.toContain("148");
  expect(details).toContain("25 dossiers à facturer");
  expect(details).toMatch(/148(?:&nbsp;|\s)367/);
});

it.each([0, 1, 8, 9, 16, 17, 200])(
  "affiche correctement une flotte de %s véhicules", count => {
    const snapshot = buildDemoSnapshot();
    snapshot.parkingVehicles = Array.from({ length: count }, (_, i) => ({
      id: String(i).padStart(3, "0"), plate: `${i}-A-1`, status: "available",
    }));
    const html = renderToStaticMarkup(createElement(PilotKpis, {
      snapshot, lang: "fr", onOpenVehicle: () => {}, onOpenFleet: () => {},
    }));
    expect((html.match(/class="parking-bay"/g) ?? [])).toHaveLength(count <= 16 ? count : 0);
    expect((html.match(/class="parking-row"/g) ?? [])).toHaveLength(count === 0 || count > 16 ? 0 : Math.ceil(count / 8));
    expect(html.includes('class="parking-proportions"')).toBe(count > 16);
    expect(html.includes("Aucun véhicule dans la flotte")).toBe(count === 0);
    expect(html).toContain(`Disponibles : ${count}, Loués : 0, Maintenance : 0`);
    if (count > 0 && count <= 16) expect(html).toContain('aria-label="0-A-1 · Disponible"');
  },
);

it("conserve les outils de flotte dans la carte principale sans afficher de doublon mobile", () => {
  const html = renderToStaticMarkup(createElement(PilotKpis, {
    snapshot: buildDemoSnapshot(), lang: "fr", mobileOverview: true, onAvailabilitySearch: () => {},
  }));
  expect(html).toContain("Occupation et disponibilité");
  expect(html.match(/data-kpi="available"/g)).toHaveLength(1);
  expect(html).not.toContain("reference-fleet-detail");
});

it.each([
  { fleet: true, reservations: true, invoices: true },
  { fleet: false, reservations: true, invoices: false },
  { fleet: true, reservations: false, invoices: true },
  { fleet: false, reservations: false, invoices: false },
])("affiche les titres seulement pour les groupes accessibles : %o", access => {
  for (const mobileOverview of [true, false]) {
    const html = renderToStaticMarkup(createElement(PilotKpis, {
      snapshot: buildDemoSnapshot(), lang: "fr", mobileOverview, access,
    }));
    expect(html.includes(">Ma flotte</h2>")).toBe(html.includes('data-kpi="available"'));
    expect(html.includes(">Argent</h2>")).toBe(html.includes('data-kpi="revenue"'));
    expect(html.includes(">Facturation</h2>")).toBe(html.includes('data-kpi="collect"'));
    if (access.fleet) expect(html.indexOf(">Ma flotte</h2>")).toBeLessThan(html.indexOf('data-kpi="available"'));
    if (access.reservations) expect(html.indexOf(">Argent</h2>")).toBeLessThan(html.indexOf('data-kpi="revenue"'));
  }
});

it("ne crée pas de montant impayé ou d'action de facturation sans données ou droit", () => {
  const demo = buildDemoSnapshot();
  const snapshot = { ...demo, kpis: demo.kpis.filter(kpi => kpi.id !== "unpaid") };
  const html = renderToStaticMarkup(createElement(PilotKpis, { snapshot, lang: "fr" }));
  const card = html.split('data-kpi="collect"')[1];
  expect(card).not.toContain("Factures impayées");
  expect(card).toContain("25 dossiers à facturer");
  expect(card).not.toContain("Voir les");
});

it.each([0, 1, 15, 23, 50, 75, 99, 100])("affiche le taux métier de %s %% avec une progression bornée", value => {
  const snapshot = buildDemoSnapshot();
  snapshot.kpis = snapshot.kpis.map(kpi => kpi.id === "occupancy" ? { ...kpi, value, usableVehicles: value === 0 ? 0 : 100 } : kpi);
  const html = renderToStaticMarkup(createElement(PilotKpis, { snapshot, lang: "fr" }));
  const card = html.split('data-kpi="occupancy"')[1].split("</article>")[0];
  expect(card).toContain(`${value} %`);
  expect(card).not.toContain('class="dial-progress"');
  expect(card).toContain("Comprendre le taux d’occupation");
  if (value === 0) expect(card).toContain("Aucun véhicule utilisable");
});

it.each([0, undefined])("n'affiche pas de variation sans base de comparaison (%s)", prevTotal => {
  const snapshot = buildDemoSnapshot();
  snapshot.kpis = snapshot.kpis.map(kpi => kpi.id === "revenue"
    ? { ...kpi, value: 0, spark: [0, 0], prevTotal, delta: undefined }
    : kpi);
  const html = renderToStaticMarkup(createElement(PilotKpis, { snapshot, lang: "fr" }));
  const card = html.split('data-kpi="revenue"')[1].split("</article>")[0];
  expect(card).not.toContain("pilot-delta");
  expect(card).not.toContain("Infinity");
  expect(card).toContain('<span class="sr-only">0</span> <small>MAD</small>');
});

it.each([2, -2])("ne colore en retard que la part réellement échue (%s jours)", invoiceDueInDays => {
  const snapshot = buildDemoSnapshot();
  snapshot.kpis = snapshot.kpis.map(kpi => kpi.id === "unpaid" ? { ...kpi, value: 620, unpaidCount: 2 } : kpi);
  snapshot.actions = [{ ...snapshot.actions[0], kind: "unpaid", amount: 250, invoiceDueInDays }];
  const html = renderToStaticMarkup(createElement(PilotKpis, { snapshot, lang: "fr" }));
  const card = html.split('data-kpi="collect"')[1].split("</article>")[0];
  expect(card).toContain('<span class="sr-only">620</span> <small>MAD</small>');
  expect(card.includes("Factures en retard (aperçu)")).toBe(invoiceDueInDays < 0);
  expect(card).not.toContain("Aucune facture impayée");
});

it("utilise le total serveur des factures en retard, même si elles sont absentes de l’aperçu", () => {
  const snapshot = buildDemoSnapshot();
  snapshot.kpis = snapshot.kpis.map(kpi => kpi.id === "unpaid" ? { ...kpi, value: 620, unpaidCount: 2 } : kpi);
  snapshot.overdueInvoices = { amount: 360, count: 1 };
  snapshot.actions = [];
  const html = renderToStaticMarkup(createElement(PilotKpis, { snapshot, lang: "fr", onCollections: () => {} }));
  const card = html.split('data-kpi="collect"')[1];
  expect(card).toMatch(/Dont factures en retard.*360\sMAD/);
  expect(card).not.toContain("(aperçu)");
  expect(card).toContain("Voir les factures en retard");
});

it("ne présente pas une mesure d’occupation absente comme un taux nul", () => {
  const snapshot = buildDemoSnapshot();
  snapshot.kpis = snapshot.kpis.filter(kpi => kpi.id !== "occupancy");
  const html = renderToStaticMarkup(createElement(PilotKpis, { snapshot, lang: "fr" }));
  const dial = html.split('data-kpi="occupancy"')[1].split("</article>")[0];
  expect(dial).not.toContain('role="meter"');
  expect(dial).toContain("—");
});

it.each([0, 1])("adapte le libellé et l’accès pour %s dossier à facturer", count => {
  const snapshot = buildDemoSnapshot();
  snapshot.unbilledReservations = { amount: count * 250, count };
  const html = renderToStaticMarkup(createElement(PilotKpis, { snapshot, lang: "fr", onBill: () => {} }));
  expect(html).toContain(count ? "1 dossier à facturer" : "Aucun dossier à facturer");
  expect(html.includes("Voir le dossier à facturer")).toBe(count === 1);
});

it("ne trace pas d’occupation lorsque le dénominateur est indisponible", () => {
  const demo = buildDemoSnapshot();
  const snapshot = { ...demo, kpis: demo.kpis.map(kpi =>
    kpi.id === "occupancy" ? { ...kpi, usableVehicles: undefined } : kpi) };
  const html = renderToStaticMarkup(createElement(PilotKpis, { snapshot, lang: "fr" }));
  const dial = html.split('data-kpi="occupancy"')[1].split("</article>")[0];
  expect(dial).toContain("—");
  expect(dial).not.toContain('role="meter"');
  expect(dial).not.toContain('class="dial-progress"');
});

it("signale un montant important pour un réagencement mobile sans modifier sa valeur", () => {
  const snapshot = buildDemoSnapshot();
  snapshot.kpis = snapshot.kpis.map(kpi => kpi.id === "revenue" ? { ...kpi, value: 12_345_678 } : kpi);
  const html = renderToStaticMarkup(createElement(PilotKpis, { snapshot, lang: "fr" }));
  expect(html).toContain('data-wide-amount="true"');
  expect(html).toContain('12 345 678');
  expect(html).toContain('data-kpi="collect" aria-label="Facturation"');
});

it("ne monte que les indicateurs permis et garde séparées les sources indisponibles", () => {
  const snapshot = buildDemoSnapshot();
  const restricted = renderToStaticMarkup(createElement(PilotKpis, { snapshot, lang: "fr", access: { fleet: false, reservations: false, invoices: true } }));
  expect(restricted).not.toContain('data-kpi="available"');
  expect(restricted).not.toContain('data-kpi="occupancy"');
  expect(restricted).not.toContain('data-kpi="revenue"');
  expect(restricted).not.toContain('pilot-kpi-unbilled');
  expect(restricted).toContain('pilot-kpi-unpaid');
  const partial = { ...snapshot, unbilledReservations: undefined, warnings: ["kpis.unbilledReservations"] };
  const html = renderToStaticMarkup(createElement(PilotKpis, { snapshot: partial, lang: "fr", access: { fleet: false, reservations: true, invoices: true } }));
  expect(html).toContain('pilot-kpi-unbilled');
  expect(html).toContain('>—</p>');
});

it("préserve des informations accessibles sur l’occupation et les réservations", () => {
  const html = renderToStaticMarkup(createElement(PilotKpis, { snapshot: buildDemoSnapshot(), lang: "fr" }));
  expect(html).toContain("Comprendre le taux d’occupation");
  expect(html).toContain("Comprendre les encaissements");
  expect(html).toContain("Occupation");
  expect(html.replace(/<[^>]+>/g, "")).toContain("Encaissements · mois en cours");
});

it("ne crée pas d’action de navigation de facturation sans permission", () => {
  const html = renderToStaticMarkup(createElement(PilotKpis, { snapshot: buildDemoSnapshot(), lang: "fr" }));
  expect(html).not.toContain('aria-label="Voir les factures impayées"');
  expect(html).not.toContain('aria-label="Voir les 25 dossiers à facturer"');
});

it("propose les deux destinations autorisées sans imbriquer les boutons", () => {
  const html = renderToStaticMarkup(createElement(PilotKpis, { snapshot: buildDemoSnapshot(), lang: "fr", onCollections: () => {}, onBill: () => {} }));
  expect(html).toContain('aria-label="Voir les factures impayées"');
  expect(html).toContain('aria-label="Voir les 25 dossiers à facturer"');
  expect(html).not.toMatch(/<button[^>]*>[^<]*<button/);
});

it("ne confirme pas un état vide lorsque les sources de facturation sont incomplètes", () => {
  const demo = buildDemoSnapshot({ empty: true });
  const snapshot = { ...demo, warnings: ["kpis.unpaid", "kpis.unbilledReservations"] };
  const html = renderToStaticMarkup(createElement(PilotKpis, { snapshot, lang: "fr" }));
  const card = html.split('data-kpi="collect"')[1].split("</article>")[0];
  expect(card).toContain("Données incomplètes");
  expect(card).not.toContain("Aucune facture impayée");
  expect(card).not.toContain("Aucun dossier à facturer");
});


it("ne monte aucun panneau KPI si aucune source n’est autorisée", () => {
  const html = renderToStaticMarkup(createElement(PilotKpis, { snapshot: buildDemoSnapshot(), lang: "fr", access: { fleet: false, reservations: false, invoices: false } }));
  expect(html).toBe("");
});

it.each([[0, "لا توجد ملفات للفوترة"], [1, "ملف واحد للفوترة"], [2, "ملفان للفوترة"], [3, "3 ملفات للفوترة"], [11, "11 ملفًا للفوترة"], [25, "25 ملفًا للفوترة"], [100, "100 ملف للفوترة"]])("accorde correctement %s dossiers à facturer en arabe", (count, expected) => {
  const snapshot = buildDemoSnapshot();
  snapshot.unbilledReservations = { amount: Number(count) * 100, count: Number(count) };
  const html = renderToStaticMarkup(createElement(PilotKpis, { snapshot, lang: "ar", onBill: () => {} }));
  expect(html).toContain(expected);
});

it("présente la plaque dans l’alerte urgente avec ses cellules", async () => {
  const { AttentionBrief } = await import("@/components/cockpit/attention-brief");
  const item = { ...buildDemoSnapshot().actions[0], kind: "maintenance" as const,
    title: { fr: "Dacia · 12345-أ-6", ar: "Dacia · 12345-أ-6" } };
  const html = renderToStaticMarkup(createElement(AttentionBrief, {
    attention: { kind: "high" as const, action: item }, lang: "fr", canNavigate: () => true,
    onLocateAction: () => {}, onMovement: () => {},
  }));
  expect(html).toContain('title="12345-أ-6"');
  expect(html.match(/ck-plate-cell/g)).toHaveLength(3);
});

it("place les dossiers à facturer avant les impayés et ne marque que les montants dus", () => {
  const snapshot = buildDemoSnapshot();
  const zero = renderToStaticMarkup(createElement(PilotKpis, { snapshot, lang: "fr" }));
  expect(zero.indexOf('aria-labelledby="pilot-kpi-unbilled"')).toBeLessThan(zero.indexOf('aria-labelledby="pilot-kpi-unpaid"'));
  expect(zero).not.toContain('data-due="true"');
  snapshot.kpis = snapshot.kpis.map(kpi => kpi.id === "unpaid" ? { ...kpi, value: 250 } : kpi);
  const due = renderToStaticMarkup(createElement(PilotKpis, { snapshot, lang: "fr" }));
  expect(due).toContain('data-due="true"');
});

it("garde les valeurs finales accessibles pendant le comptage visuel", () => {
  const snapshot = buildDemoSnapshot();
  snapshot.kpis = snapshot.kpis.map(kpi => kpi.id === "revenue" ? { ...kpi, value: 1_234_567 } : kpi);
  const html = renderToStaticMarkup(createElement(PilotKpis, { snapshot, lang: "fr" }));
  expect(html).toContain('class="pilot-counter" aria-hidden="true"');
  expect(html).toContain('<span class="sr-only">1 234 567</span> <small>MAD</small>');
});


it.each([
  { date: "2026-12-31T12:00:00Z", delta: -39, tone: "danger" },
  { date: "2026-12-31T12:00:00Z", delta: 21, tone: "success" },
  { date: "2026-12-31T12:00:00Z", delta: 0, tone: "neutral" },
  { date: "2026-12-03T12:00:00Z", delta: -39, tone: "neutral" },
])("conserve l'état $tone pour une variation de $delta", ({ date, delta, tone }) => {
  const snapshot = buildDemoSnapshot({}, new Date(date));
  snapshot.kpis = snapshot.kpis.map(kpi => kpi.id === "revenue" ? { ...kpi, prevTotal: 100, delta } : kpi);
  const html = renderToStaticMarkup(createElement(PilotKpis, { snapshot, lang: "fr" }));
  const card = html.split('data-kpi="revenue"')[1].split("</article>")[0];
  expect(card).toContain(`class="pilot-delta" data-tone="${tone}"`);
});

it("distingue les soldes à traiter, vides et inconnus pour la couleur mobile", () => {
  const snapshot = buildDemoSnapshot();
  snapshot.unbilledReservations = { count: 0, amount: 0 };
  snapshot.kpis = snapshot.kpis.map(kpi => kpi.id === "unpaid" ? { ...kpi, value: 0, unpaidCount: 0 } : kpi);
  let html = renderToStaticMarkup(createElement(PilotKpis, { snapshot, lang: "fr" }));
  expect(html).toContain('data-status="clear" aria-labelledby="pilot-kpi-unbilled"');
  expect(html).toContain('data-status="clear" aria-labelledby="pilot-kpi-unpaid"');
  snapshot.unbilledReservations = { count: 1, amount: 120 };
  snapshot.kpis = snapshot.kpis.map(kpi => kpi.id === "unpaid" ? { ...kpi, value: 300, unpaidCount: 1 } : kpi);
  html = renderToStaticMarkup(createElement(PilotKpis, { snapshot, lang: "fr" }));
  expect(html).toContain('data-status="pending" aria-labelledby="pilot-kpi-unbilled"');
  expect(html).toContain('data-status="due" data-due="true" aria-labelledby="pilot-kpi-unpaid"');
  snapshot.unbilledReservations = { count: 0, amount: 0 };
  snapshot.kpis = snapshot.kpis.map(kpi => kpi.id === "unpaid" ? { ...kpi, value: 0, unpaidCount: 0 } : kpi);
  snapshot.warnings = ["kpis.unpaid", "kpis.unbilledReservations"];
  html = renderToStaticMarkup(createElement(PilotKpis, { snapshot, lang: "fr" }));
  expect(html).toContain('data-status="unknown" aria-labelledby="pilot-kpi-unbilled"');
  expect(html).toContain('data-status="unknown" aria-labelledby="pilot-kpi-unpaid"');
});

it("signale une nouvelle activité quand la période précédente ne contient aucune réservation", () => {
  const demo = buildDemoSnapshot();
  const snapshot = { ...demo, source: "live" as const, kpis: demo.kpis.map(kpi => kpi.id === "revenue"
    ? { ...kpi, prevTotal: undefined, compareLabel: { fr: "vs le mois dernier", ar: "مقارنة بالشهر السابق" } } : kpi) };
  const html = renderToStaticMarkup(createElement(PilotKpis, { snapshot, lang: "fr" }));
  expect(html).toContain('class="pilot-new-badge">Nouveau');
  expect(html).not.toContain("pilot-mobile-prev");
  expect(html).not.toContain('class="pilot-delta"');
});

it("distingue une période vide d'une réservation gratuite et d'une série indisponible", () => {
  const demo = buildDemoSnapshot();
  for (const [count, expected] of [[0, true], [1, false], [undefined, false]] as const) {
    const snapshot = { ...demo, kpis: demo.kpis.map(kpi => kpi.id === "revenue"
      ? { ...kpi, value: 0, reservationCount: count, spark: [0, 0] } : kpi) };
    const html = renderToStaticMarkup(createElement(PilotKpis, { snapshot, lang: "fr" }));
    expect(html.includes("Aucun paiement déclaré")).toBe(expected);
    expect(html.includes('class="revenue-trace"')).toBe(!expected);
  }
});
