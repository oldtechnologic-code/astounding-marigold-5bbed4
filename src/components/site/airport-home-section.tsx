import {
  AIRPORTS,
  airportTranslations,
  type AirportId,
} from "@/data/airports";
import { SectionHeading } from "@/components/ui/section-heading";
import { localizedPath } from "@/lib/i18n-routing";
import { dictionaries, type Locale } from "@/lib/messages";
import {
  AirportCarousel,
  type AirportKey,
  type AirportSlidePhoto,
} from "./airport-carousel";
import "./airport-arrival.css";
import { Reveal } from "@/components/site/reveal";
import "./airport-arrival-mobile.css";

interface LocalizedAirportPhoto {
  src: string;
  objectPosition: string;
  blurDataURL: string;
  alt: Record<Locale, string>;
  /**
   * Point focal du Ken Burns (`transform-origin`), propre à CHAQUE photo.
   * La dérive alternée gauche/droite vient de ces valeurs : inutile de la
   * simuler, elle suit le sujet réellement cadré.
   */
  focus: string;
}

/**
 * Visuels WebP optimisés (/public/airport/) générés par scripts/build-airport-images.mjs :
 * alternance A, B, A, B sur les 4 étapes de chaque aéroport.
 */
const AIRPORT_IMAGES: Record<
  AirportKey,
  readonly [LocalizedAirportPhoto, LocalizedAirportPhoto]
> = {
  rba: [
    {
      src: "/airport/rba-1.webp",
      objectPosition: "50% 44%",
      focus: "42% 46%",
      blurDataURL:
        "data:image/webp;base64,UklGRsgAAABXRUJQVlA4ILwAAACQBQCdASoUAB4APtFWpU2oJCOiMBgIAQAaCWgAnS+hk6Of/APP795pKkgYyebBLTUJQJKyAAD+5eIKzGWuztNoKrXtmOAhyHJ2//vo6wOELiuzG2mc6XRucWDf0alD86BbJrH1XiXrJ6rvZV2pWQPbajnvhrP+stZ4Nn9Q/C8upNrjQE4OMEz+rYtga909udw1bphrFKqH8E3ZBj+oYUrKlWant//4qhRoTL3QYrLd8nDkwqMKNE5nyAAAAA==",
      alt: {
        fr: airportTranslations.fr.page.heroAlt,
        ar: airportTranslations.ar.page.heroAlt,
        en: airportTranslations.en.page.heroAlt,
      },
    },
    {
      src: "/airport/rba-2.webp",
      objectPosition: "70% 50%",
      focus: "64% 52%",
      blurDataURL:
        "data:image/webp;base64,UklGRsIAAABXRUJQVlA4ILYAAABwBACdASoUABQAPtFgqU+oJSOiKAgBABoJZQC3uYxOQ99S4XOJd8aO1q44aAD+72QuXWyz6qU0zvy+U8caY33hKPfq+LG7e7+MHGB5k2a2w2TEPAVTWEX6Loviz5ElRVhl6f62B37N3r/CVf25Kc0jn2+h5isJdxzCm0gz8kv7pGnKRlxiPYLlT3t5upoRZpypeeDdJr+V5WT0GbqR+KhE0TfCE8Gn9BDyOI9vm+dysgmhSYAAAA==",
      alt: {
        fr: "Voiture grise et client avec sa valise",
        ar: "سيارة رمادية وعميل مع حقيبته",
        en: "Grey car and client with his suitcase",
      },
    },
  ],
  cmn: [
    {
      src: "/airport/cmn-1.webp",
      objectPosition: "50% 50%",
      focus: "46% 44%",
      blurDataURL:
        "data:image/webp;base64,UklGRrgAAABXRUJQVlA4IKwAAADwBACdASoUABkAPtFgqE+oJSOiKAgBABoJQBfnAe0M4MeDDX9fGwwg1CKR+3YKMAAA/u8TtI6mxTsCe/VQF5CUwonQxtV6Jecc5pXl6rp/UG0kKgyQw3idrZ/RSruerD/YclDxquh2bF00Ymn+/CX3llelEwRej6QpeFTNRIOK3RgLpQahaa2BrZq8oozArzpOwhE7Uqmm9/DzHfNgMzebNw3szKvNQOlWYAAA",
      alt: {
        fr: "Voyageurs face à la baie vitrée de l'aéroport au coucher du soleil",
        ar: "مسافرون أمام الواجهة الزجاجية للمطار عند غروب الشمس",
        en: "Travellers facing the airport panoramic window at sunset",
      },
    },
    {
      src: "/airport/cmn-2.webp",
      objectPosition: "60% 50%",
      focus: "58% 54%",
      blurDataURL:
        "data:image/webp;base64,UklGRroAAABXRUJQVlA4IK4AAAAwBQCdASoUABQAPtFgqU+oJaOiKAgBABoJZQDKtYzQS/9SPFpXza0nnFDYETs/G03zQAD+hdp7I8drv0WMZw688DUPJmjQ+tXMBHvM98AtdlZzBSYmrVMBn/cK5V+8/w3/xXuVHEawMBYrZ7Vn2/iID36IwA+DgxbycZUMwg+WKD4glyVW6pex9ZHNL8L8gRrhl9xtY3iZeu4dJjzV2/PUgPL9L16MgAJDAhNy4AA=",
      alt: {
        fr: "Client souriant sortant de l'aéroport avec sa valise",
        ar: "عميل مبتسم يخرج من المطار مع حقيبته",
        en: "Smiling client leaving the airport with his suitcase",
      },
    },
  ],
};

