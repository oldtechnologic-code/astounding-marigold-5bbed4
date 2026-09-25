"use client";

import { useI18n } from "@/components/site/i18n-provider";
import { cn } from "@/lib/utils";

/**
 * Sélecteur de langue — FR / AR toggle clair, état actif visible.
 * Chaque option marie un drapeau SVG (fichier vectoriel statique dans
 * /public/flags — rendu net sur tous les écrans et à toutes les
 * densités, même à 18 × 12 px sur mobile) et son code langue :
 * l'icône seule serait ambiguë, le code seul était froid.
 * La logique (useI18n → setLocale, cookie, dir) et le style pilule
 * restent inchangés.
 */

/**
 * Drapeau 3:2 — coins adoucis et filet discret : sans lui, la bande
 * blanche du drapeau français disparaîtrait sur le fond blanc du
 * bouton actif (tone sombre) comme sur la pilule claire.
 * SVG local servi tel quel : l'optimiseur next/image ne traite pas
 * ce format, d'où la balise <img> assumée.
 */
function Flag({ src, alt }: { src: string; alt: string }) {
  return (
    /* eslint-disable-next-line @next/next/no-img-element -- SVG statique local, hors optimiseur */
    <img
      src={src}
      alt={alt}
      width={21}
      height={14}
      className="h-3 w-[18px] shrink-0 rounded-[2px] object-cover ring-1 ring-black/20 sm:h-3.5 sm:w-[21px]"
    />
  );
}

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
          "inline-flex h-8 min-w-[2rem] items-center justify-center gap-1 rounded-full px-2 text-[11px] font-bold tracking-[0.04em] transition-all duration-200 sm:h-9 sm:min-w-[2.2rem] sm:gap-1.5 sm:px-2.5",
          locale === "fr"
            ? isDark
              ? "bg-white text-ink shadow-sm"
              : "bg-ink text-white shadow-sm"
            : isDark
              ? "text-white/60 hover:text-white"
              : "text-foreground-faint hover:text-foreground"
        )}
      >
        <Flag src="/flags/fr.svg" alt="Français" />
        <span>FR</span>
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
          "inline-flex h-8 min-w-[2rem] items-center justify-center gap-1 rounded-full px-2 text-[11px] font-bold tracking-[0.04em] transition-all duration-200 sm:h-9 sm:min-w-[2.2rem] sm:gap-1.5 sm:px-2.5",
          locale === "ar"
            ? isDark
              ? "bg-white text-ink shadow-sm"
              : "bg-ink text-white shadow-sm"
            : isDark
              ? "text-white/60 hover:text-white"
              : "text-foreground-faint hover:text-foreground"
        )}
      >
        <Flag src="/flags/ma.svg" alt="العربية" />
        <span>AR</span>
      </button>
    </div>
  );
}
