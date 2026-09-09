import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Navbar } from "@/components/site/navbar";
import { Footer } from "@/components/site/footer";
import { FloatingWhatsApp } from "@/components/site/floating-whatsapp";

const siteName = "AHMED-RED-CARS";
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://ahmed-red-cars.ma";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${siteName} — Location de voitures au Maroc`,
    template: `%s | ${siteName}`,
  },
  description:
    "AHMED-RED-CARS, agence de location de voitures premium au Maroc. Réservez en ligne votre véhicule : citadine, berline, SUV, utilitaire, premium. Tarifs transparents, TVA 20%.",
  keywords: [
    "location voiture Maroc",
    "location voiture Casablanca",
    "location voiture Rabat",
    "agence location voiture",
    "rent a car maroc",
    "location voiture économique",
    "location SUV maroc",
    "location voiture premium maroc",
    "AHMED-RED-CARS",
  ],
  openGraph: {
    type: "website",
    locale: "fr_MA",
    url: siteUrl,
    siteName,
    title: `${siteName} — Location de voitures au Maroc`,
    description:
      "Réservez en ligne votre véhicule premium auprès d'AHMED-RED-CARS : citadine, berline, SUV, utilitaire. Tarifs transparents et service haut de gamme au Maroc.",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
  },
};

export const viewport: Viewport = {
  themeColor: "#0f172a",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <body className="font-sans antialiased">
        <div className="flex min-h-screen flex-col">
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
          <FloatingWhatsApp />
        </div>
      </body>
    </html>
  );
}
