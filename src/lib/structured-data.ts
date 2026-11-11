import { OFFICIAL_BRAND_NAME, PUBLIC_LOGO_URL } from "@/lib/brand";
import { LOCALES, localizedPath, type RouteLocale } from "@/lib/i18n-routing";
import { SITE_URL, OG_IMAGE } from "@/lib/site-url";

/* ============================================================
   DONNÉES STRUCTURÉES (schema.org, JSON-LD) — un seul endroit.
   ------------------------------------------------------------
   RÈGLE : on ne déclare QUE ce que le site affiche déjà ou que la base
   contient (nom, adresse, téléphone, e-mail de l'agence ; questions de la
   FAQ ; fil d'Ariane). Aucune note, aucun avis, aucun horaire, aucune
   coordonnée GPS, aucun prix inventés — un moteur de recherche compare ces
   données à la page, et une donnée fausse expose à une action manuelle.

   Les entités se référencent par `@id` : l'agence (`#organization`) est
   décrite une fois dans le gabarit, puis seulement citée (vendeur d'une
   offre, prestataire d'un service, éditeur du site).
   ============================================================ */

export type JsonLdNode = Record<string, unknown>;

/** URL absolue d'un chemin du site (« /images/x.png » → « https://…/images/x.png »). */
export function absoluteUrl(pathOrUrl: string): string {
  if (/^https?:\/\//.test(pathOrUrl)) return pathOrUrl;
  if (pathOrUrl === "/" || pathOrUrl === "") return SITE_URL;
  return `${SITE_URL}${pathOrUrl.startsWith("/") ? "" : "/"}${pathOrUrl}`;
}

/** URL publique d'une page dans une langue (français : sans préfixe). */
export function pageUrl(path: string, locale: RouteLocale): string {
  return absoluteUrl(localizedPath(path || "/", locale));
}

export const ORGANIZATION_ID = `${SITE_URL}/#organization`;
export const WEBSITE_ID = `${SITE_URL}/#website`;

/** Référence à l'agence, pour `seller`, `provider`, `publisher`. */
export const ORGANIZATION_REF: JsonLdNode = { "@id": ORGANIZATION_ID };

/**
 * Sérialisation sûre pour une balise <script> : `<` est échappé, si bien
 * qu'aucune valeur venue de la base (nom, adresse…) ne peut fermer la balise
 * ni en ouvrir une autre. Les clés `undefined` disparaissent d'elles-mêmes.
 */
export function serializeJsonLd(data: JsonLdNode): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

type AgencyIdentity = {
  name?: string | null;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  city?: string | null;
};

/** Retire les champs vides : une propriété absente vaut mieux qu'une chaîne vide. */
function compact<T extends JsonLdNode>(node: T): T {
  return Object.fromEntries(
    Object.entries(node).filter(([, value]) => value !== undefined && value !== null && value !== ""),
  ) as T;
}

/** L'agence : `AutoRental` (sous-type de LocalBusiness). Données de la base uniquement. */
export function organizationNode(agency: AgencyIdentity): JsonLdNode {
  return compact({
    "@type": "AutoRental",
    "@id": ORGANIZATION_ID,
    name: agency.name || OFFICIAL_BRAND_NAME,
    url: SITE_URL,
    logo: absoluteUrl(PUBLIC_LOGO_URL),
    image: absoluteUrl(OG_IMAGE.url),
    telephone: agency.phone,
    email: agency.email,
    address: compact({
      "@type": "PostalAddress",
      streetAddress: agency.address,
      addressLocality: agency.city,
      addressCountry: "MA",
    }),
  });
}

/**
 * Le site lui-même, édité par l'agence. Une seule entité (`#website`) pour
 * les trois langues : sa description est donc IDENTIQUE sur toutes les pages
 * — elle liste les langues du site, pas celle de la page courante.
 */
export function websiteNode(): JsonLdNode {
  return {
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    url: SITE_URL,
    name: OFFICIAL_BRAND_NAME,
    inLanguage: [...LOCALES],
    publisher: ORGANIZATION_REF,
  };
}

/** Graphe du gabarit : présent sur toutes les pages. */
export function siteGraph(agency: AgencyIdentity): JsonLdNode {
  return { "@context": "https://schema.org", "@graph": [organizationNode(agency), websiteNode()] };
}

/**
 * Fil d'Ariane : Accueil › … › page courante. `trail` liste les étapes APRÈS
 * l'accueil, dans l'ordre ; `path` est le chemin sans préfixe de langue.
 */
export function breadcrumbLd(
  locale: RouteLocale,
  homeLabel: string,
  trail: readonly { name: string; path: string }[],
): JsonLdNode {
  const steps = [{ name: homeLabel, path: "/" }, ...trail];
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: steps.map((step, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: step.name,
      item: pageUrl(step.path, locale),
    })),
  };
}

/** Page de questions-réponses : les questions et réponses affichées, mot pour mot. */
export function faqLd(items: readonly { q: string; a: string }[]): JsonLdNode {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };
}
