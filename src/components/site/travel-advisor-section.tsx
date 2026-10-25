import { Fragment } from "react";
import Link from "next/link";
import { getBrandEmblem } from "@/components/site/brand-emblem";
import {
  TravelAdvisorAccordion,
  type AdvisorAccordionItem,
  type AdvisorRecommendedVehicle,
} from "@/components/site/travel-advisor-accordion";
import { formatMAD } from "@/lib/format";
import { localizedPath } from "@/lib/i18n-routing";
import { dictionaries, type Locale } from "@/lib/messages";
import type { PublicVehicle } from "@/lib/types";
import { vehicleSlug } from "@/lib/utils";

type IntentId = AdvisorAccordionItem["id"];

function normalizeCategory(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function scoreVehicleForIntent(v: PublicVehicle, intentId: IntentId): number {
  const cat = normalizeCategory(v.category.name);
  const isAuto = v.transmission.toLowerCase().includes("auto");
  const price = v.category.basePriceDay;

  switch (intentId) {
    case "arrival":
      return (
        (cat.includes("berline") ? 10 : cat.includes("suv") ? 6 : cat.includes("premium") ? 5 : 1) +
        (isAuto ? 3 : 0) -
        price / 1000
      );
    case "discover":
      return (
        (cat.includes("econom") ? 10 : cat.includes("citadin") ? 9 : 1) +
        Math.max(0, 5 - price / 120)
      );
    case "escapade":
      return (
        (cat.includes("citadin") ? 10 : cat.includes("berline") ? 7 : cat.includes("econom") ? 6 : 2) +
        (v.seats >= 4 ? 2 : 0)
      );
    case "roadtrip":
      return (
        (cat.includes("suv") ? 12 : cat.includes("berline") ? 6 : cat.includes("premium") ? 5 : 1) +
        (v.seats >= 5 ? 3 : 0) +
        (isAuto ? 2 : 0)
      );
  }
}

function pickRecommendedVehicles(
  vehicles: PublicVehicle[],
  locale: Locale,
): Record<IntentId, AdvisorRecommendedVehicle | null> {
  const t = dictionaries[locale];
  const available = vehicles.filter((v) => v.status === "available");
  const pool = available.length > 0 ? available : vehicles;
  const usedIds = new Set<string>();
  const intentOrder: IntentId[] = ["arrival", "discover", "escapade", "roadtrip"];
  const result = {} as Record<IntentId, AdvisorRecommendedVehicle | null>;

  for (const intentId of intentOrder) {
    if (pool.length === 0) {
      result[intentId] = null;
      continue;
    }

    const candidates = pool.filter((v) => !usedIds.has(v.id));
    const source = candidates.length > 0 ? candidates : pool;
    const sorted = [...source].sort(
      (a, b) =>
        scoreVehicleForIntent(b, intentId) - scoreVehicleForIntent(a, intentId) ||
        a.category.basePriceDay - b.category.basePriceDay,
    );
    const chosen = sorted[0];
    usedIds.add(chosen.id);

    const slug = vehicleSlug(chosen);
    const detailPath = slug
      ? `/vehicules/${slug}`
      : `/vehicules?categorie=${encodeURIComponent(chosen.category.name)}`;

    result[intentId] = {
      id: chosen.id,
      brand: chosen.brand,
      model: chosen.model,
      color: chosen.color,
      imageUrl: chosen.imageUrl,
      categoryName: chosen.category.name,
      name: `${chosen.brand} ${chosen.model}`,
      priceLine: `${t.common.fromShort} ${formatMAD(chosen.category.basePriceDay, locale)} ${t.home.fleetCardPerDay}`,
      href: localizedPath(detailPath, locale),
    };
  }

  return result;
}

function extractBrandNames(vehicles: PublicVehicle[]): string[] {
  const byKey = new Map<string, { label: string; count: number }>();
  for (const v of vehicles) {
    const raw = v.brand?.trim();
    if (!raw) continue;
    const resolved = getBrandEmblem(raw);
    const key = resolved ? resolved.key : raw.toLowerCase();
    const label = resolved ? resolved.label : raw;
    const existing = byKey.get(key);
    if (existing) existing.count += 1;
    else byKey.set(key, { label, count: 1 });
  }
  return [...byKey.values()]
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
    .map((entry) => entry.label);
}

export function TravelAdvisorSection({
  locale = "fr",
  vehicles = [],
}: {
  locale?: Locale;
  vehicles?: PublicVehicle[];
}) {
  const t = dictionaries[locale];
  const recommended = pickRecommendedVehicles(vehicles, locale);
  const brandNames = extractBrandNames(vehicles);

  const items: AdvisorAccordionItem[] = t.travelAdvisor.advisorRows.map((row) => ({
    id: row.id,
    title: row.title,
    carType: row.carType,
    criteria: row.criteria,
    vehicle: recommended[row.id],
  }));

  return (
    <section
      id="voyage"
      aria-labelledby="travel-advisor-title"
      data-surface="light"
      className="group/advisor bg-background py-14 text-ink sm:py-20"
    >
      <div className="mx-auto max-w-2xl px-4 sm:px-6">
        {/* 1. Titre sur 2 lignes tout en noir (sans eyebrow) + sous-titre court */}
        <header className="text-start motion-safe:transition-[opacity,transform] motion-safe:duration-500 motion-safe:ease-out group-data-[pending=true]/advisor:motion-safe:translate-y-3 group-data-[pending=true]/advisor:motion-safe:opacity-0 motion-reduce:translate-y-0 motion-reduce:opacity-100 motion-reduce:transition-none">
          <h2
            id="travel-advisor-title"
            className="font-heading text-[clamp(1.375rem,5.7vw,2.25rem)] font-semibold leading-[1.08] text-ink"
          >
            <span className="block">{t.travelAdvisor.titleMain}</span>
            <span className="block">{t.travelAdvisor.titleAccent}</span>
          </h2>
          <p className="mt-2 max-w-[42ch] text-sm leading-snug text-muted-on-light">
            {t.travelAdvisor.desc}
          </p>
        </header>

        {/* 2 & 3. Liste accordéon de 4 lignes (1re ouverte par défaut) */}
        <div className="mt-6 motion-safe:transition-[opacity,transform] motion-safe:delay-75 motion-safe:duration-500 motion-safe:ease-out group-data-[pending=true]/advisor:motion-safe:translate-y-3 group-data-[pending=true]/advisor:motion-safe:opacity-0 motion-reduce:translate-y-0 motion-reduce:opacity-100 motion-reduce:transition-none">
          <TravelAdvisorAccordion
            items={items}
            seeVehicleLabel={t.travelAdvisor.seeVehicle}
          />
        </div>

        {/* 4. Bouton noir arrondi « Voir toute la flotte » */}
        <div className="mt-6 motion-safe:transition-[opacity,transform] motion-safe:delay-150 motion-safe:duration-500 motion-safe:ease-out group-data-[pending=true]/advisor:motion-safe:translate-y-3 group-data-[pending=true]/advisor:motion-safe:opacity-0 motion-reduce:translate-y-0 motion-reduce:opacity-100 motion-reduce:transition-none">
          <Link
            href={localizedPath("/vehicules", locale)}
            className="inline-flex min-h-12 w-full items-center justify-center rounded-full bg-ink px-6 py-3 text-[0.9375rem] font-medium text-white transition-colors hover:bg-ink-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          >
            {t.travelAdvisor.viewAllFleet}
          </Link>
        </div>

        {/* 5. Marques : une ligne en police condensée séparée par des points rouges + mention courte */}
        {brandNames.length > 0 ? (
          <div className="mt-8 border-t border-ink/10 pt-5 text-start motion-safe:transition-[opacity,transform] motion-safe:delay-200 motion-safe:duration-500 motion-safe:ease-out group-data-[pending=true]/advisor:motion-safe:translate-y-3 group-data-[pending=true]/advisor:motion-safe:opacity-0 motion-reduce:translate-y-0 motion-reduce:opacity-100 motion-reduce:transition-none">
            <p
              aria-label={t.atouts.brands.label}
              className="flex flex-wrap items-center gap-x-2 gap-y-1 font-heading text-sm font-medium leading-snug text-ink sm:flex-nowrap sm:text-[0.9375rem]"
            >
              {brandNames.map((brand, index) => (
                <Fragment key={brand}>
                  {index > 0 ? (
                    <span
                      className="size-1.5 shrink-0 rounded-full bg-brand-red"
                      aria-hidden="true"
                    />
                  ) : null}
                  <span className="shrink-0 whitespace-nowrap">{brand}</span>
                </Fragment>
              ))}
            </p>
            <p className="mt-1.5 truncate whitespace-nowrap text-[0.6875rem] leading-tight text-muted-on-light">
              {t.travelAdvisor.brandsShortNote}
            </p>
          </div>
        ) : null}
      </div>
    </section>
  );
}
