import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <section className="band-dark flex min-h-screen items-center justify-center px-4 py-24 text-center text-ivory">
      <div className="mx-auto max-w-md">
        <p className="inline-flex items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.24em] text-red">
          <span className="h-px w-7 bg-red/60" aria-hidden="true" />
          Erreur 404
          <span className="h-px w-7 bg-red/60" aria-hidden="true" />
        </p>
        <p className="mt-6 font-display text-[5rem] font-extrabold leading-none tracking-[-0.05em] text-white/95 tnum">
          404
        </p>
        <h1 className="mt-4 font-display text-2xl font-bold tracking-[-0.025em] text-white">Page introuvable</h1>
        <p className="mt-3 text-sm leading-7 text-ivory/60">
          La page que vous cherchez n'existe pas ou a été déplacée.
        </p>
        <Link href="/" className="mt-9 inline-block">
          <Button variant="light" size="lg">
            <ArrowLeft className="rtl-flip h-4 w-4" />
            Retour à l'accueil
          </Button>
        </Link>
      </div>
    </section>
  );
}
