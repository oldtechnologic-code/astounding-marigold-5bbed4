"use client";

import { useEffect, useRef, useState } from "react";
import { Calendar, Clock } from "lucide-react";
import { cn } from "@/lib/utils";
import { useI18n } from "@/components/site/i18n-provider";
import { autoformatDate, autoformatTime, formatFrDate, parse24h, parseFrDate } from "@/lib/fr-datetime";

/**
 * CHAMPS DATE / HEURE — affichage français garanti.
 *
 * `<input type="date">` et `<input type="time">` s'affichent dans la langue
 * du NAVIGATEUR, pas dans celle de la page : un visiteur en locale en-US
 * voyait « 09/20/2026 » et « 9:00 AM » sur une interface entièrement
 * française, alors que les libellés annonçaient jj/mm/aaaa et 24 h.
 *
 * Ici la saisie visible est un champ texte que NOUS formatons (jj/mm/aaaa,
 * HH:MM 24 h) ; le sélecteur natif reste disponible derrière l'icône, via un
 * champ `date` / `time` invisible mais rendu. Les valeurs échangées avec les
 * formulaires restent `YYYY-MM-DD` et `HH:MM` : aucune logique métier, aucun
 * calcul de durée ni aucun appel d'API n'est modifié.
 */

type SharedProps = {
  id?: string;
  /** `YYYY-MM-DD` pour DateField, `HH:MM` pour TimeField. */
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  /** Optional UI hint; does not change parsing or the committed value. */
  onDraftEmptyChange?: (empty: boolean) => void;
  min?: string;
  max?: string;
  step?: number;
  disabled?: boolean;
  /** Transmis au champ visible (filet, état d'erreur…). */
  className?: string;
  "aria-label"?: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
};

const fieldBase =
  "h-11 w-full min-w-0 rounded-xl border border-border bg-surface pe-3 ps-10 text-[14px] font-medium tabular-nums text-foreground outline-none transition-all duration-150 ease-out placeholder:font-normal placeholder:text-foreground-faint/80 focus:border-ink/60 focus:ring-[3px] focus:ring-ink/12 lg:h-12 lg:pe-4 lg:ps-12 rtl:lg:pe-12 lg:text-[15px]";

const iconBtn =
  "absolute inset-y-0 start-0 z-10 flex w-10 items-center justify-center rounded-s-xl text-ink lg:w-11";

/* Champ masqué mais rendu : c'est le seul moyen d'ouvrir le sélecteur natif. */
const shadowInput = "pointer-events-none absolute start-0 top-0 h-px w-px opacity-0";

function openPicker(el: HTMLInputElement | null): void {
  if (!el) return;
  /* iOS Safari : `showPicker()` existe (ne lève pas d'erreur) mais ne
     présente RIEN tant que l'élément n'a pas été focalisé dans le même
     geste utilisateur — la roue native de date/heure n'apparaît qu'à la
     focalisation d'un champ, jamais via `showPicker()` seul. Si l'on
     n'appelle que `showPicker()` (avec `focus()` en secours seulement en
     cas d'exception), ce cas ne lève aucune exception sur iPhone/iPad :
     le secours n'est donc jamais exécuté et rien ne s'affiche en tapant
     sur l'icône.
     On inverse donc l'ordre : on focalise d'abord (ouvre la roue native
     sur iOS), puis on tente `showPicker()` pour Android/Chrome/desktop,
     qui ouvre explicitement le calendrier/l'horloge même si le focus
     seul ne suffit pas sur ces moteurs. Les deux appels restent
     synchrones dans le gestionnaire de clic, donc le geste utilisateur
     requis par les deux API est préservé. */
  try {
    el.focus({ preventScroll: true });
  } catch {
    el.focus();
  }
  try {
    el.showPicker?.();
  } catch {
    /* Pas disponible (iOS) ou déjà ouvert via focus() ci-dessus. */
  }
}

