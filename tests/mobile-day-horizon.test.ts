import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MobileDayHorizon } from "@/components/cockpit/mobile-day-horizon";
import { MobileHeroReturn } from "@/components/cockpit/mobile-hero-return";
import { buildDemoSnapshot } from "@/lib/cockpit/dashboard-demo";
import { mobileHorizonStops, mobileSkyPhase } from "@/lib/cockpit/mobile-day-horizon";

describe("Horizon mobile", () => {
  it("change de ciel aux heures demandées", () => {
    expect([0, 5.99, 6, 10.99, 11, 16.99, 17, 20.99, 21, 23.99].map(mobileSkyPhase))
      .toEqual(["night", "night", "morning", "morning", "day", "day", "evening", "evening", "night", "night"]);
  });

  it("regroupe les mouvements proches du jour civil marocain sans inclure les autres jours", () => {
    const snapshot = buildDemoSnapshot({}, new Date("2026-12-07T12:00:00Z"));
    const row = snapshot.movements.returns[0];
    const data = { ...snapshot, movements: { departures: [], returns: [
      { ...row, id: "first", at: "2026-12-07T08:00:00Z" },
      { ...row, id: "close", at: "2026-12-07T08:30:00Z" },
      { ...row, id: "later", at: "2026-12-07T16:00:00Z" },
      { ...row, id: "tomorrow", at: "2026-12-08T08:00:00Z" },
    ] } };
    expect(mobileHorizonStops(data).map(group => group.rows.map(item => item.id)))
      .toEqual([["first", "close"], ["later"]]);
  });

  it("reste affiché, expose le temps et garde les actions de mouvement", () => {
    const snapshot = buildDemoSnapshot({}, new Date("2026-12-07T12:00:00Z"));
    const html = renderToStaticMarkup(createElement(MobileDayHorizon, {
      snapshot, lang: "fr", showMovements: true, onNew: () => {}, onRefresh: () => {}, onMovement: () => {},
    }));
    expect(html).toContain('<section class="reference-day-detail mobile-day"');
    expect(html).toContain('aria-labelledby="mobile-day-heading"');
    expect(html).not.toContain("<summary");
    expect(html).toContain('viewBox="0 0 356 200"');
    expect(html).toContain("Nouvelle réservation");
    expect(html).toContain("Mouvements du jour");
    expect(html).toContain("aria-label=\"Actualiser\"");
    expect(html).not.toContain('class="command-hero"');
  });

  it("présente un retour demain tout en conservant l’état en retard", () => {
    const snapshot = buildDemoSnapshot({}, new Date("2026-12-07T12:00:00Z"));
    const row = { ...snapshot.movements.returns[0], at: "2026-12-08T11:00:00Z", offsetDays: 1 };
    const html = renderToStaticMarkup(createElement(MobileHeroReturn, { row, now: snapshot.now, lang: "fr", onOpen: () => {}, horizon: true }));
    expect(html).toContain("Retour demain");
    const time = new Intl.DateTimeFormat("fr-MA", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", numberingSystem: "latn", timeZone: "Africa/Casablanca" }).format(new Date(row.at));
    expect(html).toContain(time);
    expect(html).toContain("à ");
    const afterMidnight = renderToStaticMarkup(createElement(MobileHeroReturn, {
      row, now: "2026-12-08T08:00:00Z", lang: "fr", onOpen: () => {}, horizon: true,
    }));
    expect(afterMidnight).toContain("Retour aujourd’hui");
  });
});
