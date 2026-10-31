import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CalendarCheck,
  MapPin,
  Phone,
} from "lucide-react";
import atoutsPhoto from "@public/images/atouts-flotte-4-voitures-1200.webp";
import { GoogleMapEmbed } from "@/components/site/google-map-embed";
import { WhatsAppGlyph } from "@/components/site/whatsapp-glyph";
import { TrackedAnchor, TrackedLink } from "@/components/site/tracked-link";
import { REVIEW_PROFILES } from "@/lib/reviews";
import { dictionaries, type Locale } from "@/lib/messages";
import { localizedPath } from "@/lib/i18n-routing";
import { configuredTelNumber, configuredWhatsAppDigits } from "@/lib/contact-links";
import { formatMAD } from "@/lib/format";
import { modelPhoto } from "@/lib/model-photo";
import { specLabels } from "@/lib/vehicle-labels";
import { vehicleSlug } from "@/lib/utils";
import { isVehicleBookable } from "@/lib/vehicle-status";
import type { Agency, PublicVehicle } from "@/lib/types";
import "@/app/home-refonte.css";

/**
 * ACCUEIL — SECTIONS DE COMPOSITION (identité 2026)
 * ------------------------------------------------------------
 * Chaque section a son format, aucun n'est répété :
 *   ToolsRow      quatre actions utiles, une ligne, séparateurs fins
 *   HomeSelection grille éditoriale aux formats alternés (photos réelles)
 *   HomeWhy       une grande photo de flotte + trois faits vérifiables
 *   HomeSteps     le parcours de réservation réel, numérotation éditoriale
 *   HomeReviews   masquée tant qu'aucun profil d'avis n'est vérifié
 *   HomeAgency    coordonnées réelles + carte de l'agence
 *
 * Aucun prix, aucun avis, aucun chiffre n'est écrit à la main : tout vient
 * des véhicules reçus ou des données de l'agence.
 */

function useContact(agency?: Agency | null) {
  const phone =
    agency?.phone?.trim() || process.env.NEXT_PUBLIC_CONTACT_PHONE?.trim() || "";
  const digits = configuredWhatsAppDigits(
    process.env.NEXT_PUBLIC_WHATSAPP?.trim() || phone,
  );
  const tel = configuredTelNumber(phone);
  return {
    phone,
    phoneHref: tel ? `tel:${tel}` : null,
    waHref: digits ? `https://wa.me/${digits}` : null,
    address: agency?.address?.trim()
      ? [agency.address.trim(), agency.city?.trim()].filter(Boolean).join(", ")
      : "",
    email: agency?.email?.trim() || "",
  };
}

/* ============================================================
   1. RANGÉE D'OUTILS — Réserver · WhatsApp · Appeler · Notre agence
   ============================================================ */
export function ToolsRow({
  agency,
  locale,
}: {
  agency?: Agency | null;
  locale: Locale;
}) {
  const t = dictionaries[locale];
  const { phoneHref, waHref } = useContact(agency);

  const items = [
    {
      key: "book",
      href: localizedPath("/vehicules", locale),
      label: t.chrome.tools.book,
      meta: t.chrome.tools.bookMeta,
      icon: <CalendarCheck size={17} strokeWidth={1.7} aria-hidden="true" />,
      primary: true,
      external: false,
    },
    ...(waHref
      ? [
          {
            key: "wa",
            href: `${waHref}?text=${encodeURIComponent(t.common.whatsappMsg)}`,
            label: t.chrome.tools.whatsapp,
            meta: t.chrome.tools.whatsappMeta,
            icon: <WhatsAppGlyph className="size-[17px]" />,
            primary: false,
            external: true,
          },
        ]
      : []),
    ...(phoneHref
      ? [
          {
            key: "call",
            href: phoneHref,
            label: t.chrome.tools.call,
            meta: t.chrome.tools.callMeta,
            icon: <Phone size={17} strokeWidth={1.7} aria-hidden="true" />,
            primary: false,
            external: false,
          },
        ]
      : []),
    {
      key: "agency",
      href: localizedPath("/contact", locale),
      label: t.chrome.tools.agency,
      meta: t.chrome.tools.agencyMeta,
      icon: <MapPin size={17} strokeWidth={1.7} aria-hidden="true" />,
      primary: false,
      external: false,
    },
  ];

  return (
    <div className="hm-tools">
      <nav className="hm-tools__inner" aria-label={t.chrome.tools.label}>
        {items.map((item) => (
          <TrackedLink
            key={item.key}
            href={item.href}
            action={item.key}
            placement="tools"
            extra={item.href}
            className={`hm-tools__item${item.primary ? " hm-tools__item--primary" : ""}`}
            {...(item.external
              ? { target: "_blank", rel: "noopener noreferrer" }
              : {})}
          >
            <span className="hm-tools__icon">{item.icon}</span>
            <span className="hm-tools__text">
              <span className="hm-tools__label">{item.label}</span>
              <span className="hm-tools__meta">{item.meta}</span>
            </span>
            <ArrowRight
              className="hm-tools__chevron rtl-flip"
              size={16}
              aria-hidden="true"
            />
          </TrackedLink>
        ))}
      </nav>
    </div>
  );
}

