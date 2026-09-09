import type { Metadata } from "next";
import { ChevronDown } from "lucide-react";
import { PageHeader } from "@/components/site/page-header";
import { buildMetadata } from "@/lib/seo";
import { faqItems } from "@/lib/content";

export const metadata: Metadata = buildMetadata({
  title: "FAQ — Questions fréquentes",
  description:
    "Réponses aux questions fréquentes sur la location de voiture chez AHMED-RED-CARS : documents, âge minimum, TVA, annulation, kilométrage, livraison.",
  path: "/faq",
});

export default function FaqPage() {
  return (
    <>
      <PageHeader
        eyebrow="FAQ"
        title="Questions fréquentes"
        description="Tout ce qu'il faut savoir avant de louer votre véhicule."
      />
      <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="space-y-4">
          {faqItems.map((f) => (
            <details key={f.q} className="group rounded-2xl border border-border bg-card p-6">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-navy">
                {f.q}
                <ChevronDown className="h-5 w-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </>
  );
}
