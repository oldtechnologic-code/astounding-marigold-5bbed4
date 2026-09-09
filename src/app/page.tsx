import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getVehicles } from "@/lib/repo";
import { Hero, StatsBar, AdvantagesSection, ServicesSection, ProcessSection, TestimonialsSection, FaqSection, FinalCta, ContactSection } from "@/components/site/sections";
import { VehicleCard } from "@/components/site/vehicle-card";
import { SectionHeading } from "@/components/ui/section-heading";
import { Button } from "@/components/ui/button";

// Revalider toutes les 60s pour rester cohérent avec la base (les nouveaux
// véhicules / prix apparaissent sans redéploiement). En production le site
// lit la vraie base Supabase ; en préview hors-ligne il utilise le seed.
export const revalidate = 60;

export default async function HomePage() {
  const vehicles = await getVehicles({ includeUnavailable: true });
  const popular = vehicles.filter((v) => ["available", "reserved"].includes(v.status)).slice(0, 3);

  return (
    <>
      <Hero vehicles={vehicles} />
      <StatsBar />

      {/* Véhicules populaires */}
      <section className="py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-end">
            <SectionHeading
              align="left"
              eyebrow="Véhicules populaires"
              title="Notre flotte à la une"
              description="Une sélection de nos véhicules les plus demandés."
            />
            <Link href="/vehicules" className="mb-2 inline-flex shrink-0 items-center gap-2 text-sm font-semibold text-navy transition-colors hover:text-[#c0262a]">
              Toute la flotte <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          {popular.length > 0 ? (
            <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {popular.map((v) => (
                <VehicleCard key={v.id} vehicle={v} />
              ))}
            </div>
          ) : (
            <p className="mt-12 text-center text-muted-foreground">Aucun véhicule disponible pour le moment.</p>
          )}
        </div>
      </section>

      <AdvantagesSection />
      <ServicesSection />
      <ProcessSection />
      <TestimonialsSection />
      <FaqSection />
      <ContactSection />
      <FinalCta />
    </>
  );
}
