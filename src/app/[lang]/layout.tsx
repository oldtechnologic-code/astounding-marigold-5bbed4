import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import {
  Amiri,
  Fraunces,
  Manrope,
  Readex_Pro,
  Unbounded,
} from "next/font/google";
import "../globals.css";
import "../refonte.css";
import "../premium.css";
import "../premium-v2.css";
// Système de boutons (deux variantes, une seule géométrie) — chargé en
// DERNIER : c'est la source de vérité de `.btn-primary` / `.btn-secondary`.
import "../buttons.css";
import "../fleet.css";
// Carrousel « Notre flotte » à focus central — chargé après tout le reste :
// ses règles (états de slide, flèches, pastilles) priment sur les habillages
// historiques de la section (refonte.css, premium-v2.css).
import "../fleet-focus.css";
// Section « Showroom » (roue de panneaux 3D) — styles propres, préfixés `showroom`.
import "../showroom.css";
// Section « Voiture du mois » — styles propres, préfixés `vdm`.
import "../car-of-month.css";
import "../booking-onboarding.css";
import "../pro-mobile.css";
// En-tête mobile (≤ 1023 px) et menu burger — chargé EN DERNIER : c'est la
// source de vérité de la pilule mobile et du panneau plein écran. Le
// desktop (≥ 1024 px) n'y est pas touché.
import "../mobile-nav.css";
// Pied de page (fond --ink-deep, colonnes, nom géant) — chargé EN DERNIER :
// ses règles priment sur les habillages historiques de `footer` encore
// présents dans refonte.css / premium.css / premium-v2.css.
import "../footer.css";
// Principes Virtuo (accueil) — chargé EN DERNIER : cartons nets (contour
// 1 px noir 10 %, aucune ombre), pilules secondaires d'encre et titres en
// casse normale. Aucune couleur, police ni animation ajoutée.
import "../virtuo.css";
// Boutons d'action pleine largeur (« Organiser mon arrivée »,
// « Découvrir nos véhicules ») — chargé APRÈS virtuo.css, qui fige la
// pilule à 48 px : mobile 56 px pleine largeur, desktop largeur auto.
// Aucune couleur, police ni rayon ajoutés ; seule la flèche bouge.
import "../action-buttons.css";
// Hiérarchie de surfaces claires : tokens et états des cartes/formulaires.
import "../white-surface-system.css";
// SYSTÈME DE SURFACES (sections `data-surface="light|warm|dark"`) —
// chargé EN DERNIER : il peint le fond de chaque section et, sur les
// surfaces d'encre, réécrit localement les jetons de texte et de filet
// (contraste AA). Les deux variantes de warm (neutral / crème) sont dans
// globals.css ; le choix se fait sur <html data-warm="…"> ci-dessous.
import "../surfaces.css";
// Mises en page propres à l'accueil (mosaïque, frise, bento…) — après le
// système de surfaces, qui reste la seule source des fonds.
import "../home-layout.css";
// Typographie globale hors titres (Manrope + inherit formulaires/boutons)
// et mise en page éditoriale centrée du Hero — chargé en dernier.
import "@/components/site/hero-slide-layout.css";
// Presentation-only refinements shared by the public experience.
import "../luxury-redesign.css";
import "../cinematic-motion.css";
import { Navbar } from "@/components/site/navbar";
import { Footer } from "@/components/site/footer";
import { I18nProvider } from "@/components/site/i18n-provider";
import { RouteTransition } from "@/components/site/route-transition";
import { MotionDirector } from "@/components/site/motion-director";
import { DemoBanner } from "@/components/site/demo-banner";
import { OFFICIAL_BRAND_NAME, PUBLIC_LOGO_URL } from "@/lib/brand";
import { SITE_URL, OG_IMAGE } from "@/lib/site-url";
import { isDemoMode } from "@/lib/demo-mode";
import { WARM_OVERRIDE_ENABLED, warmOverrideScript, type WarmVariant } from "@/lib/warm-surface";
import { getAgency } from "@/lib/repo";
import { fallbackOnRepositoryUnavailable, publicAgencyFallback } from "@/lib/static-fallbacks";
import { dictionaries, type Locale } from "@/lib/messages";
import { LOCALES, isLocale } from "@/lib/i18n-routing";
import { languageAlternates, OG_LOCALES } from "@/lib/seo";

// ============================================================
// TYPOGRAPHIE DU HERO — auto-hébergée via next/font/google (aucune autre police chargée).
// Variante par défaut : "editorial" (Fraunces + Manrope en latin, Amiri + Readex Pro en arabe).
// Variante de secours : passer `HERO_FONT_VARIANT` à "modern" (Unbounded + Readex Pro).
// ============================================================
type HeroFontVariant = "editorial" | "modern";
const HERO_FONT_VARIANT: HeroFontVariant = "editorial";

const fraunces = Fraunces({
  weight: "variable",
  axes: ["opsz"],
  style: ["normal", "italic"],
  subsets: ["latin"],
  display: "swap",
  fallback: ["Georgia", "Cambria", "Times New Roman", "Times", "serif"],
  variable: "--font-fraunces",
});

const manrope = Manrope({
  weight: "variable",
  subsets: ["latin"],
  display: "swap",
  fallback: [
    "ui-sans-serif",
    "system-ui",
    "-apple-system",
    "Segoe UI",
    "Roboto",
    "Helvetica Neue",
    "Arial",
    "sans-serif",
  ],
  variable: "--font-manrope",
});

const amiri = Amiri({
  weight: ["400", "700"],
  style: ["normal"],
  subsets: ["arabic"],
  preload: false,
  display: "swap",
  fallback: [
    "Geeza Pro",
    "Traditional Arabic",
    "Simplified Arabic",
    "Times New Roman",
    "serif",
  ],
  variable: "--font-amiri",
});

