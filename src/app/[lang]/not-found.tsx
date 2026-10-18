"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useI18n } from "@/components/site/i18n-provider";

/**
 * 404 — même monde que le reste du site : bandeau d'encre, filet rouge,
 * une seule numérotation éditoriale, deux issues (revenir / repartir).
 */
export default function NotFound() {
  const { t } = useI18n();
  return (
    <section className="band-dark relative flex min-h-[100svh] items-center justify-center overflow-hidden px-4 py-28 text-center text-ivory sm:px-6">
      <div className="absolute inset-x-0 top-0 h-0.5 rule-red opacity-80" aria-hidden="true" />
      <div className="relative mx-auto max-w-md">
        <p className="inline-flex items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.24em] text-gold">
          <span className="h-px w-7 bg-ink/60" aria-hidden="true" />
          {t.notFound.kicker}
          <span className="h-px w-7 bg-ink/60" aria-hidden="true" />
        </p>
        <p
          className="mt-6 font-display text-[4.5rem] font-normal leading-none tracking-display text-white/90 tnum sm:text-[5.5rem]"
          aria-hidden="true"
        >
          404
        </p>
        <h1 className="mt-4 font-heading text-page-title font-bold tracking-heading text-white">
          {t.notFound.title}
        </h1>
        <p className="mt-3 text-[14.5px] leading-7 text-muted-on-dark">
          {t.notFound.text}
        </p>
        <div className="mt-9 flex flex-col items-center justify-center gap-3 min-[420px]:flex-row">
          <Link href="/" className="inline-flex select-none items-center justify-center gap-2 rounded-full font-semibold tracking-[-0.01em] transition-all duration-200 ease-out active:scale-[0.985] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-45 bg-white text-ink border border-black/[0.06] hover:bg-surface-muted focus-visible:ring-white/60 h-12 px-7 text-[15px] sm:h-13 w-full min-[420px]:w-auto">
            <ArrowLeft className="rtl-flip h-4 w-4" aria-hidden="true" />
            {t.notFound.home}
          </Link>
          <Link href="/vehicules" className="inline-flex select-none items-center justify-center gap-2 rounded-full font-semibold tracking-[-0.01em] transition-all duration-200 ease-out active:scale-[0.985] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-45 border border-white/25 text-warm-white hover:bg-white/10 hover:border-white/40 focus-visible:ring-white/40 h-12 px-7 text-[15px] sm:h-13 w-full min-[420px]:w-auto">
            {t.notFound.fleet}
            <ArrowRight className="rtl-flip h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
