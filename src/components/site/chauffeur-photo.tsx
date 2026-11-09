"use client";

import { useState } from "react";
import Image from "next/image";

/**
 * VISUEL DE LA SECTION D'ACCUEIL — avec repli silencieux.
 *
 * POURQUOI CE COMPOSANT
 * ---------------------
 * `<Image>` seul laisse le navigateur afficher son icône d'image cassée et
 * le texte alternatif EN GRAND si la requête échoue (404, 400 de
 * l'optimiseur, image illisible). Ici, l'échec bascule sur un fond sombre
 * uni : aucun texte brut, aucune icône cassée, et la mise en page validée
 * (photo pleine largeur, bords droits, voile + dégradé vers le noir) est
 * conservée telle quelle.
 *
 * LA HAUTEUR EST RÉSERVÉE PAR CSS (`.ch-panel__media`), jamais par l'image :
 * le chargement, l'échec ou la bascule de repli ne provoquent donc AUCUN
 * décalage de mise en page.
 *
 * Chargement : `next/image` optimisé, `sizes` responsive, `loading="lazy"`
 * (section sous le fold : `priority` reste désactivé), `decoding="async"`.
 * En cas d'échec, on retente UNE fois la source brute (sans optimiseur,
 * `unoptimized`) avant de basculer sur le fond sombre : si l'optimiseur est
 * indisponible sur l'hébergement, la photo reste visible.
 */
type Stage = "optimized" | "direct" | "failed";

export function ChauffeurPhoto({
  src,
  alt,
  sizes,
}: {
  /** Chemin public de la photo (`/images/…`), servi via next/image. */
  src: string;
  alt: string;
  sizes: string;
}) {
  const [stage, setStage] = useState<Stage>("optimized");

  if (stage === "failed") {
    /* Fond sombre uni : le voile et le dégradé de la section s'appliquent
       par-dessus, donc la composition reste intacte. */
    return <span className="ch-panel__fallback" aria-hidden="true" />;
  }

  return (
    <Image
      className="ch-panel__img"
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      quality={82}
      loading="lazy"
      decoding="async"
      unoptimized={stage === "direct"}
      onError={() => setStage(stage === "optimized" ? "direct" : "failed")}
    />
  );
}
