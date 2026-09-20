import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * 404 — même monde que le reste du site : bandeau d'encre, filet rouge,
 * une seule numérotation éditoriale, deux issues (revenir / repartir).
 */
export default function NotFound() {
  return (
    <section className="band-dark relative flex min-h-[100svh] items-center justify-center overflow-hidden px-4 py-28 text-center text-ivory sm:px-6">
      <div className="absolute inset-x-0 top-0 h-0.5 rule-red opacity-80" aria-hidden="true" />
      <div className="relative mx-auto max-w-md">
        <p className="inline-flex items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.24em] text-red-lift">
          <span className="h-px w-7 bg-red/60" aria-hidden="true" />
          Erreur 404
          <span className="h-px w-7 bg-red/60" aria-hidden="true" />
        </p>
        <p
          className="mt-6 font-display text-[4.5rem] font-extrabold leading-none tracking-[-0.05em] text-white/90 tnum sm:text-[5.5rem]"
          aria-hidden="true"
        >
          404
        </p>
        <h1 className="mt-4 font-display text-[1.6rem] font-bold tracking-[-0.025em] text-white sm:text-[1.9rem]">
          Page introuvable
        </h1>
        <p className="mt-3 text-[14.5px] leading-7 text-ivory/60">
          La page que vous cherchez n&apos;existe pas ou a été déplacée.
        </p>
        <div className="mt-9 flex flex-col items-center justify-center gap-3 min-[420px]:flex-row">
          <Link href="/" className="inline-flex select-none items-center justify-center gap-2 rounded-full font-semibold tracking-[-0.01em] transition-all duration-200 ease-out active:scale-[0.985] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-45 bg-white text-ink border border-black/[0.06] hover:bg-surface-muted focus-visible:ring-white/60 h-12 px-7 text-[15px] sm:h-13 w-full min-[420px]:w-auto">
            <ArrowLeft className="rtl-flip h-4 w-4" aria-hidden="true" />
            Retour à l&apos;accueil
          </Link>
          <Link href="/vehicules" className="inline-flex select-none items-center justify-center gap-2 rounded-full font-semibold tracking-[-0.01em] transition-all duration-200 ease-out active:scale-[0.985] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-45 border border-white/25 text-warm-white hover:bg-white/10 hover:border-white/40 focus-visible:ring-white/40 h-12 px-7 text-[15px] sm:h-13 w-full min-[420px]:w-auto">
            Voir la flotte
            <ArrowRight className="rtl-flip h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