/* ============================================================
   2. SÉLECTION ÉDITORIALE
   ============================================================ */
type TileVehicle = {
  vehicle: PublicVehicle;
  photo: StaticImageData | null;
};

/**
 * Quatre tuiles photo au maximum, une par catégorie, dans l'ordre des
 * tarifs décroissants. Seuls les véhicules dont une photo existe sont
 * retenus : une grille éditoriale sans images ne porte rien. La quatrième
 * case, si les photos manquent, devient une tuile de renvoi vers la flotte
 * complète (effectif réel, aucun visuel inventé).
 */
function pickSelection(vehicles: PublicVehicle[]): TileVehicle[] {
  const available = vehicles.filter((vehicle) => isVehicleBookable(vehicle.status));

  const byCategory = new Map<string, TileVehicle[]>();
  for (const vehicle of available) {
    const key = vehicle.category.name;
    const list = byCategory.get(key) ?? [];
    list.push({ vehicle, photo: modelPhoto(vehicle) });
    byCategory.set(key, list);
  }

  // Un représentant par catégorie : le premier avec photo, sinon le premier.
  const representatives: TileVehicle[] = [];
  for (const list of byCategory.values()) {
    const withPhoto = list.find((entry) => entry.photo);
    representatives.push(withPhoto ?? list[0]);
  }

  representatives.sort((a, b) => b.vehicle.category.basePriceDay - a.vehicle.category.basePriceDay);

  return representatives.filter((entry) => entry.photo).slice(0, 4);
}

export function HomeSelection({
  vehicles,
  locale,
}: {
  vehicles: PublicVehicle[];
  locale: Locale;
}) {
  const t = dictionaries[locale];
  const picks = pickSelection(vehicles);
  if (picks.length === 0) return null;

  const shownIds = new Set(picks.map((entry) => entry.vehicle.id));
  const othersCount = vehicles.filter(
    (vehicle) => !shownIds.has(vehicle.id) && isVehicleBookable(vehicle.status),
  ).length;

  return (
    <section className="hm-selection" aria-labelledby="home-selection-title">
      <div className="hm-selection__inner">
        <div className="hm-selection__top">
          <div className="hm-head">
            <p className="hm-head__label">{t.chrome.selection.label}</p>
            <h2 id="home-selection-title" className="hm-head__title">
              {t.chrome.selection.title}
            </h2>
            <p className="hm-head__desc">{t.chrome.selection.desc}</p>
          </div>
          <TrackedLink
            href={localizedPath("/vehicules", locale)}
            action="fleet_all"
            placement="selection"
            className="hm-link"
          >
            {t.chrome.selection.cta}
            <ArrowRight className="rtl-flip" size={16} aria-hidden="true" />
          </TrackedLink>
        </div>

        <div className="hm-grid">
          {picks.map(({ vehicle, photo }) => {
            const name = `${vehicle.brand} ${vehicle.model}`;
            const labels = specLabels(locale);
            const meta = [
              labels.category(vehicle.category.name),
              String(vehicle.year),
              labels.fuel(vehicle.fuelType),
            ]
              .filter(Boolean)
              .join(" · ");

            const body = (
              <>
                {photo ? (
                  <span className="hm-tile__media">
                    <Image
                      src={photo}
                      alt=""
                      sizes="(min-width: 1024px) 46vw, (min-width: 640px) 46vw, 92vw"
                      placeholder="blur"
                      className="hm-tile__img"
                    />
                    <span className="hm-tile__veil" aria-hidden="true" />
                  </span>
                ) : null}
                <span className="hm-tile__body">
                  <span className="hm-tile__text">
                    <span className="hm-tile__meta">{meta}</span>
                    <span className="hm-tile__name" dir="auto">
                      {name}
                    </span>
                    <span className="hm-tile__price">
                      {t.common.fromShort}{" "}
                      <strong>{formatMAD(vehicle.category.basePriceDay, locale)}</strong>{" "}
                      {t.common.perDay}
                    </span>
                  </span>
                  <span className="hm-tile__go">
                    <ArrowUpRight size={17} strokeWidth={1.8} aria-hidden="true" />
                  </span>
                </span>
              </>
            );

            return (
              <TrackedLink
                key={vehicle.id}
                href={localizedPath(`/vehicules/${vehicleSlug(vehicle)}`, locale)}
                action="vehicle"
                placement="selection"
                extra={vehicle.category.basePriceDay}
                className={`hm-tile${photo ? "" : " hm-tile--text"}`}
                aria-label={`${name} — ${t.common.seeDetails}`}
              >
                {body}
              </TrackedLink>
            );
          })}

          {picks.length < 4 ? (
            <TrackedLink
              href={localizedPath("/vehicules", locale)}
              action="fleet_all"
              placement="selection"
              className="hm-tile hm-tile--text hm-tile--more"
              aria-label={t.chrome.selection.moreCta}
            >
              <span className="hm-tile__body">
                <span className="hm-tile__text">
                  <span className="hm-tile__meta">{t.chrome.selection.moreLabel}</span>
                  <span className="hm-tile__name">
                    {t.chrome.selection.moreCount.replace("{n}", String(othersCount))}
                  </span>
                  <span className="hm-tile__price">{t.chrome.selection.moreCta}</span>
                </span>
                <span className="hm-tile__go">
                  <ArrowUpRight size={17} strokeWidth={1.8} aria-hidden="true" />
                </span>
              </span>
            </TrackedLink>
          ) : null}
        </div>

        <p className="hm-footnote">{t.chrome.selection.note}</p>
      </div>
    </section>
  );
}

