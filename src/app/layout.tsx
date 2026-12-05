import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./studio.css";
import "./signature-surfaces.css";
import "./vivid.css";
import "./navigation-surfaces.css";
import "./dashboard-surfaces.css";
import "./midnight-showroom.css";
import "./rebirth-v2.css";
/* Système de cartes « Atelier » : ces deux imports DOIVENT rester les derniers. */
import "./cards.css";
import "./cards-dashboard.css";
import { Providers } from "@/components/providers";

/* Polices auto-hébergées : voir typography.css. */

export const metadata: Metadata = {
  title: "AHMED RED CARS — Gestion d'agence de location automobile",
  description: "Système de gestion d'agence de location de voitures conforme aux standards du marché marocain.",
  keywords: ["location voiture", "Maroc", "agence", "flotte", "réservations", "maintenance"],
  // iOS « Ajouter à l'écran d'accueil » : icône apple-icon.png (auto), nom court.
  appleWebApp: {
    capable: true,
    title: "Red Cars",
    statusBarStyle: "default",
  },
  // Icônes — monogramme « AR » bordeaux (phase 6, finitions) : public/icon.png
  // (512), public/favicon.ico (16/32/48) et public/apple-icon.png (180),
  // dessinés en IBM Plex Sans SemiBold ; les icônes PWA /icons/*.png du
  // manifeste sont issues du même monogramme.
  icons: {
    icon: [
      { url: "/icon.png", type: "image/png", sizes: "512x512" },
      { url: "/favicon.ico", type: "image/x-icon", sizes: "any" },
    ],
    shortcut: "/favicon.ico",
    apple: [{ url: "/apple-icon.png", type: "image/png", sizes: "180x180" }],
  },
};

export const viewport: Viewport = {
  colorScheme: "dark",
  themeColor: "#0A0C0F",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" suppressHydrationWarning className="midnight bg-ck-bg text-ck-ink">
      {/* Fond et couleur de texte du thème, définis UNE SEULE FOIS ici :
          bg-ck-bg (clair #F7F8FA · sombre #06080B) et text-ck-ink.
          Aucune page ne doit redéfinir son propre fond de page. */}
      <body className="antialiased bg-ck-bg text-ck-ink font-sans">
        {/* Lien d'évitement — premier élément focusable du DOM, visible
            au focus clavier uniquement (sr-only sinon) ; cible le <main>
            de la coque cockpit (id="contenu-principal"). Présent sur
            toutes les routes via ce layout ; les pages hors coque
            (login, demo, design-system, erreurs) ont leur propre <main>
            sans cette cible — à compléter dans un lot ultérieur. */}
        <a
          href="#contenu-principal"
          className="sr-only focus:not-sr-only focus:fixed focus:start-2 focus:top-2 focus:z-[100] focus:rounded-ck-md focus:bg-ck-surface focus:px-3 focus:py-2 focus:text-ck-sm focus:font-medium focus:text-ck-ink focus:outline-2 focus:outline-offset-2 focus:outline-ck-nav-focus"
        >
          Aller au contenu principal
        </a>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
