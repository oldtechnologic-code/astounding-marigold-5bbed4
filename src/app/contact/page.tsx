import type { Metadata } from "next";
import { ClientPageHeader } from "@/components/site/client-page-header";
import { ContactPageClient } from "@/components/site/contact-page-client";
import { buildMetadata } from "@/lib/seo";

export const metadata: Metadata = buildMetadata({
  title: "Contact",
  description:
    "Contactez AHMED-RED-CARS : réservation, informations, livraison. Téléphone, WhatsApp, email et adresse à Casablanca, Maroc.",
  path: "/contact",
});

export default async function ContactPage() {
  return (
    <>
      <ClientPageHeader page="contact" />
      <ContactPageClient />
    </>
  );
}
