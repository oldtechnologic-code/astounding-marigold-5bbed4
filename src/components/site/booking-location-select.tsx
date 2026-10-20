"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, MapPin, X } from "lucide-react";
import { bookingLocationGroups } from "@/lib/content";
import { useI18n } from "@/components/site/i18n-provider";

/**
 * SÉLECTEUR DE LIEU — feuille mobile / menu desktop.
 *
 * PRÉSENTATION SEULE : la valeur échangée reste l'index du lieu
 * (`onChange(value)`), exactement comme avant. Le libellé long envoyé à
 * l'API est reconstruit par l'appelant à partir de cet index.
 *
 * · < 768 px : feuille (bottom sheet) avec fond assombri, poignée, titre
 *   = libellé du champ, croix, focus piégé, `aria-modal`.
 * · ≥ 768 px : menu déroulant sous le champ, largeur du champ.
 * · Les deux partagent les mêmes lignes (56 px, 16 px / 400).
 * · Choisir ferme immédiatement et rend le focus au champ.
 */

export type BookingLocationOption = {
  value: string;
  /** Libellé complet (valeur envoyée) — jamais tronqué côté données. */
  label: string;
  /** Nom court affiché dans la liste (même lieu, ville en titre). */
  short?: string;
  /** Ville du lieu (titre de groupe). Absent = ligne hors groupe. */
  city?: string;
};

type Row =
  | { kind: "group"; label: string }
  | { kind: "option"; index: number };

const CLOSE_MS = 200;