export function DateField({ value, onChange, onBlur, onDraftEmptyChange, className, min, max, ...props }: SharedProps) {
  const { t } = useI18n();
  const [text, setText] = useState(() => formatFrDate(value));
  const nativeRef = useRef<HTMLInputElement | null>(null);
  const lastIso = useRef(value);
  const currentValue = useRef(value);
  currentValue.current = value;
  /* Un élément `aria-hidden="true"` qui reçoit le focus est bloqué par
     certains moteurs (et provoque un avertissement d'accessibilité) :
     on ne masque le champ natif qu'au repos, jamais pendant qu'il porte
     le focus (c.-à-d. pendant que la roue/le calendrier iOS est ouvert). */
  const [nativeFocused, setNativeFocused] = useState(false);

  /* Valeur reprise par le parent (preset, recalage de la date de retour…). */
  useEffect(() => {
    if (value !== lastIso.current) {
      lastIso.current = value;
      setText(formatFrDate(value));
    }
  }, [value]);

  const emit = (next: string) => {
    lastIso.current = next;
    onChange(next);
  };

  return (
    <div className="relative">
      <button
        type="button"
        tabIndex={-1}
        onClick={() => openPicker(nativeRef.current)}
        aria-label={props["aria-label"] ?? "Ouvrir le calendrier"}
        className={iconBtn}
      >
        <Calendar className="h-[18px] w-[18px]" strokeWidth={2} aria-hidden="true" />
      </button>
      <input
        {...props}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        spellCheck={false}
        dir="ltr"
        maxLength={10}
        placeholder={t.a11y.datePlaceholder}
        value={text}
        onChange={(e) => {
          const next = autoformatDate(e.target.value);
          setText(next);
          onDraftEmptyChange?.(!next);
          const iso = parseFrDate(next);
          if (iso && iso !== lastIso.current) emit(iso);
        }}
        onBlur={() => {
          const iso = parseFrDate(text);
          setText(iso ? formatFrDate(iso) : formatFrDate(currentValue.current));
          onDraftEmptyChange?.(!iso && !currentValue.current);
          onBlur?.();
        }}
        className={cn(fieldBase, className)}
      />
      <input
        ref={nativeRef}
        type="date"
        tabIndex={-1}
        aria-hidden={nativeFocused ? undefined : "true"}
        value={value}
        min={min}
        max={max}
        onFocus={() => setNativeFocused(true)}
        onBlur={() => setNativeFocused(false)}
        onChange={(e) => {
          if (!e.target.value) return;
          onDraftEmptyChange?.(false);
          setText(formatFrDate(e.target.value));
          emit(e.target.value);
        }}
        className={shadowInput}
      />
    </div>
  );
}

export function TimeField({ value, onChange, onBlur, onDraftEmptyChange, className, min, max, step, ...props }: SharedProps) {
  const [text, setText] = useState(() => value);
  const nativeRef = useRef<HTMLInputElement | null>(null);
  const lastIso = useRef(value);
  const currentValue = useRef(value);
  currentValue.current = value;
  const [nativeFocused, setNativeFocused] = useState(false);

  useEffect(() => {
    if (value !== lastIso.current) {
      lastIso.current = value;
      setText(value);
    }
  }, [value]);

  const emit = (next: string) => {
    lastIso.current = next;
    onChange(next);
  };

  return (
    <div className="relative">
      <button
        type="button"
        tabIndex={-1}
        onClick={() => openPicker(nativeRef.current)}
        aria-label={props["aria-label"] ?? "Ouvrir le sélecteur d'heure"}
        className={iconBtn}
      >
        <Clock className="h-[18px] w-[18px]" strokeWidth={2} aria-hidden="true" />
      </button>
      <input
        {...props}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        spellCheck={false}
        dir="ltr"
        maxLength={5}
        placeholder="09:00"
        value={text}
        onChange={(e) => {
          const next = autoformatTime(e.target.value);
          setText(next);
          onDraftEmptyChange?.(!next);
          const hhmm = parse24h(next);
          if (hhmm && hhmm !== lastIso.current) emit(hhmm);
        }}
        onBlur={() => {
          const hhmm = parse24h(text);
          setText(hhmm ?? currentValue.current);
          onDraftEmptyChange?.(!hhmm && !currentValue.current);
          onBlur?.();
        }}
        className={cn(fieldBase, className)}
      />
      <input
        ref={nativeRef}
        type="time"
        tabIndex={-1}
        aria-hidden={nativeFocused ? undefined : "true"}
        value={value}
        min={min}
        max={max}
        step={step}
        onFocus={() => setNativeFocused(true)}
        onBlur={() => setNativeFocused(false)}
        onChange={(e) => {
          if (!e.target.value) return;
          onDraftEmptyChange?.(false);
          const hhmm = parse24h(e.target.value);
          if (!hhmm) return;
          setText(hhmm);
          emit(hhmm);
        }}
        className={shadowInput}
      />
    </div>
  );
}
