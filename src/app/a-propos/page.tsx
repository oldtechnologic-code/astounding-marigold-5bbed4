import type { Metadata } from "next";
import { Target, Eye, Award, ShieldCheck, Users, Car } from "lucide-react";
import { PageHeader } from "@/components/site/page-header";
import { buildMetadata } from "@/lib/seo";
import { SectionHeading } from "@/components/ui/section-heading";

export const metadata: Metadata = buildMetadata({
  title: "À propos de notre agence",
  description:
    "AHMED-RED-CARS, agence de location de voitures au Maroc. Une flotte récente, un service premium et des tarifs transparents à Casablanca, Rabat et au-delà.",
  path: "/a-propos",
});

const values = [
  { icon: Target, title: "Notre mission", desc: "Offrir une expérience de location simple, transparente et haut de gamme à chaque client, particuliers comme professionnels." },
  { icon: Eye, title: "Notre vision", desc: "Devenir l'agence de location de référence au Maroc, alliant qualité du service et véhicules modernes." },
  { icon: Award, title: "Notre engagement", desc: "Transparence des tarifs, véhicules contrôlés et entretenus, et un support client réactif." },
];

const steps = [
  { icon: Users, title: "Des clients d'abord", desc: "Une équipe à l'écoute qui met un point d'honneur à la satisfaction de chaque client." },
  { icon: Car, title: "Une flotte moderne", desc: "Des véhicules récents, révisés et préparés pour votre sécurité et votre confort." },
  { icon: ShieldCheck, title: "Fiabilité & confiance", desc: "Des contrats clairs, une gestion rigoureuse et une conformité fiscale (TVA 20%)." },
];

export default function AboutPage() {
  return (
    <>
      <PageHeader
        eyebrow="À propos"
        title="Votre partenaire de mobilité au Maroc"
        description="AHMED-RED-CARS vous accompagne avec une flotte récente et un service premium, à Casablanca, Rabat et partout au Maroc."
      />

      <section className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Qui sommes-nous"
            title="Une agence orientée excellence"
            description="Nous avons construit une agence de location automobile sur des valeurs simples : la transparence, la qualité et l'attention portée au client."
          />
          <div className="mt-14 grid grid-cols-1 gap-6 md:grid-cols-3">
            {values.map((v) => (
              <div key={v.title} className="rounded-3xl border border-border bg-card p-8">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gold-soft text-navy">
                  <v.icon className="h-6 w-6" />
                </div>
                <h3 className="mt-5 font-display text-lg font-bold text-navy">{v.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{v.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[#0a0a0e] py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionHeading eyebrow="Nos engagements" title="Pourquoi nous choisir" />
          <div className="mt-14 grid grid-cols-1 gap-6 md:grid-cols-3">
            {steps.map((s) => (
              <div key={s.title} className="rounded-3xl border border-border bg-background p-8">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-navy text-white">
                  <s.icon className="h-6 w-6" />
                </div>
                <h3 className="mt-5 font-display text-lg font-bold text-navy">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
