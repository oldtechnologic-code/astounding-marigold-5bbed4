"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, MapPin } from "lucide-react";

/** Controlled location value; only opening and keyboard focus are local UI state. */
export function BookingLocationSelect({ id, label, value, options, onChange, invalid, describedBy }: {
  id: string;
  label: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
  invalid?: boolean;
  describedBy?: string;
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const selected = options.findIndex((option) => option.value === value);

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    listRef.current?.focus({ preventScroll: true });
    return () => document.removeEventListener("pointerdown", closeOutside);
  }, [open]);

  useEffect(() => {
    if (open) listRef.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  const close = () => {
    setOpen(false);
    triggerRef.current?.focus({ preventScroll: true });
  };
  const choose = (index: number) => {
    if (!options[index]) return;
    onChange(options[index].value);
    close();
  };

  return (
    <div
      ref={rootRef}
      className="booking-location"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          event.preventDefault();
          event.stopPropagation();
          close();
        }
      }}
    >
      {/* Le bloc gris « champ » (libellé + valeur alignés sur une colonne,
          à droite de l'icône centrée verticalement) : seul le VISUEL
          change, la liste et les rôles ARIA restent intacts. */}
      <div className="booking-location__field">
        <button
          ref={triggerRef}
          id={id}
          type="button"
          className="booking-location__trigger"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={open ? `${id}-listbox` : undefined}
          aria-labelledby={`${id}-label ${id}-value`}
          aria-invalid={invalid}
          aria-describedby={describedBy}
          onClick={() => {
            setActive(Math.max(0, selected));
            setOpen(!open);
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              event.preventDefault();
              setActive(selected >= 0 ? selected : event.key === "ArrowUp" ? options.length - 1 : 0);
              setOpen(true);
            }
          }}
        >
          <MapPin className="booking-location__pin" size={18} aria-hidden="true" />
          <span className="booking-location__texts">
            <span id={`${id}-label`} className="booking-onboarding__label">{label}</span>
            <span id={`${id}-value`} className="booking-location__value">{options[selected]?.label}</span>
          </span>
          <ChevronDown className="booking-location__chevron" size={16} strokeWidth={2} aria-hidden="true" />
        </button>
      </div>
      {open && (
        <ul
          ref={listRef}
          id={`${id}-listbox`}
          className="booking-location__list"
          role="listbox"
          tabIndex={-1}
          aria-labelledby={`${id}-label`}
          aria-activedescendant={`${id}-option-${active}`}
          onKeyDown={(event) => {
            let next = active;
            switch (event.key) {
              case "ArrowDown": next = (active + 1) % options.length; break;
              case "ArrowUp": next = (active - 1 + options.length) % options.length; break;
              case "Home": next = 0; break;
              case "End": next = options.length - 1; break;
              case "Enter":
              case " ": event.preventDefault(); choose(active); return;
              default: return;
            }
            event.preventDefault();
            setActive(next);
          }}
        >
          {options.map((option, index) => (
            <li
              key={option.value}
              id={`${id}-option-${index}`}
              role="option"
              aria-selected={option.value === value}
              data-active={index === active}
              className="booking-location__option"
              onPointerMove={() => setActive(index)}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => choose(index)}
            >
              <span className="booking-location__mark" aria-hidden="true">
                {option.value === value && <Check size={11} strokeWidth={3} />}
              </span>
              <span>{option.label}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
