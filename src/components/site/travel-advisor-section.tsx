import Link from "next/link";
import { getBrandEmblem } from "@/components/site/brand-emblem";
import {
  TravelAdvisorAccordion,
  type AdvisorAccordionItem,
  type AdvisorRecommendedVehicle,
} from "@/components/site/travel-advisor-accordion";
import { SectionHeading } from "@/components/ui/section-heading";
import { formatMAD } from "@/lib/format";
import { localizedPath } from "@/lib/i18n-routing";
import { dictionaries, type Locale } from "@/lib/messages";
import type { PublicVehicle } from "@/lib/types";
import { isVehicleBookable } from "@/lib/vehicle-status";
import { cn, vehicleSlug } from "@/lib/utils";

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
  const pool = vehicles.filter((vehicle) => isVehicleBookable(vehicle.status));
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

export function TravelAdvisorSection({
  locale = "fr",
  vehicles = [],
}: {
  locale?: Locale;
  vehicles?: PublicVehicle[];
}) {
  const t = dictionaries[locale];
  if (!vehicles.some((vehicle) => isVehicleBookable(vehicle.status))) return null;
  const recommended = pickRecommendedVehicles(vehicles, locale);
  const [titleLine1, ...restTitleLines] = t.travelAdvisor.titleMain
    .split(/(?<=\.)\s+/)
    .filter(Boolean);
  const titleLine2 = restTitleLines.join(" ");

  const items: AdvisorAccordionItem[] = t.travelAdvisor.advisorRows.map((row) => ({
    id: row.id,
    title: row.title,
    carType: row.carType,
    criteria: row.criteria,
    vehicle: recommended[row.id],
  }));
  const fleetBrands = [...new Set(vehicles.map((vehicle) => vehicle.brand.trim()).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, locale, { sensitivity: "base" }));

  return (
    <section
      id="voyage"
      aria-labelledby="travel-advisor-title"
      data-surface="light"
      className="group/advisor bg-background py-14 text-ink sm:py-20"
    >
      <div className="mx-auto max-w-2xl px-4 sm:px-6">
        {/* 1. En-tête de section partagé (SectionHeading) */}
        <div className="motion-safe:transition-[opacity,transform] motion-safe:duration-500 motion-safe:ease-out group-data-[pending=true]/advisor:motion-safe:translate-y-3 group-data-[pending=true]/advisor:motion-safe:opacity-0 motion-reduce:translate-y-0 motion-reduce:opacity-100 motion-reduce:transition-none">
          <SectionHeading
            id="travel-advisor-title"
            eyebrow={t.travelAdvisor.eyebrow}
            title={
              <>
                <span className="block">{titleLine1}</span>
                {titleLine2 ? (
                  <>
                    {" "}
                    <span className="block">{titleLine2}</span>
                  </>
                ) : null}
              </>
            }
            description={t.travelAdvisor.titleAccent}
          />
        </div>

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

        {/* Brand names are sourced from the same live fleet as the recommendations. */}
        {fleetBrands.length > 0 ? (
          <div className="mt-8 border-t border-ink/10 pt-5 text-start motion-safe:transition-[opacity,transform] motion-safe:delay-200 motion-safe:duration-500 motion-safe:ease-out group-data-[pending=true]/advisor:motion-safe:translate-y-3 group-data-[pending=true]/advisor:motion-safe:opacity-0 motion-reduce:translate-y-0 motion-reduce:opacity-100 motion-reduce:transition-none">
            <div className="voyage-marquee overflow-hidden">
              <div className="voyage-marquee__track flex w-max motion-safe:animate-marquee motion-reduce:w-full">
                {[0, 1].map((copy) => (
                  <ul
                    key={copy}
                    aria-label={copy === 0 ? t.atouts.brands.label : undefined}
                    aria-hidden={copy === 1 ? "true" : undefined}
                    className={cn(
                      "m-0 flex list-none items-center gap-x-4 gap-y-2.5 p-0 motion-safe:pe-4",
                      copy === 0 ? "motion-reduce:flex-wrap" : "motion-reduce:hidden",
                    )}
                  >
                    {fleetBrands.map((brand, index) => {
                      const resolved = getBrandEmblem(brand);
                      const Emblem = resolved?.Emblem;
                      const label = resolved?.label ?? brand;
                      const isLast = index === fleetBrands.length - 1;

                      return (
                        <li
                          key={`${copy}-${brand}`}
                          className="inline-flex shrink-0 items-center gap-x-4"
                        >
                          <span className="inline-flex items-center gap-2 whitespace-nowrap">
                            {Emblem ? (
                              <Emblem className="size-[1.125rem] shrink-0 text-ink/70" />
                            ) : null}
                            <span className="font-heading text-base font-medium leading-none text-ink">
                              {label}
                            </span>
                          </span>
                          {isLast ? null : (
                            <span className="size-1.5 shrink-0 rounded-full bg-brand-red" aria-hidden="true" />
                          )}
                        </li>
                      );
                    })}
                  </ul>
                ))}
              </div>
            </div>
            <p className="mt-2 truncate whitespace-nowrap text-[0.6875rem] leading-tight text-muted-on-light">
              {t.travelAdvisor.brandsShortNote}
            </p>
          </div>
        ) : null}
      </div>
    </section>
  );
}