/* ============================================================
   3. POURQUOI NOUS — une photo, trois faits
   ============================================================ */
export function HomeWhySection({ locale }: { locale: Locale }) {
  const t = dictionaries[locale];

  return (
    <section className="hm-why" aria-labelledby="home-why-title">
      <div className="hm-why__inner">
        <div className="hm-head">
          <p className="hm-head__label">{t.chrome.why.label}</p>
          <h2 id="home-why-title" className="hm-head__title">
            {t.chrome.why.title}
          </h2>
        </div>

        <div className="hm-why__grid">
          <figure className="hm-why__figure">
            <Image
              src={atoutsPhoto}
              alt={t.chrome.why.photoAlt}
              sizes="(min-width: 900px) 58vw, 92vw"
              placeholder="blur"
              className="hm-why__img"
            />
            <figcaption className="hm-why__caption">
              {t.chrome.why.photoCaption}
            </figcaption>
          </figure>

          <dl className="hm-facts">
            {t.chrome.why.facts.map((fact) => (
              <div key={fact.title} className="hm-facts__item">
                <dt className="hm-facts__term">{fact.title}</dt>
                <dd className="hm-facts__desc">{fact.desc}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}

/* ============================================================
   4. PARCOURS DE RÉSERVATION
   ============================================================ */
export function HomeSteps({
  locale,
  startingPrice,
}: {
  locale: Locale;
  startingPrice: number | null;
}) {
  const t = dictionaries[locale];

  return (
    <section className="hm-steps" aria-labelledby="home-steps-title" data-surface="dark">
      <div className="hm-steps__inner">
        <div className="hm-head">
          <p className="hm-head__label">{t.chrome.steps.label}</p>
          <h2 id="home-steps-title" className="hm-head__title">
            {t.chrome.steps.title}
          </h2>
          <p className="hm-head__desc">{t.chrome.steps.desc}</p>
        </div>

        <ol className="hm-steps__list">
          {t.process.steps.map((step, index) => (
            <li key={step.title} className="hm-steps__item">
              <span className="hm-steps__numeral" aria-hidden="true">
                {String(index + 1).padStart(2, "0")}
              </span>
              <div>
                <h3 className="hm-steps__title">{step.title}</h3>
                <p className="hm-steps__desc">{step.desc}</p>
              </div>
            </li>
          ))}
        </ol>

        <TrackedLink
          href={localizedPath("/vehicules", locale)}
          action="book"
          placement="steps"
          className="hm-steps__cta"
        >
          {startingPrice !== null
            ? t.chrome.steps.ctaFrom.replace("{price}", formatMAD(startingPrice, locale))
            : t.chrome.steps.cta}
          <ArrowRight className="rtl-flip" size={17} aria-hidden="true" />
        </TrackedLink>
      </div>
    </section>
  );
}

/* ============================================================
   5. AVIS — uniquement des profils vérifiés
   ============================================================ */
export function HomeReviews({ locale }: { locale: Locale }) {
  const t = dictionaries[locale];
  const profiles = [REVIEW_PROFILES.google, REVIEW_PROFILES.trustpilot].filter(
    (profile): profile is NonNullable<typeof profile> => profile !== null,
  );
  if (profiles.length === 0) return null;

  return (
    <section className="hm-reviews" aria-labelledby="home-reviews-title">
      <div className="hm-selection__inner">
        <div className="hm-head">
          <p className="hm-head__label">{t.chrome.reviews.label}</p>
          <h2 id="home-reviews-title" className="hm-head__title">
            {t.chrome.reviews.title}
          </h2>
        </div>
        <ul className="mt-6 flex flex-wrap gap-6">
          {profiles.map((profile) => (
            <li key={profile.rating} className="flex items-baseline gap-3">
              <span className="font-heading text-3xl tabular-nums">
                {profile.rating.toFixed(1)}
              </span>
              <span className="text-sm text-muted-on-light">
                / 5
                {profile.count !== null ? ` · ${profile.count} avis` : ""}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ============================================================
   6. AGENCE — coordonnées réelles + carte
   ============================================================ */
export function HomeAgency({
  agency,
  locale,
}: {
  agency?: Agency | null;
  locale: Locale;
}) {
  const t = dictionaries[locale];
  const { phoneHref, waHref, address, email } = useContact(agency);
  if (!address && !phoneHref && !email) return null;

  return (
    <section className="hm-agency" aria-labelledby="home-agency-title">
      <div className="hm-agency__inner">
        <div className="hm-head">
          <p className="hm-head__label">{t.chrome.agency.label}</p>
          <h2 id="home-agency-title" className="hm-head__title">
            {t.chrome.agency.title}
          </h2>
          <p className="hm-head__desc">{t.chrome.agency.desc}</p>
        </div>

        <div className="hm-agency__grid">
          <div>
            <dl className="hm-agency__rows">
              {address ? (
                <div className="hm-agency__row">
                  <dt className="hm-agency__key">{t.chrome.agency.address}</dt>
                  <dd className="hm-agency__val">{address}</dd>
                </div>
              ) : null}
              {phoneHref ? (
                <div className="hm-agency__row">
                  <dt className="hm-agency__key">{t.chrome.agency.phone}</dt>
                  <dd className="hm-agency__val">
                    <a href={phoneHref} dir="ltr">
                      {agency?.phone?.trim() || t.chrome.tools.call}
                    </a>
                  </dd>
                </div>
              ) : null}
              {email ? (
                <div className="hm-agency__row">
                  <dt className="hm-agency__key">{t.chrome.agency.email}</dt>
                  <dd className="hm-agency__val">
                    <a href={`mailto:${email}`} dir="ltr">
                      {email}
                    </a>
                  </dd>
                </div>
              ) : null}
              <div className="hm-agency__row">
                <dt className="hm-agency__key">{t.chrome.agency.delivery}</dt>
                <dd className="hm-agency__val">{t.contact.deliveryDesc}</dd>
              </div>
            </dl>

            <div className="mt-5 flex flex-wrap gap-3">
              {waHref ? (
                <TrackedAnchor
                  href={`${waHref}?text=${encodeURIComponent(t.common.whatsappMsg)}`}
                  action="whatsapp"
                  placement="agency"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[48px] items-center gap-2 rounded-lg border border-border px-5 text-sm font-medium transition-colors hover:border-ink"
                >
                  <WhatsAppGlyph className="size-4" />
                  {t.chrome.tools.whatsapp}
                </TrackedAnchor>
              ) : null}
              <TrackedLink
                href={localizedPath("/contact", locale)}
                action="contact"
                placement="agency"
                className="inline-flex min-h-[48px] items-center gap-2 rounded-lg border border-border px-5 text-sm font-medium transition-colors hover:border-ink"
              >
                {t.chrome.agency.contactCta}
                <ArrowRight className="rtl-flip" size={16} aria-hidden="true" />
              </TrackedLink>
            </div>
          </div>

          {address ? (
            <div>
              <GoogleMapEmbed query={address} className="hm-agency__map" height={360} />
              {/* La carte est un confort : le lien direct fonctionne même si
                  l'iframe est bloquée (réseau, bloqueur, vieux navigateur). */}
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="hm-link mt-3"
              >
                {t.chrome.agency.openMap}
                <ArrowUpRight size={15} aria-hidden="true" />
              </a>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
