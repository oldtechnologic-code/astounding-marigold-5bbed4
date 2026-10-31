"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useI18n } from "@/components/site/i18n-provider";
import { localizedPath } from "@/lib/i18n-routing";
import "@/app/pages-2026.css";

/**
 * 404 — même grammaire que les pages secondaires : papier, un sur-titre,
 * un titre court, deux issues (revenir à l'accueil, voir la flotte).
 */
export default function NotFound() {
  const { t, locale } = useI18n();
  return (
    <div className="pg">
      <div className="pg__inner">
        <header className="pg__head" style={{ paddingBlockEnd: "clamp(2.5rem, 6vw, 5rem)" }}>
          <p className="pg-eyebrow">{t.notFound.kicker}</p>
          <h1 className="pg-title">{t.notFound.title}</h1>
          <p className="pg-lead">{t.notFound.text}</p>
          <div className="pg-actions">
            <Link href={localizedPath("/", locale)} className="btn-primary">
              <ArrowLeft className="rtl-flip h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
              {t.notFound.home}
            </Link>
            <Link href={localizedPath("/vehicules", locale)} className="pg-btn-outline">
              {t.notFound.fleet}
              <ArrowRight className="rtl-flip h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
            </Link>
          </div>
        </header>
      </div>
    </div>
  );
}
