"use client";

import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import { ChevronDown } from "lucide-react";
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

const LANG_OPTIONS = [
  { code: "fr" as const, short: "FR", label: "Français", src: "/flags/fr.svg" },
  { code: "ar" as const, short: "AR", label: "العربية", src: "/flags/ma.svg" },
  { code: "en" as const, short: "EN", label: "English", src: "/flags/gb.svg" },
];
const options = LANG_OPTIONS;

/** Variante compacte : bouton « FR ▾ » + liste de 3 langues (aria-expanded, Échap, clic extérieur). */
function CompactLangSwitcher({ className }: { className?: string }) {
  const { t, locale, setLocale } = useI18n();
  const [open, setOpen] = useState(false);
  /** Position de la liste : rendue dans <body> (la pilule de l'en-tête rogne son contenu). */
  const [place, setPlace] = useState<CSSProperties | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const listRef = useRef<HTMLUListElement | null>(null);
  const listId = useId();
  const current = LANG_OPTIONS.find((o) => o.code === locale) ?? LANG_OPTIONS[0];

  useEffect(() => {
    if (!open) return;
    // Placement sous le bouton, recalculé au défilement / redimensionnement
    // (la barre d'adresse mobile qui se replie ne doit pas fermer la liste).
    const place = () => {
      const button = buttonRef.current;
      if (!button) return;
      const r = button.getBoundingClientRect();
      const rtl = getComputedStyle(button).direction === "rtl";
      setPlace(rtl ? { top: r.bottom + 8, left: r.left } : { top: r.bottom + 8, right: window.innerWidth - r.right });
    };
    place();
    const close = () => setOpen(false);
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!rootRef.current?.contains(target) && !listRef.current?.contains(target)) close();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        close();
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, { passive: true });
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place);
    };
  }, [open]);

  return (
    <div ref={rootRef} className={cn("lang-compact", className)}>
      <button
        ref={buttonRef}
        type="button"
        className="lang-compact__btn"
        aria-label={`${t.common.a11yLangue} : ${current.label}`}
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((v) => !v)}
      >
        <Flag src={current.src} />
        <span className="lang-compact__code">{current.short}</span>
        <ChevronDown className="lang-compact__chevron" aria-hidden="true" />
      </button>
      {open && place && createPortal(
        <ul ref={listRef} id={listId} className="lang-compact__list" style={place} role="group" aria-label={t.common.a11yLangue}>
          {LANG_OPTIONS.map((o) => (
            <li key={o.code}>
              <button
                type="button"
                className="lang-compact__option"
                lang={o.code}
                aria-pressed={locale === o.code}
                aria-current={locale === o.code ? "true" : undefined}
                onClick={() => {
                  setLocale(o.code);
                  setOpen(false);
                }}
              >
                <Flag src={o.src} />
                <span>{o.label}</span>
              </button>
            </li>
          ))}
        </ul>,
        document.body,
      )}
    </div>
  );
}

export function LangSwitcher({
  className,
  tone = "light",
  variant = "plain",
}: {
  className?: string;
  tone?: "light" | "dark";
  /** `segmented` : les drapeaux sur la barre mobile. `compact` : un seul
   *  bouton « FR ▾ » ouvrant la liste des langues (très petits écrans,
   *  voir mobile-nav.css — la barre affiche l'une OU l'autre variante). */
  variant?: "plain" | "segmented" | "compact";
}) {
  const { t, locale, setLocale } = useI18n();

  if (variant === "compact") return <CompactLangSwitcher className={className} />;

  return (
    <div
      className={cn(
        "lang-flags",
        tone === "dark" ? "lang-flags--dark" : "lang-flags--light",
        variant === "segmented" && "lang-flags--segmented",
        className,
      )}
      role="group"
      aria-label={t.common.a11yLangue}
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
          {/* Code langue — présentation seule (atelier.css). */}
          <span className="lang-flag__code" aria-hidden="true">{o.short}</span>
        </button>
      ))}
    </div>
  );
}
