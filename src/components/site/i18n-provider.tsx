"use client";

import { createContext, useContext, useEffect, useState, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import { dictionaries, type Locale, type Dictionary } from "@/lib/messages";
import { LOCALE_COOKIE, localeFromPath, localizedPath } from "@/lib/i18n-routing";

const COOKIE = LOCALE_COOKIE;

interface I18nContextValue {
  locale: Locale;
  dir: "ltr" | "rtl";
  t: Dictionary;
  setLocale: (l: Locale) => void;
  toggle: () => void;
}

const I18nContext = createContext<I18nContextValue | null>(null);

function toLocale(value: string | null | undefined): Locale {
  return value === "ar" || value === "en" ? value : "fr";
}

function readStoredLocale(): Locale | null {
  if (typeof document === "undefined") return null;
  const cookieValue = document.cookie.match(new RegExp(`${COOKIE}=([^;]+)`))?.[1];
  if (cookieValue) return toLocale(decodeURIComponent(cookieValue));
  try {
    const stored = window.localStorage.getItem(COOKIE);
    return stored ? toLocale(stored) : null;
  } catch {
    return null;
  }
}

function applyDocumentLocale(locale: Locale) {
  if (typeof document === "undefined") return;
  document.documentElement.lang = locale;
  document.documentElement.dir = locale === "ar" ? "rtl" : "ltr";
}

function persistLocale(locale: Locale) {
  if (typeof document === "undefined") return;
  document.cookie = `${COOKIE}=${locale}; path=/; max-age=31536000; SameSite=Lax`;
  try {
    window.localStorage.setItem(COOKIE, locale);
  } catch {
    // Stockage privé / désactivé : le cookie suffit.
  }
}

/**
 * Langue du site. Le serveur rend déjà la page dans la bonne langue
 * (`initialLocale`, issue de l'URL : /en/…, /ar/…, ou de la langue
 * mémorisée pour une URL sans préfixe — voir src/middleware.ts) : pas de
 * bascule après coup, donc ni flash ni décalage d'hydratation.
 */
export function I18nProvider({ children, initialLocale = "fr" }: { children: React.ReactNode; initialLocale?: Locale }) {
  const router = useRouter();
  const [locale, setLocaleState] = useState<Locale>(initialLocale);

  useEffect(() => {
    if (localeFromPath(window.location.pathname)) {
      // URL portant une langue (lien partagé, moteur de recherche) : elle
      // devient la langue mémorisée pour la suite de la visite.
      persistLocale(initialLocale);
      return;
    }
    // URL sans préfixe : cookie déjà lu par le middleware. Seul cas restant,
    // une langue gardée dans le localStorage sans cookie (cookie effacé).
    const stored = readStoredLocale();
    if (stored && stored !== initialLocale) {
      persistLocale(stored);
      applyDocumentLocale(stored);
      setLocaleState(stored);
    }
    // Lecture unique au montage.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setLocale = useCallback(
    (next: Locale) => {
      setLocaleState(next);
      persistLocale(next);
      applyDocumentLocale(next);
      const { pathname, search, hash } = window.location;
      if (localeFromPath(pathname)) {
        // Page à URL préfixée : on rejoint la même page dans l'autre langue.
        router.replace(`${localizedPath(pathname, next)}${search}${hash}`, { scroll: false });
      } else {
        // URL sans préfixe : bascule immédiate, puis contenu serveur
        // (titre, métadonnées) et cache de navigation dans la nouvelle langue.
        router.refresh();
      }
    },
    [router],
  );
  const toggle = useCallback(() => setLocale(locale === "fr" ? "ar" : locale === "ar" ? "en" : "fr"), [locale, setLocale]);

  const value = useMemo<I18nContextValue>(
    () => ({
      locale,
      dir: locale === "ar" ? "rtl" : "ltr",
      t: dictionaries[locale],
      setLocale,
      toggle,
    }),
    [locale, setLocale, toggle]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used within I18nProvider");
  return ctx;
}
