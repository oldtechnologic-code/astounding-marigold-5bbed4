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

  return (
    <div
      className={cn(
        "inline-flex items-center rounded-full p-0.5 transition-colors",
        tone === "dark"
          ? "border border-white/15 bg-white/[0.06]"
          : "border border-black/8 bg-white",
        className
      )}
      role="group"
      aria-label={t.common.a11yLangue}
    >
      {(["fr", "ar"] as const).map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => setLocale(l)}
          aria-pressed={locale === l}
          aria-label={l === "fr" ? "Français" : "العربية"}
          title={l === "fr" ? "Français" : "العربية"}
          className={cn(
            "rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] transition-all duration-200",
            locale === l
              ? "bg-red text-white shadow-[0_1px_2px_rgba(143,11,21,0.3)]"
              : tone === "dark"
                ? "text-white/60 hover:text-white"
                : "text-foreground-faint hover:text-foreground"
          )}
        >
          {l === "fr" ? "FR" : "ع"}
        </button>
      ))}
    </div>
  );
}
