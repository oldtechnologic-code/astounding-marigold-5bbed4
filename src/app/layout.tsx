import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import "./globals.css";
import "./refonte.css";
import "./premium.css";
import "./premium-v2.css";
// Système de boutons (deux variantes, une seule géométrie) — chargé en
// DERNIER : c'est la source de vérité de `.btn-primary` / `.btn-secondary`.
import "./buttons.css";
// Carrousel « Notre flotte » à focus central — chargé après tout le reste :
// ses règles (états de slide, flèches, pastilles) priment sur les habillages
// historiques de la section (refonte.css, premium-v2.css).
import "./fleet-focus.css";
// Section « Showroom » (roue de panneaux 3D) — styles propres, préfixés `showroom`.
import "./showroom.css";
import "./booking-onboarding.css";
// En-tête mobile (≤ 1023 px) et menu burger — chargé EN DERNIER : c'est la
// source de vérité de la pilule mobile et du panneau plein écran. Le
// desktop (≥ 1024 px) n'y est pas touché.
import "./mobile-nav.css";
// Texte : Inter (latin) + Tajawal (arabe), via @fontsource.
// Titres : Anton (affichage) + Barlow Condensed (sections, véhicules),
// auto-hébergées par next/font (aucune requête vers Google au runtime).
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import "@fontsource/inter/800.css";
import "@fontsource/inter/900.css";
import "@fontsource/tajawal/300.css";
import "@fontsource/tajawal/400.css";
import "@fontsource/tajawal/500.css";
import "@fontsource/tajawal/700.css";
import "@fontsource/tajawal/800.css";
import "@fontsource/tajawal/900.css";
import { Anton, Barlow_Condensed } from "next/font/google";
import { Navbar } from "@/components/site/navbar";
import { Footer } from "@/components/site/footer";
import { FloatingWhatsApp } from "@/components/site/floating-whatsapp";
import { I18nProvider } from "@/components/site/i18n-provider";
import { RouteTransition } from "@/components/site/route-transition";
import { DemoBanner } from "@/components/site/demo-banner";
import { OFFICIAL_BRAND_NAME, PUBLIC_LOGO_URL } from "@/lib/brand";
import { SITE_URL, OG_IMAGE } from "@/lib/site-url";
import { isDemoMode } from "@/lib/demo-mode";
import { getAgency } from "@/lib/repo";
import { fallbackOnRepositoryUnavailable, publicAgencyFallback } from "@/lib/static-fallbacks";

const anton = Anton({
  weight: "400",
  subsets: ["latin"],
  display: "swap",
  variable: "--font-anton",
});
const barlowCondensed = Barlow_Condensed({
  weight: ["300", "500", "600", "700", "800"],
  subsets: ["latin"],
  display: "swap",
  variable: "--font-barlow-condensed",
});

const siteName = OFFICIAL_BRAND_NAME;
const siteUrl = SITE_URL;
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
    "Ahmed Red Cars, agence de location de voitures premium au Maroc. Réservez en ligne votre véhicule : citadine, berline, SUV, utilitaire, premium. Prix TTC (TVA 20 % incluse).",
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
    images: [OG_IMAGE],
    title: `${siteName} — Location de voitures au Maroc`,
    description:
      "Réservez en ligne votre véhicule premium auprès d'Ahmed Red Cars : citadine, berline, SUV, utilitaire. Tarifs transparents et service haut de gamme au Maroc.",
  },
  twitter: {
    card: "summary_large_image",
    title: `${siteName} — Location de voitures au Maroc`,
    images: [OG_IMAGE.url],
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
  themeColor: "#0A0A0A",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const agency = await getAgencyForLayout();
  return (
    <html lang="fr" dir="ltr" className={`${anton.variable} ${barlowCondensed.variable}`} suppressHydrationWarning>
      <body className="bg-background font-sans text-foreground antialiased">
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
            <div aria-hidden="true" className="h-[164px] shrink-0 bg-background" />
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
