"use client";

import { useI18n } from "@/components/site/i18n-provider";
import { PageBand } from "@/components/site/page-band";
import { specLabels } from "@/components/site/vehicle-card";

type Page = "fleet" | "booking" | "detail" | "contact" | "about" | "services" | "faq";

/**
 * En-tête client des pages dynamiques — mêmes libellés i18n, nouveau rendu.
 */
export function ClientPageHeader({
  page,
  title,
  description,
  eyebrow,
  vehicle,
  compact = false,
}: {
  page: Page;
  title?: string;
  description?: string;
  eyebrow?: string;
  /** Bandeau resserré (paddings verticaux réduits) — page « La flotte ». */
  compact?: boolean;
  /** Fiche véhicule : « catégorie · année · boîte », traduit dans la langue active. */
  vehicle?: { categoryName: string; year: number; transmission: string };
}) {
  const { t, locale } = useI18n();
  let e = eyebrow ?? "";
  let ti = title ?? "";
  let de = description ?? "";
  if (page === "fleet") {
    e = t.fleet.eyebrow;
    ti = t.fleet.title;
    de = t.fleet.desc;
  } else if (page === "booking") {
    e = t.booking.eyebrow;
    ti = t.booking.title;
    de = t.booking.subt;
  } else if (page === "detail") {
    e = t.vehicleDetail.vehicleOf;
    ti = title ?? "";
    if (vehicle) {
      const labels = specLabels(locale);
      de = `${labels.category(vehicle.categoryName)} · ${vehicle.year} · ${labels.trans(vehicle.transmission)}`;
    } else {
      de = description ?? "";
    }
  } else if (page === "contact") {
    e = t.contact.eyebrow;
    ti = t.contact.title;
    de = t.contact.desc;
  } else if (page === "faq") {
    e = t.faq.eyebrow;
    ti = t.faq.title;
    de = t.faq.desc;
  }

  return (
    <PageBand
      eyebrow={e}
      title={ti}
      description={de}
      className={compact ? "page-band--compact" : undefined}
    />
  );
}
