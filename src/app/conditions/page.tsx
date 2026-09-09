import type { Metadata } from "next";
import { PageHeader } from "@/components/site/page-header";
import { buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "Conditions générales de location",
  description:
    "Conditions générales de location de véhicules AHMED-RED-CARS : réservation, documents, caution, assurance, annulation.",
  path: "/conditions",
});

const sections = [
  { title: "1. Objet", body: "Les présentes conditions générales régissent la location de véhicules par AHMED-RED-CARS. Toute réservation implique l'acceptation pleine et entière de ces conditions." },
  { title: "2. Réservation", body: "La réservation est confirmée après validation de la demande et vérification de la disponibilité du véhicule. Des frais ou un acompte peuvent être demandés selon la période et la catégorie." },
  { title: "3. Documents requis", body: "Le locataire doit présenter un permis de conduire en cours de validité détenu depuis au moins 1 an, ainsi qu'une pièce d'identité (CIN pour les Marocains, passeport pour les étrangers)." },
  { title: "4. Âge minimum", body: "L'âge minimum pour louer est de 21 ans. Pour certaines catégories (Premium, SUV), une expérience de conduite de 2 ans peut être exigée." },
  { title: "5. Caution", body: "Une caution (dépôt de garantie) est exigée à la prise du véhicule et restituée au retour, sous réserve de l'état du véhicule et du respect des conditions." },
  { title: "6. Kilométrage & carburant", body: "Le kilométrage peut être illimité ou limité selon le contrat. Le véhicule est remis avec un niveau de carburant relevé et doit être restitué dans les mêmes conditions." },
  { title: "7. Assurance", body: "Tous nos véhicules sont assurés. Les franchises et exclusions sont précisées au contrat. Le locataire reste responsable des frais non couverts." },
  { title: "8. Annulation", body: "L'annulation est gratuite jusqu'à 24h avant le début de la location. Au-delà, des frais peuvent s'appliquer selon la catégorie et la période." },
  { title: "9. Responsabilité", body: "Le locataire est responsable de tout dommage, perte ou vol du véhicule pendant la période de location. Les infractions au code de la route restent à sa charge." },
  { title: "10. Droit applicable", body: "Les présentes conditions sont soumises au droit marocain. Tout litige relève des tribunaux compétents du Royaume du Maroc." },
];

export default function ConditionsPage() {
  return (
    <>
      <PageHeader eyebrow="Conditions générales" title="CGV — Location de véhicules" description="Les conditions applicables à toute location auprès d'AHMED-RED-CARS." />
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
