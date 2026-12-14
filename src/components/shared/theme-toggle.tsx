"use client";

import { useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { Palette } from "lucide-react";
import { useI18n } from "@/lib/i18n";

const subscribe = () => () => {};

export function ThemeToggle({ className = "" }: { className?: string }) {
  const { theme, setTheme } = useTheme();
  const { lang } = useI18n();
  const mounted = useSyncExternalStore(subscribe, () => true, () => false);
  const midnight = mounted && theme === "midnight";
  const fr = lang !== "ar";
  const action = midnight
    ? (fr ? "Thème : passer à Signature" : "المظهر: التبديل إلى سيغناتور")
    : (fr ? "Thème : passer à Midnight Showroom" : "المظهر: التبديل إلى ميدنايت شوروم");
  return <button type="button" className={`studio-theme ${className}`} onClick={() => setTheme(midnight ? "signature" : "midnight")}
    title={action} aria-label={action}><Palette size={17} aria-hidden="true" />
    <span>{fr ? "Thème" : "المظهر"}</span></button>;
}
