import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { heroReturn, upcomingHeroReturn } from "@/lib/cockpit/hero-return";
import { MobileHeroReturn } from "@/components/cockpit/mobile-hero-return";
import type { DashboardSnapshot, MovementRow } from "@/lib/cockpit/dashboard-types";

const now = "2026-12-31T12:00:00Z";
const row = (id: string, at: string, offsetDays: number): MovementRow => ({
  id, at, offsetDays, kind: "return", plate: "12345-ب-7", vehicle: "Dacia Sandero", client: "Test",
  phone: "", status: { tone: "warning", label: { fr: "Retour attendu", ar: "إرجاع منتظر" } },
});
const state = (returns: MovementRow[], nextReturn?: MovementRow, warnings?: string[]): Pick<DashboardSnapshot, "movements" | "now" | "nextReturn" | "warnings"> =>
  ({ now, movements: { departures: [], returns }, nextReturn, warnings });

describe("retour du bandeau mobile", () => {
  it("privilégie le retour le plus en retard puis le prochain retour du jour", () => {
    const late = row("late", "2026-12-29T13:00:00Z", -2);
    const today = row("today", "2026-12-31T18:00:00Z", 0);
    expect(heroReturn(state([today, late]))?.id).toBe("late");
    expect(heroReturn(state([row("later", "2026-12-31T20:00:00Z", 0), today]))?.id).toBe("today");
    expect(heroReturn(state([row("past", "2026-12-31T10:00:00Z", 0), today]))?.id).toBe("today");
  });
  it("conserve le seuil de retard par jour civil pour un retour prévu plus tôt aujourd’hui", () => {
    const earlier = row("past", "2026-12-31T10:00:00Z", 0);
    const html = renderToStaticMarkup(createElement(MobileHeroReturn, { row: earlier, now, lang: "fr", onOpen: () => {} }));
    expect(html).toContain("Retour attendu");
    expect(html).not.toContain('data-late="true"');
  });
  it("utilise le prochain jour si nécessaire et masque un retour inconnu ou des données partielles", () => {
    const tomorrow = row("tomorrow", "2027-01-01T12:00:00Z", 1);
    expect(heroReturn(state([], tomorrow))?.id).toBe("tomorrow");
    expect(heroReturn(state([]))).toBeUndefined();
    expect(heroReturn(state([], tomorrow, ["movements.returns"]))).toBeUndefined();
    expect(heroReturn(state([row("bad", "not-a-date", 0)]))).toBeUndefined();
  });
  it("choisit le premier retour à venir de l’horizon sans reprendre les retards", () => {
    const late = row("late", "2026-12-30T10:00:00Z", -1);
    const past = row("past", "2026-12-31T11:00:00Z", 0);
    const today = row("today", "2026-12-31T18:00:00Z", 0);
    const tomorrow = row("tomorrow", "2027-01-01T12:00:00Z", 1);
    expect(upcomingHeroReturn(state([late, past, today], tomorrow))?.id).toBe("today");
    expect(upcomingHeroReturn(state([late, past], tomorrow))?.id).toBe("tomorrow");
    expect(upcomingHeroReturn(state([late, past]))).toBeUndefined();
    expect(upcomingHeroReturn(state([today], tomorrow, ["movements.returns"]))).toBeUndefined();
  });

  it("signale le retard en rouge via son état et conserve le véhicule et sa plaque", () => {
    const late = row("late", "2026-12-30T10:00:00Z", -1);
    const html = renderToStaticMarkup(createElement(MobileHeroReturn, { row: late, now, lang: "fr", onOpen: () => {} }));
    expect(html).toContain('data-late="true"');
    expect(html).toContain("Retour en retard");
    expect(html).toContain("Dacia Sandero");
    expect(html).toContain("12345");
  });
});
