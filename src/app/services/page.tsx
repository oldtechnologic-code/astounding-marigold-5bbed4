import type { Metadata } from "next";
import { PageHeader } from "@/components/site/page-header";
import { buildMetadata } from "@/lib/seo";
import { SectionHeading } from "@/components/ui/section-heading";
import { services } from "@/lib/content";
import { bookingProcess } from "@/lib/content";

export const metadata: Metadata = buildMetadata({
  title: "Nos services de location",
  description:
    "Découvrez les services AHMED-RED-CARS : location à la journée ou longue durée, livraison aéroport, options (siège bébé, GPS), assistance et support.",
  path: "/services",
});

export default function ServicesPage() {
  return (
    <>
      <PageHeader
        eyebrow="Services"
        title="Des services pensés pour vous"
        description="À la journée comme en longue durée, avec livraison à l'aéroport ou à votre hôtel, nous adaptons la location à vos besoins."
      />

      <section className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((s) => (
              <div key={s.title} className="rounded-3xl border border-border bg-card p-8">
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

      <section className="bg-[#0a0a0e] py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <SectionHeading eyebrow="Processus" title="Comment réserver" />
          <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {bookingProcess.map((p) => (
              <div key={p.step} className="rounded-3xl border border-border bg-background p-7">
                <span className="font-display text-5xl font-extrabold text-[#ff2a36]/30">{p.step}</span>
                <h3 className="mt-3 font-display text-lg font-bold text-navy">{p.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{p.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
