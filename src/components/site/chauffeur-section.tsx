import Link from "next/link";
import { ArrowRight, MapPin } from "lucide-react";
import type { Locale } from "@/lib/messages";
import { localizedPath } from "@/lib/i18n-routing";
import {
  CHAUFFEUR_MEDIA,
  CHAUFFEUR_SERVICES,
  CHAUFFEUR_SLUGS,
  chauffeurCopy,
} from "@/data/chauffeur";
import { WhatsAppGlyph } from "./whatsapp-glyph";
import { ChauffeurPhoto } from "./chauffeur-photo";
import { ChauffeurReveal } from "./chauffeur-reveal";
import "./chauffeur.css";
import "./chauffeur-section.css";

/** Lien de service avec pré-sélection : `?service=…#demande`. */
function serviceHref(locale: Locale, service: string) {
  const base = localizedPath(CHAUFFEUR_SLUGS[locale], locale);
  return `${base}?service=${service}#demande`;
}

function whatsappHref(phone: string, message: string) {
  const digits = phone.replace(/[^0-9]/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

/**
 * SECTION D'ACCUEIL — « Installez-vous. Nous conduisons. »
 *
 * Server Component : seul le reveal (attribut `data-inview`) est client.
 * Aucune information inventée : ni tarif, ni délai, ni avis, ni garantie.
 *
 * PRINCIPE (tous paliers) : un panneau éditorial PLEIN CADRE, bords
 * droits, aucune carte flottante. La photographie est le décor ; le texte
 * est aligné à gauche sur une seule colonne.
 *
 *   · MOBILE / TABLETTE (< 1024 px) : photo pleine largeur (≈ 520 px),
 *     eyebrow + titre ancrés en bas de la photo sur le dégradé, puis
 *     liste à filets, méta, CTA et réassurance dans le flux noir.
 *   · DESKTOP (≥ 1024 px) : deux colonnes. Photo à gauche, collée au bord
 *     de l'écran, pleine hauteur de section ; contenu à droite dans une
 *     colonne de 520 px centrée verticalement. Aucun texte sur la photo.
 *
 * Les destinations et libellés existants sont conservés : seuls la
 * hiérarchie, les surfaces et les ornements changent.
 */
export function ChauffeurSection({
  locale,
  phone,
  hasPhoto,
}: {
  locale: Locale;
  phone: string;
  hasPhoto: boolean;
  /** Conservé pour compatibilité d'appel (incrustation desktop retirée). */
  hasInterior?: boolean;
}) {
  const copy = chauffeurCopy[locale];
  const pageHref = localizedPath(CHAUFFEUR_SLUGS[locale], locale);
  /* Arabe : l'accent couvre toute la seconde ligne — aucun espace
     orphelin devant lui. Anglais / français : « Nous » / « We » précède
     le mot accentué. */
  const titleLead = copy.home.titleB.replace(copy.home.titleAccent, "").trim();

  return (
    <ChauffeurReveal
      as="section"
      className="ch-section ch-home"
      id="chauffeur"
      aria-labelledby="chauffeur-title"
    >
      <div className="ch-panel">
        {/* Décor : le chauffeur ouvre la portière d'une berline noire.
            Sous 600 px de large, la photo est recadrée en `cover`
            (sujet à 62 %) ; au-delà, elle est contenue (`contain`) pour
            ne jamais être étirée au-delà de sa largeur native de 736 px —
            l'excédent reste le noir de la section.
            TODO(owner) : un fichier ≥ 2400 px de large permettrait de
            couvrir toute la colonne en `cover` sur desktop. */}
        <div className="ch-panel__media">
          {hasPhoto ? (
            /* Visuel validé de la section. `ChauffeurPhoto` isole l'échec de
               chargement : fond sombre uni plutôt qu'une icône cassée et un
               texte alternatif affiché en grand. */
            <ChauffeurPhoto
              src={CHAUFFEUR_MEDIA.homeBanner}
              alt={copy.home.photoAlt}
              sizes="(min-width: 1024px) 45vw, 100vw"
            />
          ) : (
            /* Repli : meilleure photo de flotte existante, sans image
               distante. TODO(owner) : déposer le visuel définitif. */
            <ChauffeurPhoto
              src={CHAUFFEUR_MEDIA.fallback}
              alt={copy.page.altFallback}
              sizes="(min-width: 1024px) 45vw, 100vw"
            />
          )}
          <span className="ch-panel__veil" aria-hidden="true" />
        </div>

        {/* En-tête : ancré en bas de la photo en mobile (sur le
            dégradé), dans la colonne de texte en desktop. */}
        <header className="ch-head">
          <p className="ch-eyebrow">
            <span className="ch-eyebrow__rule" aria-hidden="true" />
            {/* Libellé court sur une seule ligne en mobile, libellé
                complet dès 768 px (la ligne fait 42 caractères :
                elle ne tient pas à 390 px sans se couper). */}
            <span className="ch-eyebrow__text ch-eyebrow__text--short">
              {copy.home.eyebrowShort}
            </span>
            <span className="ch-eyebrow__text ch-eyebrow__text--long" aria-hidden="true">
              {copy.home.eyebrow}
            </span>
          </p>
          <h2 className="ch-title" id="chauffeur-title">
            <span className="ch-line">{copy.home.titleA}</span>
            <span className="ch-line">
              {titleLead ? `${titleLead} ` : null}
              <span className="ch-accent">{copy.home.titleAccent}</span>
            </span>
          </h2>
        </header>

        {/* Corps : liste fine → méta → CTA unique → réassurance → WhatsApp */}
        <div className="ch-body">
          <nav className="ch-list" aria-label={copy.home.routeLabel}>
            {CHAUFFEUR_SERVICES.map((service, i) => (
              <Link key={service} className="ch-row" href={serviceHref(locale, service)}>
                <span className="ch-row__index" aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span className="ch-row__body">
                  <span className="ch-row__title">{copy.page.services[service].title}</span>
                  <span className="ch-row__desc">{copy.home.lines[i]}</span>
                </span>
                <ArrowRight className="ch-row__arrow" aria-hidden="true" strokeWidth={1.5} />
              </Link>
            ))}
          </nav>

          {/* Le repère géographique reste une information, plus une
              pastille flottante posée sur la photo. */}
          <p className="ch-meta">
            <MapPin className="ch-meta__icon" aria-hidden="true" strokeWidth={1.6} />
            {copy.home.chip}
          </p>

          <div className="ch-actions">
            <Link className="ch-cta" href={pageHref}>
              <span className="ch-cta__label">{copy.home.cta}</span>
              <ArrowRight className="ch-cta__arrow" aria-hidden="true" strokeWidth={1.8} />
            </Link>

            <p className="ch-assurance">{copy.home.assurance}</p>

            <a
              className="ch-wa"
              href={whatsappHref(phone, copy.whatsappMessage)}
              target="_blank"
              rel="noopener noreferrer"
            >
              <WhatsAppGlyph className="ch-wa__icon" />
              <span className="ch-wa__text">{copy.home.whatsapp}</span>
            </a>
          </div>
        </div>
      </div>
    </ChauffeurReveal>
  );
}
