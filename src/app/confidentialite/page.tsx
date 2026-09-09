import type { Metadata } from "next";
import { PageHeader } from "@/components/site/page-header";
import { buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "Politique de confidentialité",
  description:
    "Politique de confidentialité d'AHMED-RED-CARS : collecte et protection des données personnelles de nos clients.",
  path: "/confidentialite",
});

const sections = [
  { title: "1. Collecte des données", body: "Nous collectons les données nécessaires à la gestion de votre réservation : identité, coordonnées, informations de permis et de pièce d'identité." },
  { title: "2. Utilisation des données", body: "Vos données sont utilisées uniquement pour traiter votre location, gérer les réservations, vous contacter et respecter nos obligations légales et fiscales." },
  { title: "3. Partage des données", body: "Vos données ne sont pas vendues. Elles peuvent être partagées avec des partenaires strictement nécessaires (assurance, régie de transport) pour le service demandé." },
  { title: "4. Sécurité", body: "Nous mettons en place des mesures techniques et organisationnelles adaptées pour protéger vos données contre tout accès non autorisé." },
  { title: "5. Durée de conservation", body: "Vos données sont conservées pendant la durée nécessaire au service et conformément aux obligations légales marocaines." },
  { title: "6. Vos droits", body: "Conformément à la réglementation applicable, vous disposez d'un droit d'accès, de rectification et de suppression de vos données. Contactez-nous pour exercer ces droits." },
  { title: "7. Cookies", body: "Ce site peut utiliser des cookies techniques pour son bon fonctionnement. Aucune donnée sensible n'est stockée dans les cookies." },
];

export default function PrivacyPage() {
  return (
    <>
      <PageHeader eyebrow="Confidentialité" title="Politique de confidentialité" description="La protection de vos données personnelles est une priorité." />
      <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="space-y-6">
          {sections.map((s) => (
            <div key={s.title} className="rounded-3xl border border-border bg-card p-7">
              <h2 className="font-display text-lg font-bold text-navy">{s.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.body}</p>
            </div>
          ))}
        </div>
        <p className="mt-10 text-sm text-muted-foreground">Dernière mise à jour : septembre 2026.</p>
      </div>
    </>
  );
}
