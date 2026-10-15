"use client";

import { createContext, useContext, useEffect, useRef, useState, useMemo, useCallback } from "react";
import { dictionaries, type Locale, type Dictionary } from "@/lib/messages";

const COOKIE = "arc_lang";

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

function readStoredLocale(): Locale {
  if (typeof document === "undefined") return "fr";
  const cookieValue = document.cookie.match(new RegExp(`${COOKIE}=([^;]+)`))?.[1];
  if (cookieValue) return toLocale(decodeURIComponent(cookieValue));
  try {
    return toLocale(window.localStorage.getItem(COOKIE));
  } catch {
    return "fr";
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

export function I18nProvider({ children }: { children: React.ReactNode }) {
  // SSR et première hydratation toujours en français : le cookie/localStorage
  // n'est lu qu'après montage pour éviter un mismatch React.
  const [locale, setLocaleState] = useState<Locale>("fr");
  const didSkipInitialPersist = useRef(false);

  useEffect(() => {
    const stored = readStoredLocale();
    applyDocumentLocale(stored);
    setLocaleState(stored);
  }, []);

  useEffect(() => {
    if (!didSkipInitialPersist.current) {
      didSkipInitialPersist.current = true;
      return;
    }
    applyDocumentLocale(locale);
    persistLocale(locale);
  }, [locale]);

  const setLocale = useCallback((l: Locale) => setLocaleState(l), []);
  const toggle = useCallback(
    () => setLocaleState((p) => (p === "fr" ? "ar" : p === "ar" ? "en" : "fr")),
    []
  );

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
