import { getVehicles, getAgency } from "@/lib/repo";
import {
  Hero,
  TrustRow,
  QuickBooking,
  FleetShowroom,
  SignatureSection,
  AdvantagesSection,
  TravelAdvisorSection,
  PickupSection,
  ProSection,
  ProcessSection,
  TestimonialsSection,
  FaqSection,
  ContactSection,
} from "@/components/site/sections";

// Revalider toutes les 60s pour rester cohérent avec la base (les nouveaux
// véhicules / prix apparaissent sans redéploiement). En production le site
// lit la vraie base Supabase ; en préview hors-ligne il utilise le seed.
export const revalidate = 60;

/**
 * PAGE D'ACCUEIL — un récit, pas une succession de blocs.
 *
 * Composition pensée SUR LE TÉLÉPHONE d'abord :
 *   MARQUE + VOITURE       → l'émotion automobile, plein écran
 *   RÉSERVER               → l'action, avant tout argumentaire
 *   LA COLLECTION          → le showroom, en rail aimanté
 *   LIEU DE PRISE EN CHARGE→ la carte sombre « Réservez en 3 étapes,
 *                            en 2 minutes » (partie de la section, en
 *                            tête : elle annonce le parcours) + l'ÉTAPE 1,
 *                            le choix du point, compact et dynamique
 *   SIGNATURE              → le moment cinématographique
 *   POURQUOI               → la raison, en registres à filets
 *   PROCESS / AVIS / FAQ   → la réassurance
 *   CONTACT + DERNIÈRE ACTION → la conclusion, sur l'encre
 *
 * Aucune donnée n'est inventée : véhicules, catégories, tarifs, statuts,
 * adresse et coordonnées viennent de la base (ou du repli réel exporté).
 */
export default async function HomePage() {
  const [vehicles, agency] = await Promise.all([
    getVehicles({ includeUnavailable: true }),
    getAgency(),
  ]);

  return (
    <>
      <Hero />
      <QuickBooking />
      <TrustRow vehicles={vehicles} />
      <FleetShowroom vehicles={vehicles} />
      {/* La carte sombre « Réservez en 3 étapes, en 2 minutes » vit DANS
          la section de prise en charge : elle ouvre le bloc en annonçant
          le parcours, et le sélecteur qui suit en est l'étape 1 (barre de
          progression + badge « Étape 1 sur 3 » au-dessus du titre
          « Votre arrivée, notre priorité »). */}
      <PickupSection />
      <SignatureSection />
      <AdvantagesSection />
      <TravelAdvisorSection vehicles={vehicles} />
      <ProSection vehicles={vehicles} agency={agency} />
      <ProcessSection />
      <TestimonialsSection />
      <FaqSection />
      <ContactSection agency={agency} />
    </>
  );
}
