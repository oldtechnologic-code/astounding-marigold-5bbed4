import type { Metadata } from "next";
import { getLocale } from "next-intl/server";
import { agency } from "@/config/agency";
import {
  ibmPlexSansArabic,
  dmMono,
  hankenGrotesk,
  newsreader,
  notoNaskhArabic,
} from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Ahmed Red Cars",
    template: "%s | Ahmed Red Cars",
  },
  description: "Location de voitures à Rabat et Salé.",
  applicationName: agency.name,
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const locale = await getLocale();
  const direction = locale === "ar" ? "rtl" : "ltr";
  const fontClasses = [
    newsreader.variable,
    hankenGrotesk.variable,
    dmMono.variable,
    notoNaskhArabic.variable,
    ibmPlexSansArabic.variable,
  ].join(" ");

  return (
    <html lang={locale} dir={direction} className={fontClasses}>
      <body>{children}</body>
    </html>
  );
}
