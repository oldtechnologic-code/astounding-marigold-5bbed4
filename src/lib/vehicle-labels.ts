import { dictionaries, fill, type Locale } from "@/lib/messages";

/* Module partagé (serveur + client) : aucun « use client », pour que les
   pages serveur puissent composer leurs métadonnées dans la langue voulue. */

/**
 * Libellés des données véhicule dans la langue active (dictionnaire) :
 * carburant, boîte, places, catégorie et couleur. En français, les libellés
 * sont identiques à FUEL_LABEL / TRANS_LABEL (vehicle-card.tsx) ; catégorie
 * et couleur restent la valeur saisie en base. Valeur inconnue : repli sur
 * la valeur d'origine.
 */
export function specLabels(locale: Locale) {
  const d = dictionaries[locale];
  return {
    fuel: (value: string) => d.travelAdvisor.fuelLabels[value] ?? value,
    trans: (value: string) =>
      value === "automatique" ? d.fleet.automatic : value === "manuelle" ? d.fleet.manual : value,
    seats: (count: number) => `${count} ${d.travelAdvisor.seatsLabel}`,
    category: (name: string) => (locale === "fr" ? name : d.vehicleData.categories[name.trim()] ?? name),
    color: (value: string | null | undefined) => {
      if (!value || locale === "fr") return value;
      return d.vehicleData.colors[value.trim().toLocaleLowerCase("fr")] ?? value;
    },
    lang: locale,
  };
}

/** Texte alternatif par défaut d'une photo de véhicule, dans la langue active. */
export function vehicleAlt(vehicle: { brand: string; model: string; category: { name: string } }, locale: Locale): string {
  return fill(dictionaries[locale].a11y.vehicleAlt, {
    name: `${vehicle.brand} ${vehicle.model}`,
    category: specLabels(locale).category(vehicle.category.name),
  });
}