export function BookingLocationSelect({
  id,
  label,
  value,
  options,
  onChange,
  invalid,
  describedBy,
  takenValue,
}: {
  id: string;
  label: string;
  options: BookingLocationOption[];
  value: string;
  onChange: (value: string) => void;
  invalid?: boolean;
  describedBy?: string;
  /** Valeur déjà choisie dans l'autre champ : visible, grisée, cliquable. */
  takenValue?: string;
}) {
  const { t } = useI18n();
  const [mounted, setMounted] = useState(false);
  const [shown, setShown] = useState(false);
  const [isSheet, setIsSheet] = useState(false);
  const [active, setActive] = useState(0);

  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const closeTimer = useRef<number | undefined>(undefined);

  const selected = options.findIndex((option) => option.value === value);

  /* Regroupement par ville — l'appartenance se lit sur la VALEUR du lieu
     (index stable de `pickupLocations`), jamais sur la position dans la
     liste : le champ « restitution » est filtré et réordonné, les groupes
     restent donc justes. Les lignes sans ville (« Même lieu ») passent
     d'abord, sans titre. */
  const { rows, order } = useMemo(() => {
    const built: Row[] = [];
    const placed = new Set<number>();
    const byValue = new Map(options.map((option, index) => [option.value, index] as const));

    options.forEach((option, index) => {
      if (!option.city) {
        built.push({ kind: "option", index });
        placed.add(index);
      }
    });

    for (const indices of bookingLocationGroups) {
      const inside = indices
        .map((locationIndex) => byValue.get(String(locationIndex)))
        .filter((index): index is number => index !== undefined && Boolean(options[index]?.city));
      if (inside.length === 0) continue;
      built.push({ kind: "group", label: options[inside[0]].city as string });
      for (const index of inside) {
        built.push({ kind: "option", index });
        placed.add(index);
      }
    }

    options.forEach((option, index) => {
      if (!placed.has(index)) built.push({ kind: "option", index });
    });

    return {
      rows: built,
      order: built.filter((row): row is { kind: "option"; index: number } => row.kind === "option").map((row) => row.index),
    };
  }, [options]);

  /* Mobile ou desktop : décidé au montage puis au redimensionnement. */
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const sync = () => setIsSheet(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  /* Entrée : montage puis passage à l'état ouvert (transition CSS). */
  useEffect(() => {
    if (!mounted) return;
    const raf = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(raf);
  }, [mounted]);

  const openList = useCallback(() => {
    window.clearTimeout(closeTimer.current);
    setActive(selected >= 0 ? selected : 0);
    setMounted(true);
  }, [selected]);

  const close = useCallback((focusBack = true) => {
    setShown(false);
    window.clearTimeout(closeTimer.current);
    const finish = () => {
      setMounted(false);
      if (focusBack) triggerRef.current?.focus({ preventScroll: true });
    };
    // La feuille a une sortie animée (200 ms) ; le menu desktop se ferme net.
    if (!isSheet) {
      finish();
      return;
    }
    closeTimer.current = window.setTimeout(finish, CLOSE_MS);
  }, [isSheet]);

  /* Desktop : fermeture au clic extérieur (la feuille a son fond). */
  useEffect(() => {
    if (!mounted || isSheet) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) close(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [mounted, isSheet, close]);

  /* Le fond ne défile plus pendant la feuille (aucun saut de mise en page). */
  useEffect(() => {
    if (!(mounted && isSheet)) return;
    const { body, documentElement } = document;
    const previousOverflow = body.style.overflow;
    const previousPadding = body.style.paddingInlineEnd;
    const gap = window.innerWidth - documentElement.clientWidth;
    body.style.overflow = "hidden";
    if (gap > 0) body.style.paddingInlineEnd = `${gap}px`;
    return () => {
      body.style.overflow = previousOverflow;
      body.style.paddingInlineEnd = previousPadding;
    };
  }, [mounted, isSheet]);

  /* Focus initial dans la liste ; restauration ensuite via close(). */
  useEffect(() => {
    if (!mounted) return;
    const node = isSheet ? closeRef.current : listRef.current;
    node?.focus({ preventScroll: true });
  }, [mounted, isSheet]);

  useEffect(() => () => window.clearTimeout(closeTimer.current), []);

  const choose = (index: number) => {
    const option = options[index];
    if (!option) return;
    onChange(option.value);
    close(true);
  };

  const step = (delta: number) => {
    const position = order.indexOf(active);
    const length = order.length;
    if (length === 0) return;
    const next = position === -1 ? 0 : (position + delta + length) % length;
    setActive(order[next]);
  };

  const onListKeyDown = (event: React.KeyboardEvent) => {
    switch (event.key) {
      case "ArrowDown": event.preventDefault(); step(1); break;
      case "ArrowUp": event.preventDefault(); step(-1); break;
      case "Home": event.preventDefault(); if (order.length) setActive(order[0]); break;
      case "End": event.preventDefault(); if (order.length) setActive(order[order.length - 1]); break;
      case "Enter":
      case " ": event.preventDefault(); choose(active); break;
      case "Escape": event.preventDefault(); event.stopPropagation(); close(true); break;
      default: break;
    }
  };

  /* Ligne active : défilement interne uniquement si nécessaire. */
  useEffect(() => {
    if (!mounted) return;
    const node = listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`);
    node?.scrollIntoView({ block: "nearest" });
  }, [mounted, active]);

  const listId = `${id}-listbox`;
  const titleId = `${id}-sheet-title`;

  const list = (
    <ul
      ref={listRef}
      id={listId}
      className="booking-location__menu"
      role="listbox"
      tabIndex={-1}
      aria-labelledby={`${id}-label`}
      aria-activedescendant={`${id}-option-${active}`}
      onKeyDown={onListKeyDown}
    >
      {rows.map((row, rowIndex) =>
        row.kind === "group" ? (
          <li key={`g-${row.label}-${rowIndex}`} role="presentation" className="booking-location__group">
            {row.label}
          </li>
        ) : (
          (() => {
            const option = options[row.index];
            if (!option) return null;
            const isSelected = option.value === value;
            const isTaken = takenValue !== undefined && option.value === takenValue && !isSelected;
            return (
              <li
                key={option.value}
                id={`${id}-option-${row.index}`}
                role="option"
                data-index={row.index}
                aria-selected={isSelected}
                aria-disabled={false}
                data-active={row.index === active}
                data-taken={isTaken || undefined}
                className="booking-location__option"
                onPointerMove={() => setActive(row.index)}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => choose(row.index)}
              >
                <span className="booking-location__option-text">{option.short ?? option.label}</span>
                <span className="booking-location__mark" aria-hidden="true">
                  {isSelected && <Check size={16} strokeWidth={2.5} />}
                </span>
              </li>
            );
          })()
        ),
      )}
    </ul>
  );

  const layer = mounted ? (
    isSheet ? (
      createPortal(
        <div
          className={`booking-location-layer${shown ? " is-open" : ""}`}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.preventDefault();
              close(true);
              return;
            }
            // Focus piégé dans la feuille : croix ⇄ liste.
            if (event.key === "Tab") {
              event.preventDefault();
              const onClose = document.activeElement === closeRef.current;
              (onClose ? listRef.current : closeRef.current)?.focus({ preventScroll: true });
            }
          }}
        >
          <div className="booking-location-layer__backdrop" aria-hidden="true" onClick={() => close(true)} />
          <div className="booking-location-sheet" role="dialog" aria-modal="true" aria-labelledby={titleId}>
            <span className="booking-location-sheet__handle" aria-hidden="true" />
            <div className="booking-location-sheet__head">
              <h2 id={titleId} className="booking-location-sheet__title">{label}</h2>
              <button
                ref={closeRef}
                type="button"
                className="booking-location-sheet__close"
                aria-label={t.common.close}
                onClick={() => close(true)}
              >
                <X size={20} strokeWidth={2} aria-hidden="true" />
              </button>
            </div>
            {list}
          </div>
        </div>,
        document.body,
      )
    ) : (
      list
    )
  ) : null;

  return (
    <div ref={rootRef} className="booking-location" data-open={mounted || undefined}>
      <div className="booking-location__field">
        <button
          ref={triggerRef}
          id={id}
          type="button"
          className="booking-location__trigger"
          aria-haspopup={isSheet ? "dialog" : "listbox"}
          aria-expanded={mounted}
          aria-controls={mounted ? listId : undefined}
          aria-labelledby={`${id}-label ${id}-value`}
          aria-invalid={invalid}
          aria-describedby={describedBy}
          onClick={() => (mounted ? close(true) : openList())}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              event.preventDefault();
              if (!mounted) {
                setActive(selected >= 0 ? selected : 0);
                setMounted(true);
              } else {
                step(event.key === "ArrowDown" ? 1 : -1);
              }
            }
          }}
        >
          <MapPin className="booking-location__pin" size={18} aria-hidden="true" />
          <span className="booking-location__texts">
            <span id={`${id}-label`} className="booking-onboarding__label">{label}</span>
            <span id={`${id}-value`} className="booking-location__value" key={value}>
              {options[selected]?.label}
            </span>
          </span>
          <ChevronDown className="booking-location__chevron" size={16} strokeWidth={2} aria-hidden="true" />
        </button>
      </div>
      {layer}
    </div>
  );
}