function resolveLocalePhotos(
  pair: readonly [LocalizedAirportPhoto, LocalizedAirportPhoto],
  locale: Locale,
): readonly [AirportSlidePhoto, AirportSlidePhoto] {
  return [
    {
      src: pair[0].src,
      alt: pair[0].alt[locale],
      objectPosition: pair[0].objectPosition,
      blurDataURL: pair[0].blurDataURL,
      focus: pair[0].focus,
    },
    {
      src: pair[1].src,
      alt: pair[1].alt[locale],
      objectPosition: pair[1].objectPosition,
      blurDataURL: pair[1].blurDataURL,
      focus: pair[1].focus,
    },
  ];
}

export interface AirportHomeSectionProps {
  locale?: Locale;
  hasPhoto?: boolean;
  tilePhotos?: Partial<Record<AirportId, boolean>>;
}

export function AirportHomeSection({ locale = "fr" }: AirportHomeSectionProps) {
  const copy = airportTranslations[locale];
  const messages = dictionaries[locale];
  const airportPath = localizedPath("/aeroport", locale);

  const rbaAirport = AIRPORTS[0];
  const cmnAirport = AIRPORTS[1];

  return (
    <section
      className="airport-home home-airport section-y"
      data-surface="light"
      aria-labelledby="airport-home-title"
    >
      <div className="home-shell airport-home__inner">
        {/* Entrée de section, UNE seule fois : le chapeau se pose en cascade
            (eyebrow → titre → sous-titre, 90 ms d'écart) et la carte suit en
            montant. `Reveal` sert l'état final en HTML : si JavaScript ne
            charge pas, tout est déjà visible. */}
        <Reveal variant="lead">
          <SectionHeading
            id="airport-home-title"
            eyebrow={copy.eyebrow}
            title={copy.home.title}
            description={copy.home.subtitle}
          />
        </Reveal>

        <Reveal variant="card" delay={90}>
        <AirportCarousel
          isRtl={locale === "ar"}
          images={{
            rba: resolveLocalePhotos(AIRPORT_IMAGES.rba, locale),
            cmn: resolveLocalePhotos(AIRPORT_IMAGES.cmn, locale),
          }}
          airports={[
            {
              key: "rba",
              label: copy.names[rbaAirport.id].tab,
              iata: rbaAirport.code,
              href: `${airportPath}?airport=${rbaAirport.id}`,
            },
            {
              key: "cmn",
              label: copy.names[cmnAirport.id].tab,
              iata: cmnAirport.code,
              href: `${airportPath}?airport=${cmnAirport.id}`,
            },
          ]}
          steps={copy.steps}
          labels={{
            selectorAria: copy.page.selectorLabel,
            progressGroupAria: copy.home.phasesGroupLabel,
            stepAriaTemplate: messages.process.stepper.live,
            pause: messages.showroom.pause,
            play: messages.showroom.play,
            cta: copy.form.title,
          }}
        />
        </Reveal>
      </div>
    </section>
  );
}
