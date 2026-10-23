/**
 * SURFACE « WARM » — machine de la variante (neutral / crème).
 *
 * Les CANAUX HSL vivent dans `globals.css` (`--surface-warm`,
 * `--surface-warm-border`, blocs `[data-warm="…"]`) ; la MISE EN ŒUVRE
 * (fond des sections, filet des cartes) vit dans `warm-surface.css`.
 *
 * Ce fichier ne porte que deux choses :
 *   1. la liste des variantes et le garde-fou `isWarmVariant` ;
 *   2. le script d'override `?warm=…`, RÉSERVÉ AU DÉVELOPPEMENT ET AUX
 *      PREVIEWS VERCEL (`WARM_OVERRIDE_ENABLED`). En production, le
 *      script n'est jamais émis : le paramètre d'URL est alors ignoré.
 *
 * La variante par défaut est définie UNE fois : `[lang]/layout.tsx`.
 */

export const WARM_VARIANTS = ["neutral", "cream"] as const;

export type WarmVariant = (typeof WARM_VARIANTS)[number];

/** Nom du paramètre d'URL d'aperçu (`?warm=cream`). */
export const WARM_QUERY_PARAM = "warm";

/** Clé de session qui conserve le choix pendant la navigation (aperçus). */
export const WARM_STORAGE_KEY = "arc-warm-variant";

/** Attribut porté par <html>. */
export const WARM_ATTRIBUTE = "data-warm";

export function isWarmVariant(value: unknown): value is WarmVariant {
  return value === "neutral" || value === "cream";
}

/**
 * L'override d'URL n'existe QU'EN développement et sur les previews
 * Vercel. `VERCEL_ENV` vaut « preview » sur un déploiement de branche,
 * « production » sur l'alias de production (et est absent en local).
 */
export const WARM_OVERRIDE_ENABLED =
  process.env.NODE_ENV !== "production" || process.env.VERCEL_ENV === "preview";

/**
 * Script inline (exécuté avant le premier rendu du corps, donc sans
 * clignotement) : `?warm=neutral|cream` force la variante, sinon la
 * variante retenue pour la session est reprise — pratique sur téléphone,
 * où l'on change de page en gardant la même teinte.
 *
 * Il est écrit en ES5 et ne peut pas échouer bruyamment : un navigateur
 * sans `URLSearchParams` ou un stockage bloqué laisse simplement la
 * variante rendue par le serveur.
 */
export function warmOverrideScript(): string {
  return `(function(){try{
var q=new URLSearchParams(window.location.search).get(${JSON.stringify(WARM_QUERY_PARAM)});
var k=${JSON.stringify(WARM_STORAGE_KEY)};
var v=(q==="neutral"||q==="cream")?q:window.sessionStorage.getItem(k);
if(v==="neutral"||v==="cream"){
document.documentElement.setAttribute(${JSON.stringify(WARM_ATTRIBUTE)},v);
if(q==="neutral"||q==="cream"){window.sessionStorage.setItem(k,v);}
}
}catch(e){}})();`;
}
