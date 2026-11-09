import type { CSSProperties } from "react";
import Link from "next/link";
import { getBrandEmblem } from "@/components/site/brand-emblem";
import {
  VoyageSelector,
  type AdvisorRecommendedVehicle,
  type VoyageSelectorItem,
} from "@/components/site/voyage-selector";
import { formatMAD } from "@/lib/format";
import { localizedPath } from "@/lib/i18n-routing";
import { dictionaries, type Locale } from "@/lib/messages";
import type { PublicVehicle } from "@/lib/types";
import { cn, vehicleSlug } from "@/lib/utils";

type IntentId = VoyageSelectorItem["id"];

const MARQUEE_BRANDS = [
  "Peugeot",
  "Volkswagen",
  "BMW",
  "Hyundai",
  "Kia",
  "Mercedes-Benz",
  "Opel",
  "SEAT",
] as const;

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

/**
 * « Une voiture. Une destination. » — deuxième ligne du titre.
 * Le dernier mot (le premier en arabe) est mis en rouge italique,
 * exactement comme l'accent du hero. La ponctuation finale reste
 * hors de l'accent.
 */
function splitTitleAccent(line: string, rtl: boolean) {
  const match = line.match(/^(.*?)([.!?…]+)$/u);
  const core = (match ? match[1] : line).trim();
  const punctuation = match ? match[2] : "";
  const words = core.split(/\s+/).filter(Boolean);

  if (words.length < 2) {
    return { before: "", accent: core, after: "", punctuation };
  }

  const accentIndex = rtl ? 0 : words.length - 1;
  return {
    before: words.slice(0, accentIndex).join(" "),
    accent: words[accentIndex],
    after: words.slice(accentIndex + 1).join(" "),
    punctuation,
  };
}

export function TravelAdvisorSection({
  locale = "fr",
  vehicles = [],
}: {
  locale?: Locale;
  vehicles?: PublicVehicle[];
}) {
  const t = dictionaries[locale];
  const isRtl = locale === "ar";
  const recommended = pickRecommendedVehicles(vehicles, locale);

  const titleLines = t.travelAdvisor.titleMain
    .split(/(?<=\.)\s+/)
    .map((line) => line.trim())
    .filter(Boolean);
  const [firstLine, ...restLines] = titleLines;
  const secondLine = restLines.join(" ");
  const accent = secondLine ? splitTitleAccent(secondLine, isRtl) : null;

  const items: VoyageSelectorItem[] = t.travelAdvisor.advisorRows.map((row) => ({
    id: row.id,
    title: row.title,
    benefit: row.benefit,
    vehicle: recommended[row.id],
  }));

  return (
    <section
      id="voyage"
      aria-labelledby="travel-advisor-title"
      data-surface="warm"
      className="voyage-section"
    >
      <div className="voyage-shell">
        {/* 1. En-tête éditorial : étiquette, titre sur deux lignes avec un
            mot accentué, promesse concrète (faits déjà publiés sur le site). */}
        <header className="voyage-head voyage-reveal">
          <p className="voyage-eyebrow">{t.travelAdvisor.eyebrow}</p>
          <h2 id="travel-advisor-title" className="voyage-title">
            <span className="voyage-title__line">{firstLine}</span>
            {accent ? (
              <span className="voyage-title__line">
                {accent.before ? `${accent.before} ` : null}
                <em className="voyage-title__accent">{accent.accent}</em>
                {accent.after ? ` ${accent.after}` : null}
                {accent.punctuation}
              </span>
            ) : null}
          </h2>
          <p className="voyage-promise">{t.travelAdvisor.promise}</p>
        </header>

        {/* 2. Sélecteur : cartes en carrousel (téléphone/tablette) ou liste
            éditoriale + grande image (desktop). Même véhicule, même lien. */}
        <div
          className="voyage-reveal"
          style={{ "--vy-delay": "80ms" } as CSSProperties}
        >
          <VoyageSelector
            items={items}
            seeVehicle={t.travelAdvisor.seeVehicle}
            listLabel={t.travelAdvisor.eyebrow}
          />
        </div>

        {/* 3. Action unique de la section. */}
        <div
          className="voyage-action voyage-reveal"
          style={{ "--vy-delay": "160ms" } as CSSProperties}
        >
          <Link href={localizedPath("/vehicules", locale)} className="voyage-cta">
            {t.travelAdvisor.viewAllFleet}
          </Link>
        </div>

        {/* 4. Bandeau des marques : monochrome, filets verticaux, marquee lent
            (statique et centré sous `prefers-reduced-motion`). */}
        <div
          className="voyage-brands voyage-reveal"
          style={{ "--vy-delay": "220ms" } as CSSProperties}
        >
          <div className="voyage-brands__viewport">
            <div className="voyage-brands__track">
              {[0, 1].map((copy) => (
                <ul
                  key={copy}
                  className="voyage-brands__row"
                  aria-label={copy === 0 ? t.atouts.brands.label : undefined}
                  aria-hidden={copy === 1 ? "true" : undefined}
                >
                  {MARQUEE_BRANDS.map((brand, index) => {
                    const resolved = getBrandEmblem(brand);
                    const Emblem = resolved?.Emblem;
                    const label = resolved?.label ?? brand;
                    const isLast = index === MARQUEE_BRANDS.length - 1;

                    return (
                      <li key={`${copy}-${brand}`} className="voyage-brands__item">
                        <span className="voyage-brands__badge">
                          {Emblem ? (
                            <Emblem className="voyage-brands__logo" aria-hidden="true" />
                          ) : null}
                          <span className="voyage-brands__name">{label}</span>
                        </span>
                        <span
                          className={cn(
                            "voyage-brands__sep",
                            isLast && "voyage-brands__sep--last",
                          )}
                          aria-hidden="true"
                        />
                      </li>
                    );
                  })}
                </ul>
              ))}
            </div>
          </div>
          <p className="voyage-brands__note">{t.travelAdvisor.brandsShortNote}</p>
        </div>
      </div>
    </section>
  );
}
