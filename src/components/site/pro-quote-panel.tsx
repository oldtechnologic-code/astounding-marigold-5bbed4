"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { ProQuoteForm } from "@/components/site/pro-quote-form";
import { useI18n } from "@/components/site/i18n-provider";
import { cn } from "@/lib/utils";

/**
 * CARTE « VOTRE DEVIS EN 1 MINUTE » — accordéon accessible.
 *
 * LE PROBLÈME RÉSOLU : le formulaire était toujours déplié, ce qui
 * allongeait inutilement la page et faisait doublon avec le bouton
 * « Demander un devis Pro » du héros. Désormais, la carte se présente
 * repliée (titre + sous-titre + UNE pilule « Demander un devis Pro ») ;
 * le formulaire se déplie au tap, avec une animation de hauteur et
 * d'opacité (280 ms), le chevron pivote, la carte vient dans la vue et
 * le focus passe au premier champ.
 *
 * LOGIQUE DU FORMULAIRE INCHANGÉE : `ProQuoteForm` garde ses champs, sa
 * validation, son endpoint et ses états. Seuls deux points sont ajoutés :
 * le libellé du bouton d'envoi (« Envoyer ma demande ») et un callback
 * `onSent` qui replie la carte en affichant la confirmation ici.
 *
 * OUVERTURE AUTOMATIQUE : `#pro-quote-form`, `#devis`, ou `?devis=1` /
 * `?quote=1` (liens venus d'autres pages du site). Sur desktop, la carte
 * peut rester ouverte d'emblée (≥ 1024 px).
 */
const DESKTOP_QUERY = "(min-width: 1024px)";
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

/** Vrai si l'URL demande explicitement le devis (ancre ou paramètre). */
function urlAsksForQuote(): boolean {
  const hash = window.location.hash.replace(/^#/, "").toLowerCase();
  if (hash === "pro-quote-form" || hash === "devis") return true;
  const params = new URLSearchParams(window.location.search);
  return params.get("devis") === "1" || params.get("quote") === "1";
}

export function ProQuotePanel() {
  const { t } = useI18n();
  const f = t.pro.form;

  const [open, setOpen] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const cardRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const successRef = useRef<HTMLParagraphElement>(null);
  /** Vrai quand le dépliage doit amener la carte dans la vue + focus. */
  const focusOnOpen = useRef(false);

  const panelId = useId();

  const expand = useCallback((withFocus: boolean) => {
    focusOnOpen.current = withFocus;
    setOpen(true);
  }, []);

  /* 1. État initial : ancre / paramètre, sinon desktop ouvert d'emblée.
        On écoute aussi `hashchange` (lien vers #pro-quote-form depuis une
        autre section de la même page). */
  useEffect(() => {
    if (urlAsksForQuote()) {
      expand(true);
    } else if (window.matchMedia(DESKTOP_QUERY).matches) {
      setOpen(true);
    }

    const onHashChange = () => {
      if (urlAsksForQuote()) expand(true);
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, [expand]);

  /* 2. Après dépliage : la carte vient dans la vue, le focus passe au
        premier champ (une seule fois, jamais au chargement desktop). */
  useEffect(() => {
    if (!open || !focusOnOpen.current) return;
    focusOnOpen.current = false;

    const card = cardRef.current;
    if (!card) return;
    const reduce = window.matchMedia(REDUCED_MOTION_QUERY).matches;
    card.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });

    const timer = window.setTimeout(
      () => {
        card.querySelector<HTMLElement>("input, select, textarea")?.focus({ preventScroll: true });
      },
      reduce ? 0 : 240,
    );
    return () => window.clearTimeout(timer);
  }, [open]);

  const toggle = () => {
    if (open) {
      setOpen(false);
      return;
    }
    expand(true);
  };

  /* 3. Envoi réussi : confirmation affichée ici, carte repliée. Le focus
        passe au message (le formulaire replié est `inert` et le bouton
        d'ouverture disparaît : plus rien à demander). */
  const handleSent = (company: string) => {
    setSentTo(company);
    focusOnOpen.current = false;
    setOpen(false);
  };

  useEffect(() => {
    if (!sentTo) return;
    successRef.current?.focus({ preventScroll: true });
  }, [sentTo]);

  return (
    <div
      id="pro-quote-form"
      ref={cardRef}
      className={cn(
        "pro-form-container pro-quote scroll-mt-[calc(var(--header-h)+1rem)]",
        open && "is-open",
        sentTo && "is-sent",
      )}
    >
      <div className="pro-quote__head">
        <h2 className="pro-form-title arc-block-title text-white">{t.pro.formTitle}</h2>
        <p className="pro-form-desc">{t.pro.formDesc}</p>

        {sentTo && (
          <p ref={successRef} className="pro-quote__success" role="status" tabIndex={-1}>
            <strong>{f.sent}</strong> {f.sentDesc.replace("{company}", sentTo)}
          </p>
        )}

        {/* UN SEUL bouton de devis par écran : replié → « Demander un devis
            Pro » (pilule blanche) ; ouvert → « Fermer » (lien discret).
            Le chevron reste l'indice visuel des deux états. Replié, le
            pseudo-élément du bouton couvre toute la partie haute : taper
            la carte revient à taper le bouton (un seul contrôle, aucun
            gestionnaire de clic sur un <div>). */}
        {!sentTo && (
          <button
            ref={buttonRef}
            type="button"
            className={cn("pro-quote__cta", open && "pro-quote__cta--ghost")}
            aria-expanded={open}
            aria-controls={panelId}
            onClick={toggle}
          >
            {open ? t.common.close : t.pro.cta}
            <ChevronDown className="pro-quote__chevron" size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        )}
      </div>

      <div id={panelId} className="pro-quote__panel" inert={!open}>
        <div className="pro-quote__panel-inner">
          <div className="pro-quote__body">
            <ProQuoteForm onSent={handleSent} />
          </div>
        </div>
      </div>
    </div>
  );
}
