"use client";

import { useI18n } from "@/components/site/i18n-provider";
import { cn } from "@/lib/utils";

/**
 * Sélecteur de langue — FR / AR toggle clair, état actif visible.
 * Remplace l'ancien bouton circulaire \"AR\" ambigu par un segmented
 * control lisible : drapeau implicite via code langue, actif en rouge
 * ou blanc selon le fond.
 */
export function LangSwitcher({
  className,
  tone = "light",
}: {
  className?: string;
  tone?: "light" | "dark";
}) {
  const { locale, setLocale } = useI18n();

  const isDark = tone === "dark";

  return (
    <div
      className={cn(
        "inline-flex items-center gap-0 rounded-full border p-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] backdrop-blur-sm",
        isDark
          ? "border-white/15 bg-white/[0.06]"
          : "border-black/10 bg-white",
        className
      )}
      role="group"
      aria-label="Language switcher FR / AR"
    >
      <button
        type="button"
        onClick={() => setLocale("fr")}
        aria-label="Français"
        aria-pressed={locale === "fr"}
        className={cn(
          "inline-flex h-8 min-w-[2rem] items-center justify-center rounded-full px-2.5 text-[11px] font-bold tracking-[0.04em] transition-all duration-200 sm:h-9 sm:min-w-[2.2rem] sm:px-3",
          locale === "fr"
            ? isDark
              ? "bg-white text-ink shadow-sm"
              : "bg-ink text-white shadow-sm"
            : isDark
              ? "text-white/60 hover:text-white"
              : "text-foreground-faint hover:text-foreground"
        )}
      >
        FR
      </button>
      <span
        className={cn(
          "mx-0.5 text-[10px] font-light",
          isDark ? "text-white/25" : "text-black/20"
        )}
        aria-hidden="true"
      >
        /
      </span>
      <button
        type="button"
        onClick={() => setLocale("ar")}
        aria-label="العربية"
        aria-pressed={locale === "ar"}
        className={cn(
          "inline-flex h-8 min-w-[2rem] items-center justify-center rounded-full px-2.5 text-[11px] font-bold tracking-[0.04em] transition-all duration-200 sm:h-9 sm:min-w-[2.2rem] sm:px-3",
          locale === "ar"
            ? isDark
              ? "bg-white text-ink shadow-sm"
              : "bg-ink text-white shadow-sm"
            : isDark
              ? "text-white/60 hover:text-white"
              : "text-foreground-faint hover:text-foreground"
        )}
      >
        AR
      </button>
    </div>
  );
}
