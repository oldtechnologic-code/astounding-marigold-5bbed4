"use client";

import { useI18n } from "@/components/site/i18n-provider";
import { cn } from "@/lib/utils";

/**
 * Sélecteur de langue — trois drapeaux indépendants (France, Maroc, Royaume-Uni).
 * Aucun conteneur visuel commun : ni pilule, ni bordure, ni séparateur.
 * Le nom de la langue est porté par aria-label et title ; la langue
 * active par aria-current. La logique (useI18n → setLocale, cookie,
 * dir) est inchangée.
 *
 * Drapeau 28 × 20 px, coins 3 px ; zone tactile 44 × 44 px portée par
 * le bouton, sans agrandir le visuel. Actif : opacité 1 + anneau 2 px ;
 * inactif : 0,5, 0,85 au survol. Voir `.lang-flag` (premium-v2.css).
 * SVG local servi tel quel : l'optimiseur next/image ne traite pas
 * ce format, d'où la balise <img> assumée.
 *
 * `variant="segmented"` — variante mobile : les deux drapeaux sont
 * réunis dans une pastille de 44 px (fond clair à 8 %, option active
 * sur pastille claire). Même composant, même logique, mêmes libellés :
 * seule l'enveloppe change (voir `.lang-flags--segmented`,
 * mobile-nav.css). Le desktop garde la variante d'origine.
 */
function Flag({ src }: { src: string }) {
  return (
    /* eslint-disable-next-line @next/next/no-img-element -- SVG statique local, hors optimiseur */
    <img
      src={src}
      alt=""
      aria-hidden="true"
      width={28}
      height={20}
      className="lang-flag__img"
    />
  );
}

export function LangSwitcher({
  className,
  tone = "light",
  variant = "plain",
}: {
  className?: string;
  tone?: "light" | "dark";
  /** `segmented` : les deux drapeaux dans une pastille (barre mobile). */
  variant?: "plain" | "segmented";
}) {
  const { locale, setLocale } = useI18n();

  const options = [
    { code: "fr" as const, label: "Français", src: "/flags/fr.svg" },
    { code: "ar" as const, label: "العربية", src: "/flags/ma.svg" },
    { code: "en" as const, label: "English", src: "/flags/gb.svg" },
  ];

  return (
    <div
      className={cn(
        "lang-flags",
        tone === "dark" ? "lang-flags--dark" : "lang-flags--light",
        variant === "segmented" && "lang-flags--segmented",
        className,
      )}
      role="group"
      aria-label="Language switcher FR / AR / EN"
    >
      {options.map((o) => (
        <button
          key={o.code}
          type="button"
          onClick={() => setLocale(o.code)}
          aria-label={o.label}
          title={o.label}
          aria-pressed={locale === o.code}
          aria-current={locale === o.code ? "true" : undefined}
          className="lang-flag"
        >
          <Flag src={o.src} />
        </button>
      ))}
    </div>
  );
}
