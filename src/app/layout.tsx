import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import "./globals.css";
// ------------------------------------------------------------
// TYPOGRAPHIE — « ATLANTIC NOIR », DEUX FAMILLES ET PAS UNE DE TROISIÈME.
//   · Manrope (variable 200-800) — grotesque ouverte et moderne, chiffres
//     tabulaires très lisibles pour les prix et les dates ; tout le latin
//     (FR/EN) passe par elle, du H1 au libellé de champ ;
//   · Cairo (variable 200-1000) — arabe display géométrique qui tient
//     parfaitement à côté de Manrope sur mobile.
// AUTO-HÉBERGÉES : les WOFF2 vivent dans public/fonts/ (copiés depuis
// @fontsource-variable, OFL) et sont déclarés dans globals.css avec
// font-display: swap, unicode-range par sous-ensemble (latin pour
// Manrope ; arabe + latin pour Cairo, afin que les noms de véhicules et
// les chiffres occidentaux restent DANS Cairo en mode AR — aucune
// rupture de hauteur d'oeil dans une chaîne mixte) et un fallback
// MÉTRIQUE ajusté sur Arial (mesuré : scripts/measure-font-fallbacks.mjs).
// Un seul preload : le fichier critique latin. Archivo, Inter et
// Tajawal sont retirés : plus aucune police morte.
// ------------------------------------------------------------
import { Navbar } from "@/components/site/navbar";
import { Footer } from "@/components/site/footer";
import { FloatingWhatsApp } from "@/components/site/floating-whatsapp";
import { I18nProvider } from "@/components/site/i18n-provider";
import { RouteTransition } from "@/components/site/route-transition";
import { DemoBanner } from "@/components/site/demo-banner";
import { OFFICIAL_BRAND_NAME, PUBLIC_LOGO_URL } from "@/lib/brand";
import { isDemoMode } from "@/lib/demo-mode";
import { getAgency } from "@/lib/repo";
import { fallbackOnRepositoryUnavailable, publicAgencyFallback } from "@/lib/static-fallbacks";

const siteName = OFFICIAL_BRAND_NAME;
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://ahmed-red-cars.ma";
// Mode démo (DEMO_MODE=true) : bannière sur toutes les pages + noindex.
// NB : DEMO_MODE doit être identique au build et au runtime pour que les
// pages statiques et la bannière restent cohérentes.
const demoMode = isDemoMode();

async function getAgencyForLayout() {
  return getAgency().catch(fallbackOnRepositoryUnavailable(publicAgencyFallback, "layout"));
}

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${siteName} — Location de voitures au Maroc`,
    template: `%s | ${siteName}`,
  },
  description:
    "Ahmed Red Cars, agence de location de voitures premium au Maroc. Réservez en ligne votre véhicule : citadine, berline, SUV, utilitaire, premium. Tarifs transparents, TVA 20%.",
  keywords: [
    "location voiture Maroc",
    "location voiture Casablanca",
    "location voiture Rabat",
    "agence location voiture",
    "rent a car maroc",
    "location voiture économique",
    "location SUV maroc",
    "location voiture premium maroc",
    "Ahmed Red Cars",
  ],
  openGraph: {
    type: "website",
    locale: "fr_MA",
    url: siteUrl,
    siteName,
    title: `${siteName} — Location de voitures au Maroc`,
    description:
      "Réservez en ligne votre véhicule premium auprès d'Ahmed Red Cars : citadine, berline, SUV, utilitaire. Tarifs transparents et service haut de gamme au Maroc.",
  },
  // MODE DÉMO : noindex strict (meta robots noindex, nofollow) — le site
  // de démonstration ne doit jamais être indexé. En mode réel, indexation
  // complète inchangée.
  robots: demoMode
    ? { index: false, follow: false }
    : {
        index: true,
        follow: true,
        googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
      },
};

export const viewport: Viewport = {
  // « ATLANTIC NOIR » : une seule teinte de barre, l'encre chaude du
  // héros, quel que soit le thème système — le premier écran est
  // toujours sombre.
  themeColor: "#0B0908",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const agency = await getAgencyForLayout();
  return (
    <html lang="fr" dir="ltr" suppressHydrationWarning>
      <body className="bg-background font-sans text-foreground antialiased">
        {/* Fichier typographique critique (latin, premier écran) :
            preload explicite, un seul. Cairo arrive au swap, seulement
            si des glyphes arabes apparaissent (unicode-range). */}
        <link
          rel="preload"
          href="/fonts/manrope-latin-wght-normal.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        <I18nProvider>
          <div className="flex min-h-screen flex-col">
            {demoMode ? <DemoBanner /> : null}
            <RouteTransition />
            <Navbar agency={agency} />
            <main className="flex-1">{children}</main>
            <Footer agency={agency} />
            {/* DÉGAGEMENT DE BAS DE PAGE — 90 px : le bouton flottant
                WhatsApp (52 px + 16 px de bord) ne recouvre jamais la
                dernière action de la page. Même fond que la page, donc
                invisible : il n'ajoute que de la hauteur de défilement. */}
            <div aria-hidden="true" className="h-[90px] shrink-0 bg-background" />
            <FloatingWhatsApp phone={agency.phone} />
            <script
              type="application/ld+json"
              dangerouslySetInnerHTML={{
                __html: JSON.stringify({
                  "@context": "https://schema.org",
                  "@type": "AutoRental",
                  name: agency.name,
                  url: siteUrl,
                  logo: PUBLIC_LOGO_URL,
                  telephone: agency.phone,
                  email: agency.email,
                  address: {
                    "@type": "PostalAddress",
                    streetAddress: agency.address,
                    addressLocality: agency.city,
                    addressCountry: "MA",
                  },
                }),
              }}
            />
          </div>
        </I18nProvider>
        {/* Statistiques de visites — étape 5 : @vercel/analytics et
            @vercel/speed-insights ne posent aucun cookie. Jamais chargés en
            mode démo (DEMO_MODE=true), pour ne jamais faire remonter de
            données d'un environnement de démonstration. */}
        {!demoMode ? (
          <>
            <Analytics />
            <SpeedInsights />
          </>
        ) : null}
      </body>
    </html>
  );
}
