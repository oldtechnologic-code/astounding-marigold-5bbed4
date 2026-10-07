import type { Metadata } from "next";
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource-variable/inter";
import "@fontsource-variable/jetbrains-mono";
/* Police arabe (OFL) — @font-face avec unicode-range : le subset arabe
   (~162 Ko) ne se télécharge QUE si l'écran contient des glyphes arabes.
   Pile : cf. --font-sans / --font-mono dans globals.css. Chiffres latins. */
import "@fontsource-variable/noto-sans-arabic";
import "./globals.css";
import { Providers } from "@/components/providers";

export const metadata: Metadata = {
  title: "AHMED RED CARS — Gestion d'agence de location automobile",
  description: "Système de gestion d'agence de location de voitures conforme aux standards du marché marocain.",
  keywords: ["location voiture", "Maroc", "agence", "flotte", "réservations", "maintenance"],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <body className={`antialiased bg-background text-foreground font-sans`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
