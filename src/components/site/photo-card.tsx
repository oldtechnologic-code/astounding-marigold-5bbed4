"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";

/**
 * CARTE PHOTO PLEIN CADRE — le SEUL composant du site.
 *
 * Même matière que les quatre cartes de « Votre voyage commence ici » :
 * photo plein cadre, léger dégradé en bas, titre en bas à gauche avec
 * ombre de texte, flèche ronde en bas à droite, ratio ~4/5, mêmes
 * rayons, ombres et effets de survol. Les styles vivent UNE fois dans
 * globals.css (`.arc-intent*`) : aucun doublon.
 *
 * Deux usages, un composant :
 *   · carte « voyage » (`onSelect`) — la flèche est un bouton d'action ;
 *   · carte « véhicule » (`href`) — la carte entière est un lien étiré
 *     vers la fiche du véhicule, la flèche est décorative.
 *
 * Le calque photo (`photo`) est passé tel quel : image de fond statique
 * pour les visuels de voyage, `VehicleImage` (lazy, alt, ratio réservé)
 * pour les véhicules de la flotte.
 */
export function PhotoCard({
  photo,
  badge,
  title,
  href,
  ariaLabel,
  onSelect,
  arrowLabel,
}: {
  /** Calque photo plein cadre (`.arc-intent__photo`). */
  photo: ReactNode;
  /** Pastille en haut à gauche (icône de voyage, statut véhicule…). */
  badge?: ReactNode;
  /** Titre en bas à gauche. */
  title: ReactNode;
  /** Carte entièrement cliquable : lien étiré sur toute la surface. */
  href?: string;
  ariaLabel?: string;
  /** Variante « voyage » : la flèche porte l'action. */
  onSelect?: () => void;
  arrowLabel?: string;
}) {
  return (
    <article className="arc-intent">
      {photo}
      <span className="arc-intent__shade" aria-hidden="true" />
      {badge ? <span className="arc-intent__top">{badge}</span> : null}
      {href ? (
        <Link href={href} className="arc-intent__link" aria-label={ariaLabel} />
      ) : null}
      {/* Pied de carte : le titre et la flèche sur UNE seule ligne,
          calés en bas — la photographie reste dégagée. */}
      <div className="arc-intent__foot">
        <div className="arc-intent__copy">
          <h3>{title}</h3>
        </div>
        {href ? (
          <span className="arc-intent__go" aria-hidden="true">
            <ArrowRight className="rtl-flip" size={15} strokeWidth={2} />
          </span>
        ) : (
          <button type="button" className="arc-intent__go" aria-label={arrowLabel} onClick={onSelect}>
            <ArrowRight className="rtl-flip" size={15} strokeWidth={2} aria-hidden="true" />
          </button>
        )}
      </div>
    </article>
  );
}
