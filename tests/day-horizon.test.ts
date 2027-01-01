import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DispatchHero } from "@/components/cockpit/dispatch-hero";
import { AverageDossier, DueShare } from "@/components/cockpit/pilot/billing-visuals";
import { buildDemoSnapshot } from "@/lib/cockpit/dashboard-demo";
import { civilHour, dayPhase, formatWait, horizonStops, sunHeight } from "@/lib/cockpit/day-horizon";

const snapshot = buildDemoSnapshot({}, new Date("2026-12-07T12:00:00Z"));
const row = snapshot.movements.returns[0];
const move = (id: string, at: string, offsetDays = 0) => ({ ...row, id, at, offsetDays });
const day = { ...snapshot, movements: { departures: [], returns: [
  move("past", "2026-12-07T08:00:00Z"), move("a", "2026-12-07T15:00:00Z"), move("b", "2026-12-07T15:30:00Z"),
  move("c", "2026-12-07T19:00:00Z"), move("old", "2026-12-05T15:00:00Z", -2), move("bad", "x"),
] } };
const hero = (props: object) => renderToStaticMarkup(createElement(DispatchHero, { snapshot: day, lang: "fr", showMovements: true, ...props }));

describe("course de la journée", () => {
  it("place les seuls mouvements du jour, regroupe les proches et signale les dépassés", () => {
    const stops = horizonStops(day);
    expect(stops.map(stop => [stop.state, stop.rows.map(item => item.id)])).toEqual([
      ["late", ["past"]], ["upcoming", ["a", "b"]], ["upcoming", ["c"]],
    ]);
    expect(stops[0].hour).toBe(civilHour("2026-12-07T08:00:00Z"));
  });

  it("suit l'heure de Casablanca", () => {
    expect(civilHour("x")).toBeNull();
    expect([2, 7, 12, 18, 22].map(dayPhase)).toEqual(["night", "dawn", "day", "dusk", "night"]);
    expect(sunHeight(13)).toBe(1);
    expect(sunHeight(1)).toBeCloseTo(0);
    expect(formatWait("2026-12-07T12:00:00Z", "2026-12-07T12:24:00Z", true)).toBe("24 min");
    expect(formatWait("2026-12-07T12:00:00Z", "2026-12-07T15:05:00Z", true)).toBe("3 h 05");
  });

  it("annonce la suite sans rien affirmer quand les données manquent", () => {
    expect(hero({})).toContain("Prochain mouvement dans 3 h");
    // Étiquette masquée quand un autre mouvement la recouvrirait.
    expect(hero({})).not.toContain("horizon-label");
    expect(hero({ snapshot: { ...day, movements: { departures: [], returns: [move("solo", "2026-12-07T15:00:00Z")] } } })).toContain("horizon-label");
    const empty = { ...day, movements: { departures: [], returns: [] } };
    expect(hero({ snapshot: empty })).toContain("Journée libre");
    expect(hero({ snapshot: { ...empty, warnings: ["movements.returns"] } })).toContain("Mouvements du jour incomplets");
    expect(hero({ showMovements: false })).not.toMatch(/horizon-stop|horizon-caption/);
    for (const props of [{ loading: true }, { error: true }, { image: { light: "/x.webp" } }]) expect(hero(props)).not.toContain("day-horizon");
  });

  it("borne la part échue", () => {
    const part = (share: number | null) => renderToStaticMarkup(createElement(DueShare, { share, lang: "fr" }));
    expect(part(.724)).toContain("72 %");
    expect(part(4)).toContain("100 %");
    expect(part(null)).not.toContain("%<");
  });
  it("n’affiche une moyenne par dossier que si elle apporte une information", () => {
    const average = (count: number, amount: number) => renderToStaticMarkup(createElement(AverageDossier, { count, amount, lang: "fr" }));
    expect(average(4, 2000)).toMatch(/500\sMAD/);
    expect(average(1, 2000)).toBe("");
    expect(average(3, 0)).toBe("");
  });
});
