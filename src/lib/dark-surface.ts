/**
 * SURFACE « DARK » — machine de la variante (navy / neutral).
 *
 * Les CANAUX HSL vivent dans `globals.css` (bloc « SURFACE DARK » :
 * `--surface-dark`, `--surface-dark-raised`, `--surface-dark-border`,
 * `--foreground-on-dark`, `--muted-on-dark`, plus les blocs
 * `[data-dark="navy|neutral"]`). La MISE EN ŒUVRE (sections
 * `data-surface="dark"`, en-tête, barre fixe, pied de page, dégradés
 * photo) lit ces variables et rien d'autre.
 *
 * Ce fichier ne porte que trois choses :
 *   1. la liste des variantes et le garde-fou `isDarkVariant` ;
 *   2. la couleur de thème du navigateur (`themeColor`) ;
 *   3. le script d'override `?dark=…`, RÉSERVÉ AU DÉVELOPPEMENT ET AUX
 *      PREVIEWS VERCEL (`DARK_OVERRIDE_ENABLED`). En production, le
 *      script n'est jamais émis : le paramètre d'URL est alors ignoré.
 *
 * La variante par défaut est définie UNE fois : `[lang]/layout.tsx`.
 */

export const DARK_VARIANTS = ["navy", "neutral"] as const;

export type DarkVariant = (typeof DARK_VARIANTS)[number];

/** Nom du paramètre d'URL d'aperçu (`?dark=neutral`). */
export const DARK_QUERY_PARAM = "dark";

/** Clé de session qui conserve le choix pendant la navigation (aperçus). */
export const DARK_STORAGE_KEY = "arc-dark-variant";

/** Attribut porté par <html>. */
export const DARK_ATTRIBUTE = "data-dark";

export function isDarkVariant(value: unknown): value is DarkVariant {
  return value === "navy" || value === "neutral";
}

/**
 * Couleur de la barre système du navigateur, alignée sur le canal
 * `--surface-dark` de chaque variante (aucune valeur « à part »).
 */
export const DARK_THEME_COLOR: Record<DarkVariant, string> = {
  navy: "hsl(222 25% 8%)",
  neutral: "hsl(0 0% 4%)",
};

/**
 * L'override d'URL n'existe QU'EN développement et sur les previews
 * Vercel. `VERCEL_ENV` vaut « preview » sur un déploiement de branche,
 * « production » sur l'alias de production (et est absent en local).
 */
export const DARK_OVERRIDE_ENABLED =
  process.env.NODE_ENV !== "production" || process.env.VERCEL_ENV === "preview";

/**
 * Script inline (exécuté avant le premier rendu du corps, donc sans
 * clignotement) : `?dark=navy|neutral` force la variante, sinon la
 * variante retenue pour la session est reprise — pratique sur téléphone,
 * où l'on compare les deux noirs en changeant de page.
 *
 * Écrit en ES5 et silencieux : un navigateur sans `URLSearchParams` ou
 * un stockage bloqué laisse simplement la variante rendue par le serveur.
 */
export function darkOverrideScript(): string {
  return `(function(){try{
var q=new URLSearchParams(window.location.search).get(${JSON.stringify(DARK_QUERY_PARAM)});
var k=${JSON.stringify(DARK_STORAGE_KEY)};
var v=(q==="navy"||q==="neutral")?q:window.sessionStorage.getItem(k);
if(v==="navy"||v==="neutral"){
document.documentElement.setAttribute(${JSON.stringify(DARK_ATTRIBUTE)},v);
if(q==="navy"||q==="neutral"){window.sessionStorage.setItem(k,v);}
}
}catch(e){}})();`;
}
