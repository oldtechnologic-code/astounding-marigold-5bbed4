import localFont from "next/font/local";

export const newsreader = localFont({
  src: [
    {
      path: "../assets/fonts/newsreader-latin-variable.woff2",
      style: "normal",
    },
    {
      path: "../assets/fonts/newsreader-latin-italic-variable.woff2",
      style: "italic",
    },
  ],
  variable: "--font-newsreader",
  weight: "200 900",
  display: "swap",
  preload: true,
});

export const hankenGrotesk = localFont({
  src: "../assets/fonts/hanken-grotesk-latin-variable.woff2",
  variable: "--font-hanken-grotesk",
  weight: "100 900",
  display: "swap",
  preload: true,
});

export const dmMono = localFont({
  src: "../assets/fonts/dm-mono-latin-400.woff2",
  variable: "--font-dm-mono",
  weight: "400",
  display: "swap",
});

export const notoNaskhArabic = localFont({
  src: "../assets/fonts/noto-naskh-arabic-500.woff2",
  variable: "--font-noto-naskh-arabic",
  weight: "500",
  display: "swap",
});

export const ibmPlexSansArabic = localFont({
  src: [
    { path: "../assets/fonts/ibm-plex-sans-arabic-400.woff2", weight: "400" },
    { path: "../assets/fonts/ibm-plex-sans-arabic-500.woff2", weight: "500" },
  ],
  variable: "--font-ibm-plex-sans-arabic",
  display: "swap",
});
