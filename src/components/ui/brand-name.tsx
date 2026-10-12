import { Fragment } from "react";

/**
 * BrandNameText — surligne UNIQUEMENT le mot « Red » dans le nom public de
 * la marque (ex. « Ahmed Red Cars »), avec le rouge de signature
 * (`--color-brand` par défaut). Le reste du nom (« Ahmed », « Cars »)
 * hérite de la couleur normale du texte qui l'entoure : AUCUN contenu
 * n'est modifié, seul le mot « Red » reçoit une touche de couleur.
 *
 * Si le nom ne contient pas le mot « Red » (agence renommée, orthographe
 * inconnue), le texte est rendu tel quel, sans aucun segment coloré —
 * `normalizeBrandName` garantit déjà l'orthographe publique officielle en
 * amont.
 */
export function BrandNameText({
  name,
  brandClassName = "text-brand",
}: {
  name: string;
  /** Classe portée par le seul mot « Red » (`text-brand` sur fond clair,
   *  `text-brand-night` sur fond sombre / photographie). */
  brandClassName?: string;
}) {
  const parts = name.split(/(\bRed\b)/);
  return (
    <>
      {parts.map((part, i) =>
        part === "Red" ? (
          <span key={i} className={brandClassName}>
            {part}
          </span>
        ) : (
          <Fragment key={i}>{part}</Fragment>
        ),
      )}
    </>
  );
}
