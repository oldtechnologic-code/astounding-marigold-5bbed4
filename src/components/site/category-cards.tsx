import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { categoryMedia } from "@/lib/category-media";
import { localizedPath } from "@/lib/i18n-routing";
import { dictionaries, fill, type Locale } from "@/lib/messages";
import type { CategoryListItem } from "@/components/site/home-narrative-sections";
import "./category-cards.css";

/**
 * CARTES « PARCOURIR PAR CATÉGORIE »
 *
 * Deux formes, une seule grille :
 * · photographie (citadine, SUV, premium) — cadrage 2,4:1, voile de
 *   lisibilité orienté par la direction de lecture ;
 * · carte éditoriale sans photo — noir chaud et filet rouge, pour les
 *   catégories dont le visuel n'est pas encore livré (utilitaire).
 *
 * Les images sont sous la ligne de flottaison : `next/image` les sert en
 * `loading="lazy"` (défaut), en AVIF/WebP, avec leurs dimensions
 * intrinsèques — le cadre 2,4:1 est donc réservé avant le téléchargement
 * et rien ne bouge quand la photo arrive.
 *
 * Le nom de la catégorie suffit comme texte du lien : `alt` reste vide
 * pour les photographies (décoratives), afin qu'un lecteur d'écran
 * n'annonce pas deux fois la même catégorie.
 */
export function CategoryCards({
  categories,
  locale,
}: {
  categories: CategoryListItem[];
  locale: Locale;
}) {
  const t = dictionaries[locale];
  const countLabel = (count: number) =>
    fill(count === 1 ? t.home.categoriesCountOne : t.home.categoriesCount, { n: count });

  return (
    <nav className="hc-cards" aria-label={t.home.categoriesTitle}>
      {categories.map((category) => {
        const media = categoryMedia(category.name);
        const href = localizedPath(
          `/vehicules?categorie=${encodeURIComponent(category.name)}`,
          locale,
        );

        if (!media) {
          return (
            <Link
              key={category.id}
              href={href}
              className="hc-card hc-card--empty"
              aria-label={`${category.name} — ${countLabel(category.count)}`}
            >
              <span className="hc-card__body">
                <span className="hc-card__text">
                  <span className="hc-card__name" dir="auto">
                    {category.name}
                  </span>
                  <span className="hc-card__count">{countLabel(category.count)}</span>
                </span>
              </span>
            </Link>
          );
        }

        return (
          <Link key={category.id} href={href} className="hc-card">
            <span className="hc-card__media">
              <Image
                src={media.src}
                alt=""
                width={media.width}
                height={media.height}
                sizes="(min-width: 1024px) 23vw, (min-width: 640px) 46vw, 92vw"
                loading="lazy"
                fetchPriority="low"
                className="hc-card__img"
              />
            </span>
            <span className="hc-card__veil" aria-hidden="true" />
            <span className="hc-card__body">
              <span className="hc-card__text">
                <span className="hc-card__name" dir="auto">
                  {category.name}
                </span>
                <span className="hc-card__count">{countLabel(category.count)}</span>
              </span>
              <ArrowRight
                className="hc-card__arrow"
                size={16}
                strokeWidth={2}
                aria-hidden="true"
              />
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
