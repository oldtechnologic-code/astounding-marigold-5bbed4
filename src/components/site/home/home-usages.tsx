import { ArrowRight } from "lucide-react";
import { homeExtra } from "@/data/home-extra";
import { TrackedLink } from "@/components/site/tracked-link";
import { SafeFleetImage } from "@/components/site/home/safe-fleet-image";
import { localizedPath } from "@/lib/i18n-routing";
import { primaryPhoto } from "@/lib/vehicle-photos";
import { specLabels } from "@/lib/vehicle-labels";
import { isVehicleBookable } from "@/lib/vehicle-status";
import type { Locale } from "@/lib/messages";
import type { PublicVehicle } from "@/lib/types";

/**
 * NOS VÉHICULES PAR USAGE — SECTIONS RESTAURÉE
 * ------------------------------------------------------------
 * Trois entrées vers la flotte filtrée : la famille, les affaires, le
 * plaisir. Les liens sont ceux d'avant la refonte (catégorie dans
 * l'URL de /vehicules) ; seuls les visuels changent.
 *
 * Aucune photo de personne, aucune banque d'images : quand la catégorie
 * contient un véhicule dont la photo existe (véhicule ou modèle), on
 * l'utilise ; sinon la carte est typographique — fond encre, filet
 * doré, nom de la catégorie et nombre réel de voitures.
 */
export function HomeUsages({
  vehicles,
  locale,
}: {
  vehicles: PublicVehicle[];
  locale: Locale;
}) {
  const copy = homeExtra[locale].usages;
  const labels = specLabels(locale);

  const cards = copy.cards.map((card) => {
    const inCategory = vehicles.filter(
      (vehicle) =>
        isVehicleBookable(vehicle.status) &&
        vehicle.category?.name?.trim().toLowerCase() === card.category.toLowerCase(),
    );
    const withPhoto = inCategory
      .map((vehicle) => ({ vehicle, photo: primaryPhoto(vehicle) }))
      .find((entry) => entry.photo);
    return {
      ...card,
      photo: withPhoto?.photo
        ? {
            url: withPhoto.photo.url,
            width: withPhoto.photo.width ?? null,
            height: withPhoto.photo.height ?? null,
          }
        : null,
      name: withPhoto ? `${withPhoto.vehicle.brand} ${withPhoto.vehicle.model}` : null,
      count: inCategory.length,
      href: localizedPath(card.href, locale),
    };
  });

  return (
    <section className="hm-usages" aria-labelledby="home-usages-title">
      <div className="hm-usages__inner">
        <div className="hm-head">
          <p className="hm-head__label">{copy.label}</p>
          <h2 id="home-usages-title" className="hm-head__title">
            {copy.title}
          </h2>
          <p className="hm-head__desc">{copy.desc}</p>
        </div>

        <ul className="hm-usages__list">
          {cards.map((card, index) => (
            <li key={card.key} className="hm-usages__item">
              <TrackedLink
                href={card.href}
                action={`usage_${card.key}`}
                placement="selection"
                extra={card.category}
                className={`hm-usage${card.photo ? "" : " hm-usage--text"}`}
              >
                {card.photo ? (
                  <span className="hm-usage__media">
                    <SafeFleetImage
                      src={card.photo.url}
                      width={card.photo.width}
                      height={card.photo.height}
                      alt=""
                      sizes="(min-width: 1024px) 30vw, (min-width: 640px) 46vw, 92vw"
                      eager={index === 0}
                      className="hm-usage__img"
                      watermark={card.name ?? card.title}
                      context={`usage ${card.key}`}
                    />
                    <span className="hm-usage__veil" aria-hidden="true" />
                  </span>
                ) : (
                  <SafeFleetImage
                    src={null}
                    alt=""
                    sizes="(min-width: 1024px) 30vw, (min-width: 640px) 46vw, 92vw"
                    watermark={card.title}
                    context={`usage ${card.key}`}
                  />
                )}

                <span className="hm-usage__body">
                  <span className="hm-usage__index" aria-hidden="true">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <span className="hm-usage__title">{card.title}</span>
                  <span className="hm-usage__text">{card.text}</span>
                  <span className="hm-usage__foot">
                    <span className="hm-usage__cat">
                      {labels.category(card.category)}
                      {card.count > 0 ? ` · ${card.count}` : ""}
                    </span>
                    <span className="hm-usage__cta">
                      {card.cta}
                      <ArrowRight className="rtl-flip" size={15} aria-hidden="true" />
                    </span>
                  </span>
                </span>
              </TrackedLink>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
