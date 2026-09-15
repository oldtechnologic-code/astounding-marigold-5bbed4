"use client";

import { useI18n } from "@/components/site/i18n-provider";
import { cn } from "@/lib/utils";

/**
 * Sélecteur de langue — segmented control discret, état actif rouge.
 */
export function LangSwitcher({
  className,
  tone = "light",
}: {
  className?: string;
  tone?: "light" | "dark";
}) {
  const { locale, setLocale, t } = useI18n();

  const target = locale === "fr" ? "ar" : "fr";
  const targetLabel = target === "ar" ? "AR" : "FR";
  const targetTitle = target === "ar" ? "العربية" : "Français";

  return (
    <button
      type="button"
      onClick={() => setLocale(target)}
      aria-label={targetTitle}
      title={targetTitle}
      className={cn(
        "inline-flex items-center justify-center rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] transition-all duration-200",
        tone === "dark"
          ? "border border-white/15 bg-white/[0.06] text-white/60 hover:text-white"
          : "border border-black/8 bg-white text-foreground-faint hover:text-foreground",
        className
      )}
    >
      {targetLabel}
    </button>
  );
}
