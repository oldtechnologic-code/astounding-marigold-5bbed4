import type { Metadata } from "next";
import { MapPin, Phone, Mail, Clock } from "lucide-react";
import { PageHeader } from "@/components/site/page-header";
import { ContactForm } from "@/components/site/contact-form";
import { buildMetadata } from "@/lib/seo";
import { getAgency } from "@/lib/repo";

export const metadata: Metadata = buildMetadata({
  title: "Contact",
  description:
    "Contactez AHMED-RED-CARS : réservation, informations, livraison. Téléphone, WhatsApp, email et adresse à Casablanca, Maroc.",
  path: "/contact",
});

export default async function ContactPage() {
  const agency = await getAgency();
  const phone = agency.phone;
  const email = agency.email;
  const address = `${agency.address}, ${agency.city}`;
  return (
    <>
      <PageHeader
        eyebrow="Contact"
        title="Parlons de votre location"
        description="Une question, une demande spéciale ou une réservation en cours ? Notre équipe vous répond rapidement."
      />
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
          <div className="rounded-3xl border border-border bg-card p-8">
            <h2 className="font-display text-xl font-bold text-navy">Envoyez-nous un message</h2>
            <p className="mb-6 mt-2 text-sm text-muted-foreground">
              Nous répondons généralement sous quelques heures pendant nos horaires d'ouverture.
            </p>
            <ContactForm />
          </div>

          <div className="space-y-6">
            <div className="rounded-3xl border border-border bg-gradient-navy p-8 text-white">
              <h2 className="font-display text-xl font-bold">Nos coordonnées</h2>
              <div className="mt-6 space-y-5 text-sm">
                <p className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-gold" />
                  <span>{address}, Maroc</span>
                </p>
                <p className="flex items-center gap-3">
                  <Phone className="h-5 w-5 shrink-0 text-gold" />
                  <a href={`tel:${phone}`} className="hover:text-white">{phone}</a>
                </p>
                <p className="flex items-center gap-3">
                  <Mail className="h-5 w-5 shrink-0 text-gold" />
                  <a href={`mailto:${email}`} className="hover:text-white">{email}</a>
                </p>
                <p className="flex items-center gap-3">
                  <Clock className="h-5 w-5 shrink-0 text-gold" />
                  <span>Lun – Dim : 8h – 20h</span>
                </p>
              </div>
            </div>

            <div className="rounded-3xl border border-border bg-card p-8">
              <h3 className="font-display text-lg font-bold text-navy">Zones de livraison</h3>
              <div className="mt-4 flex flex-wrap gap-2">
                {["Aéroport Mohammed V", "Aéroport Rabat-Salé", "Centre-ville Casablanca", "Centre-ville Rabat", "Gare Casa-Voyageurs", "Gare de Rabat"].map((l) => (
                  <span key={l} className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">{l}</span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
