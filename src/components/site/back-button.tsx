"use client";

import { ArrowLeft } from "lucide-react";
import { useI18n } from "@/components/site/i18n-provider";
import { cn } from "@/lib/utils";

/**
 * Composant unique `BackButton` pour tout le parcours de réservation
 * (carte d'accueil, liste de résultats, page de réservation).
 *
 * - Deux variantes : `"top"` (au-dessus du titre d'étape) et `"bottom"` (barre d'action / pied de liste)
 * - Deux thèmes : `"light"` (texte/icône noirs sur fond clair) et `"dark"` (texte/icône blancs sur fond sombre)
 */
export function BackButton({
  variant,
  theme = "light",
  onClick,
  label,
  stepName,
  ariaLabel,
  fullWidth = false,
  disabled = false,
  className,
}: {
  variant: "top" | "bottom";
  theme?: "light" | "dark";
  onClick: () => void;
  label?: string;
  stepName?: string;
  ariaLabel: string;
  fullWidth?: boolean;
  disabled?: boolean;
  className?: string;
}) {
  const { t } = useI18n();
  const displayLabel = label ?? t.booking.wizard.back;

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      data-theme={theme}
      className={cn(
        "booking-back-btn",
        variant === "top" ? "booking-back-btn--top" : "booking-back-btn--bottom",
        theme === "dark" ? "booking-back-btn--dark" : "booking-back-btn--light",
        fullWidth && "booking-back-btn--full",
        className,
      )}
    >
      <ArrowLeft
        className="booking-back-btn__icon rtl:rotate-180"
        size={20}
        strokeWidth={2}
        aria-hidden="true"
      />
      <span className="booking-back-btn__label">
        <span>{displayLabel}</span>
        {stepName ? (
          <span className="booking-back-btn__step" aria-hidden="true">
            {" · "}
            {stepName}
          </span>
        ) : null}
      </span>
    </button>
  );
}
