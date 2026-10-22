"use client";

import Link from "next/link";
import { FileX } from "lucide-react";
import { useI18n } from "@/components/site/i18n-provider";

/** Page de signature — carte d'erreur (trop de requêtes, service indisponible, lien invalide). */
export function SignatureMessageCard({ kind }: { kind: "tooMany" | "unavailable" | "invalid" }) {
  const { t } = useI18n();
  const texts = t.signaturePage;
  const title = kind === "tooMany" ? texts.tooManyTitle : kind === "unavailable" ? texts.unavailableTitle : texts.invalidTitle;
  const message = kind === "tooMany" ? texts.tooManyText : kind === "unavailable" ? texts.unavailableText : texts.invalidText;
  return (
    <section className="min-h-screen bg-background px-4 pt-[calc(var(--header-h)+2rem)] pb-16 sm:pb-20">
      <div className="mx-auto max-w-xl">
        <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-lift">
          <div className="h-1 w-full rule-duo" aria-hidden="true" />
          <div className="p-8 text-center sm:p-10">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-danger-border bg-danger-bg">
              <FileX className="h-7 w-7 text-danger" strokeWidth={1.8} />
            </div>
            <h1 className="mt-5 font-heading text-2xl font-medium tracking-heading text-foreground">{title}</h1>
            <p className="mx-auto mt-3 max-w-sm text-sm leading-7 text-foreground-soft">{message}</p>
            <Link href="/contact" className="btn-secondary mt-6 [--btn-h:44px] [--btn-px:20px] !text-sm">
              {texts.contactAgency}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
