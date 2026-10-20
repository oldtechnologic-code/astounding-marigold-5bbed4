"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { ArrowRight, Tag } from "lucide-react";
import { Eyebrow } from "@/components/site/eyebrow";
import { useI18n } from "@/components/site/i18n-provider";
import { formatMAD } from "@/lib/format";
import "./family-journeys.css";

/** Met en or le seul pourcentage (« -10 % », « 10% ») d'un texte, sans le modifier. */
function GoldPercent({ text }: { text: string }) {
  const m = text.match(/-?\d+\s?%/);
  if (!m || m.index === undefined) return <>{text}</>;
  return (
    <>
      {text.slice(0, m.index)}
      <strong className="family-offer__percent">{m[0]}</strong>
      {text.slice(m.index + m[0].length)}
    </>
  );
}

/**
 * Chapitre « Votre voyage, notre passion. ».
 *
 * Une seule carte d'encre : photo 4:3 en haut (fondu vers le noir de la
 * carte), puis l'accroche, le sous-titre, le prix d'appel, le CTA et la
 * pastille d'offre. Le titre de section (surtitre « Nos véhicules » + H2)
 * vit AU-DESSUS de la carte, sur le blanc de la page, avec exactement le
 * style des en-têtes « Notre flotte » et « Voiture du mois »
 * (Eyebrow + `.arc-section-title`).
 *
 * Le prix est le tarif journalier minimum RÉEL de la flotte, calculé par
 * `SignatureSection` (`fleetFromPrice`) : rien n'est écrit en dur ici.
 * Aucun texte nouveau : toutes les chaînes viennent de `t.home`.
 */
export function FamilyJourneys({ price }: { price: number | null }) {
  const { t, locale } = useI18n();
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = ref.current;
    if (!section || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && entry.intersectionRatio >= 0.1) {
        section.classList.add("is-revealed");
        observer.disconnect();
      }
    }, { threshold: 0.1, rootMargin: "0px 0px -10% 0px" });
    const card = section.querySelector(".family-card");
    if (card) observer.observe(card);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={ref}
      className="family-journeys"
      aria-labelledby="family-journey-title"
    >
      <div className="family-shell">
        {/* En-tête de section : même surtitre et même H2 que « Notre flotte »
            et « Voiture du mois » (Eyebrow + `.arc-section-title`). */}
        <div className="family-heading">
          <Eyebrow className="family-heading__eyebrow">{t.home.vehiclesEyebrow}</Eyebrow>
          <h2 id="family-journey-title" className="family-heading__title arc-section-title fleet-head__title">
            {t.home.familyJourneyHeading}
          </h2>
        </div>

        <div className="family-card">
          <div className="family-photo">
            {/* WebP déjà présent dans le projet, en srcSet : le navigateur
                choisit la définition utile. `width`/`height` (ratio réel de
                l'image) + `aspect-ratio` CSS évitent tout saut de mise en page. */}
            {/* eslint-disable-next-line @next/next/no-img-element -- existing responsive WebP assets */}
            <img src="/images/famille-route-1080.webp"
              srcSet="/images/famille-route-640.webp 640w, /images/famille-route-1080.webp 1080w, /images/famille-route.webp 1360w, /images/famille-route-1600.webp 1600w"
              sizes="(min-width: 960px) 896px, 100vw"
              alt={t.home.familyPhotoAlt}
              width={1600}
              height={885}
              loading="lazy"
              decoding="async" />
            {/* Fondu photo → encre de la carte : la dernière marche est
                exactement --color-ink, donc aucune coupure avec le bloc texte. */}
            <span className="family-photo__fade" aria-hidden="true" />
          </div>

          <div className="family-copy">
            <h3 className="family-card__headline">{t.home.familyFleetTitle}</h3>
            <p className="family-card__subtitle">{t.home.vehiclesSubtitle}</p>

            {price !== null ? (
              <p className="family-price">
                <span className="family-price__from">{t.common.from}</span>
                {/* Espaces explicites : les nœuds de texte d'un conteneur
                    flex ne sont pas rendus, mais ils séparent les mots pour
                    les lecteurs d'écran (« À partir de 300 MAD / jour »). */}
                {" "}
                <span className="family-price__line">
                  <strong className="family-price__value tnum">
                    <bdi dir="ltr">{formatMAD(price, locale)}</bdi>
                  </strong>
                  {" "}
                  <span className="family-price__unit">{t.home.fleetCardPerDay}</span>
                </span>
              </p>
            ) : null}

            <Link href="/vehicules" className="btn-secondary family-card__cta">
              {t.home.allFleet}
              <ArrowRight className="rtl-flip h-4 w-4 shrink-0" strokeWidth={2.2} aria-hidden="true" />
            </Link>

            <p className="family-offer">
              <Tag className="family-offer__icon" size={16} strokeWidth={1.8} aria-hidden="true" />
              <span className="family-offer__text">
                <GoldPercent text={t.home.offerTitle} />{" "}
                <span className="family-offer__terms">{t.home.offerTerms}</span>
              </span>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
