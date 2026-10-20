"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { ProQuoteForm } from "@/components/site/pro-quote-form";
import { CollapsibleCard } from "@/components/site/collapsible-card";
import { useI18n } from "@/components/site/i18n-provider";
import { cn } from "@/lib/utils";

/**
 * CARTE « VOTRE DEVIS EN 1 MINUTE » — accordéon accessible.
 *
 * LE PROBLÈME RÉSOLU : le formulaire était toujours déplié, ce qui
 * allongeait inutilement la page et faisait doublon avec le bouton
 * « Demander un devis Pro » du héros. La carte se présente repliée
 * (titre + sous-titre + UNE pilule « Demander un devis Pro ») ; le
 * formulaire se déplie au tap.
 *
 * COMPORTEMENT PARTAGÉ : l'état, l'`aria-expanded`, l'animation de
 * hauteur, l'`inert`, la mise en vue, le focus et l'ouverture par ancre
 * ou paramètre viennent de `CollapsibleCard` — le même composant que le
 * configurateur « Trouvez votre voiture idéale ». Ce fichier ne garde que
 * l'HABILLAGE du devis : son en-tête, sa pilule blanche, sa confirmation.
 *
 * LOGIQUE DU FORMULAIRE INCHANGÉE : `ProQuoteForm` garde ses champs, sa
 * validation, son endpoint et ses états. Seuls deux points sont ajoutés :
 * le libellé du bouton d'envoi (« Envoyer ma demande ») et un callback
 * `onSent` qui replie la carte en affichant la confirmation ici.
 */
export function ProQuotePanel() {
  const { t } = useI18n();
  const f = t.pro.form;

  const [open, setOpen] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const successRef = useRef<HTMLParagraphElement>(null);

  /* Envoi réussi : confirmation affichée ici, carte repliée. Le focus
     passe au message (le formulaire replié est `inert` et le bouton
     d'ouverture disparaît : plus rien à demander). */
  const handleSent = (company: string) => {
    setSentTo(company);
    setOpen(false);
  };

  useEffect(() => {
    if (!sentTo) return;
    successRef.current?.focus({ preventScroll: true });
  }, [sentTo]);

  return (
    <CollapsibleCard
      id="pro-quote-form"
      className="pro-form-container pro-quote scroll-mt-[calc(var(--header-h)+1rem)]"
      open={open}
      onOpenChange={setOpen}
      stateClassName={sentTo ? "is-sent" : undefined}
      autoOpenAnchors={["pro-quote-form", "devis"]}
      autoOpenParams={["devis", "quote"]}
      openOnDesktop
      panelClassName="pro-quote__panel"
      innerClassName="pro-quote__panel-inner"
    >
      {({ open: isOpen, toggle, triggerProps, renderPanel }) => (
        <>
          <div className="pro-quote__head">
            <h2 className="pro-form-title arc-block-title text-white">{t.pro.formTitle}</h2>
            <p className="pro-form-desc">{t.pro.formDesc}</p>

            {sentTo && (
              <p ref={successRef} className="pro-quote__success" role="status" tabIndex={-1}>
                <strong>{f.sent}</strong> {f.sentDesc.replace("{company}", sentTo)}
              </p>
            )}

            {/* UN SEUL bouton de devis par écran : replié → « Demander un
                devis Pro » (pilule blanche) ; ouvert → « Fermer » (lien
                discret). Le chevron reste l'indice visuel des deux états.
                Replié, le pseudo-élément du bouton couvre toute la partie
                haute : taper la carte revient à taper le bouton (un seul
                contrôle, aucun gestionnaire de clic sur un <div>). */}
            {!sentTo && (
              <button
                {...triggerProps}
                onClick={(event) => {
                  event.stopPropagation();
                  toggle();
                }}
                className={cn("pro-quote__cta", isOpen && "pro-quote__cta--ghost")}
              >
                {isOpen ? t.common.close : t.pro.cta}
                <ChevronDown className="pro-quote__chevron" size={18} strokeWidth={2} aria-hidden="true" />
              </button>
            )}
          </div>

          {renderPanel(
            <div className="pro-quote__body">
              <ProQuoteForm onSent={handleSent} />
            </div>,
          )}
        </>
      )}
    </CollapsibleCard>
  );
}
