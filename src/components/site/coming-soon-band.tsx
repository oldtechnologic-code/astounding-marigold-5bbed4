"use client";

import { ArrowRight } from "lucide-react";
import { useI18n } from "@/components/site/i18n-provider";
import { WhatsAppGlyph } from "@/components/site/whatsapp-glyph";

const WHATSAPP_NUMBER = (process.env.NEXT_PUBLIC_WHATSAPP || "+212661412759").replace(/[^0-9]/g, "");

/**
 * BANDEAU « BIENTÔT DANS NOTRE FLOTTE » — UNE LIGNE, JAMAIS UNE SECTION.
 *
 * Le contenu est celui du visuel 03 du diaporama (`t.hero.comingSoon`) :
 * rien n'est réécrit, seul le RANG change. Le bandeau vit sous la carte
 * de réservation — il annonce la suite sans concurrencer le héros ni le
 * formulaire (voir `home-hierarchy` : classe `.coming-band`).
 *
 * Trois éléments sur une ligne : sur-titre · phrase · lien (le seul
 * lien « Voir la flotte » de la page reste celui du héros — aucune
 * destination ne disparaît).
 * Cible tactile : 44 px. Aucune icône décorative, aucun encadré.
 */
export function ComingSoonBand() {
  const { t } = useI18n();
  const cs = t.hero.comingSoon;
  const waHref = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(cs.whatsappMsg)}`;

  return (
    <aside className="coming-band" aria-label={cs.alt}>
      <div className="mx-auto flex max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="coming-band__inner">
          <p className="coming-band__eyebrow">{cs.kicker}</p>
          <p className="coming-band__text">
            <strong>
              {cs.title} {cs.titleAccent}
            </strong>{" "}
            {cs.text}
          </p>
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-tertiary coming-band__link"
          >
            <WhatsAppGlyph className="h-4 w-4 shrink-0" />
            {cs.cta}
            <ArrowRight className="rtl-flip" strokeWidth={1.8} aria-hidden="true" />
          </a>
        </div>
      </div>
    </aside>
  );
}
