"use client";

import { useI18n } from "@/components/site/i18n-provider";
import { OFFICIAL_BRAND_NAME } from "@/lib/brand";
import { BrandNameText } from "@/components/ui/brand-name";
import { cn } from "@/lib/utils";

/**
 * SIGNATURE DE MARQUE — le nom public reste toujours « Ahmed Red Cars ».
 * Cette forme-ci est un TIMBRE typographique : elle se lit d'un coup
 * d'œil tout en conservant l'orthographe officielle.
 */
export const BRAND_SIGNATURE = OFFICIAL_BRAND_NAME;

/**
 * SIGNATURE DE MARQUE EN LIGNE — « Ahmed Red Cars — La route, c'est nous. »
 *
 * Forme d'UNE SEULE LIGNE du verrou de marque (`sections.tsx` en porte la
 * forme empilée). Elle est réservée aux FONDS CLAIRS : le titre de la
 * section « Signature » et le pied de page.
 *
 *   · seul le mot « Red » du NOM porte la signature (`--color-brand`,
 *     semi-gras) : une touche fine, jamais toute la mention — « Ahmed »
 *     et « Cars » restent dans l'encre de la ligne qui les accueille ;
 *   · le tiret et la DEVISE restent dans l'encre de la ligne qui les
 *     accueille — la devise est traduite (`t.hero.tagline`), le nom non.
 *
 * Sur photographie ou sur l'encre, ce composant ne doit JAMAIS être posé :
 * le bordeaux de la charte n'y donnerait que ~1,5:1. C'est
 * `.sig-lockup--night` (rouge levé `--color-brand-night`) qui écrit là-bas.
 */
export function BrandSignatureLine({ className }: { className?: string }) {
  const { t } = useI18n();
  return (
    <span className={cn(className)}>
      <span className="sig-stamp" dir="ltr">
        <BrandNameText name={BRAND_SIGNATURE} />
      </span>
      <span aria-hidden="true"> — </span>
      {t.hero.tagline}
    </span>
  );
}
