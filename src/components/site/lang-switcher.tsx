"use client";

import { useI18n } from "@/components/site/i18n-provider";
import { cn } from "@/lib/utils";

/**
 * Sélecteur de langue — contrôle segmenté TEXTUEL « FR | العربية ».
 *
 * Un drapeau n'est pas une langue : plus aucun drapeau, et l'arabe
 * s'écrit EN ARABE. Chaque libellé porte son attribut `lang` pour que
 * lecteurs d'écran et correcteurs typographiques appliquent la bonne
 * prononciation et les bonnes coupures. Cibles tactiles de 44 px,
 * état actif franc (pilule ivoire), aucun miroir en RTL : l'ordre
 * FR | العربية reste celui-ci dans les deux directions.
 * La logique (useI18n → setLocale, cookie, dir) est inchangée.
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

  const option = (active: boolean) =>
    cn(
      "inline-flex h-11 min-w-11 items-center justify-center rounded-full px-3 text-[13px] font-bold transition-colors duration-200",
      active
        ? isDark
          ? "bg-ivory text-ink"
          : "bg-ink text-ivory"
        : isDark
          ? "text-ivory/70 hover:text-ivory"
          : "text-foreground-faint hover:text-foreground",
    );

  return (
    <div
      className={cn(
        "inline-flex items-center gap-0.5 rounded-full border p-0.5 backdrop-blur-sm",
        isDark ? "border-ivory/20 bg-ink/35" : "border-black/10 bg-white",
        className,
      )}
      role="group"
      aria-label="Language switcher FR / العربية"
    >
      <button
        type="button"
        onClick={() => setLocale("fr")}
        aria-pressed={locale === "fr"}
        className={option(locale === "fr")}
      >
        <span lang="fr">FR</span>
      </button>
      <span
        className={cn("text-[11px] font-light", isDark ? "text-ivory/30" : "text-black/20")}
        aria-hidden="true"
      >
        |
      </span>
      <button
        type="button"
        onClick={() => setLocale("ar")}
        aria-pressed={locale === "ar"}
        className={option(locale === "ar")}
      >
        <span lang="ar">العربية</span>
      </button>
    </div>
  );
}
