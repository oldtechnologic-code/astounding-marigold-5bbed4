"use client";

import { useLocale } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { routing, type Locale } from "@/i18n/routing";

const labels: Record<Locale, string> = { fr: "FR", ar: "AR", en: "EN" };

export function LocaleSwitcher() {
  const locale = useLocale() as Locale;
  const pathname = usePathname();

  return (
    <nav aria-label="Language / Langue / اللغة" className="locale-switch">
      {routing.locales.map((target) => (
        <Link
          key={target}
          href={pathname}
          locale={target}
          lang={target}
          aria-current={locale === target ? "page" : undefined}
          hrefLang={target}
        >
          {labels[target]}
        </Link>
      ))}
    </nav>
  );
}