const readexPro = Readex_Pro({
  weight: "variable",
  subsets: ["arabic"],
  preload: false,
  display: "swap",
  fallback: ["Geeza Pro", "Segoe UI", "Tahoma", "Arial", "sans-serif"],
  variable: "--font-readex-pro",
});

// Variante de secours (« modern » : Unbounded + Readex Pro latin/arabe),
// preload: false pour n'émettre aucun préchargement tant que "editorial" est actif.
const unbounded = Unbounded({
  weight: "variable",
  subsets: ["latin"],
  preload: false,
  display: "swap",
  fallback: ["ui-sans-serif", "system-ui", "Segoe UI", "Arial", "sans-serif"],
  variable: "--font-unbounded",
});

const readexProModern = Readex_Pro({
  weight: "variable",
  subsets: ["latin", "arabic"],
  preload: false,
  display: "swap",
  fallback: [
    "ui-sans-serif",
    "system-ui",
    "Geeza Pro",
    "Segoe UI",
    "Tahoma",
    "sans-serif",
  ],
  variable: "--font-readex-modern",
});

const siteName = OFFICIAL_BRAND_NAME;
const siteUrl = SITE_URL;
// ============================================================
// SURFACE « WARM » — LA VARIANTE PAR DÉFAUT, DÉFINIE ICI ET NULLE PART AILLEURS.
// `neutral` (gris neutre) ou `cream` (crème). Les canaux HSL des deux
// variantes sont dans `globals.css` ; les sections concernées portent
// `data-surface="warm"`. Pour changer de teinte sur tout le site :
// cette seule ligne (ou `?warm=cream` en développement / preview).
// ============================================================
const DEFAULT_WARM_VARIANT: WarmVariant = "neutral";
// Mode démo (DEMO_MODE=true) : bannière sur toutes les pages + noindex.
// NB : DEMO_MODE doit être identique au build et au runtime pour que les
// pages statiques et la bannière restent cohérentes.
const demoMode = isDemoMode();

async function getAgencyForLayout() {
  return getAgency().catch(fallbackOnRepositoryUnavailable(publicAgencyFallback, "layout"));
}

type LayoutParams = Promise<{ lang: string }>;

/** Une version de chaque page par langue : /…, /ar/…, /en/… (voir src/middleware.ts). */
export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

function layoutLocale(lang: string): Locale {
  return isLocale(lang) ? lang : "fr";
}

export async function generateMetadata({ params }: { params: LayoutParams }): Promise<Metadata> {
  const locale = layoutLocale((await params).lang);
  const seo = dictionaries[locale].seo;
  const title = `${siteName} — ${seo.siteTitleSuffix}`;
  const alternates = languageAlternates("/", locale);
  return {
    metadataBase: new URL(siteUrl),
    icons: {
      icon: [
        { url: "/brand/favicon-CA0215.ico", sizes: "48x48", type: "image/x-icon" },
        { url: "/brand/icon-CA0215.png", sizes: "192x192", type: "image/png" },
      ],
      apple: [{ url: "/brand/apple-icon-CA0215.png", sizes: "180x180", type: "image/png" }],
    },
    title: {
      default: title,
      template: `%s | ${siteName}`,
    },
    description: seo.siteDescription,
    keywords: seo.keywords,
    alternates,
    openGraph: {
      type: "website",
      locale: OG_LOCALES[locale],
      alternateLocale: LOCALES.filter((l) => l !== locale).map((l) => OG_LOCALES[l]),
      url: alternates.canonical,
      siteName,
      images: [OG_IMAGE],
      title,
      description: seo.ogDescription,
    },
    twitter: {
      card: "summary_large_image",
      title,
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
}

export const viewport: Viewport = {
  themeColor: "hsl(0 0% 4%)",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({ children, params }: { children: React.ReactNode; params: LayoutParams }) {
  const { lang } = await params;
  // Segment inconnu (ex. /fichier-absent.jpg, que le middleware ne réécrit pas) : 404 globale.
  if (!isLocale(lang)) notFound();
  const locale = layoutLocale(lang);
  const agency = await getAgencyForLayout();
  const fontVariables =
    HERO_FONT_VARIANT === "modern"
      ? `${unbounded.variable} ${readexProModern.variable} ${amiri.variable} ${readexPro.variable}`
      : `${fraunces.variable} ${manrope.variable} ${amiri.variable} ${readexPro.variable}`;

  return (
    <html
      lang={locale}
      dir={locale === "ar" ? "rtl" : "ltr"}
      className={fontVariables}
      data-hero-font={HERO_FONT_VARIANT}
      data-warm={DEFAULT_WARM_VARIANT}
      suppressHydrationWarning
    >
      <body className="bg-background font-sans text-foreground antialiased">
        {/* APERÇU DE LA SURFACE « WARM » — développement et previews Vercel
            uniquement (`?warm=neutral` / `?warm=cream`). Le script tourne
            avant tout contenu du corps : aucune bascule visible. En
            production il n'est pas émis, le paramètre est ignoré. */}
        {WARM_OVERRIDE_ENABLED ? (
          <script
            id="warm-variant-override"
            dangerouslySetInnerHTML={{ __html: warmOverrideScript() }}
          />
        ) : null}
        <I18nProvider initialLocale={locale}>
          <div className="flex min-h-screen flex-col">
            {demoMode ? <DemoBanner /> : null}
            <RouteTransition />
            <MotionDirector />
            <Navbar agency={agency} />
            <main className="flex-1">{children}</main>
            <Footer agency={agency} />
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
