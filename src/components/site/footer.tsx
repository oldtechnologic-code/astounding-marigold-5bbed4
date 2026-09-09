import Link from "next/link";
import { Car, MapPin, Phone, Mail, Clock, Download } from "lucide-react";
import type { Agency } from "@/lib/types";

const SITE_NAME = "AHMED-RED-CARS";
const PHONE = process.env.NEXT_PUBLIC_CONTACT_PHONE || "+212 522 000 000";
const EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL || "contact@ahmed-red-cars.ma";
const ADDRESS = process.env.NEXT_PUBLIC_ADDRESS || "12 Bd Mohammed V, Casablanca";

const vehicleLinks = [
  { href: "/vehicules", label: "Citadines" },
  { href: "/vehicules", label: "Berlines" },
  { href: "/vehicules", label: "SUV" },
  { href: "/vehicules", label: "Premium" },
  { href: "/vehicules", label: "Utilitaires" },
];

const companyLinks = [
  { href: "/a-propos", label: "À propos" },
  { href: "/services", label: "Nos services" },
  { href: "/contact", label: "Contact" },
  { href: "/conditions", label: "Conditions générales" },
  { href: "/confidentialite", label: "Politique de confidentialité" },
];

export function Footer({ agency }: { agency?: Agency | null }) {
  const phone = agency?.phone || PHONE;
  const email = agency?.email || EMAIL;
  const address = agency ? `${agency.address}, ${agency.city}` : ADDRESS;
  const name = agency?.name || SITE_NAME;

  return (
    <footer className="border-t border-border bg-gradient-navy text-white">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        {/* Top */}
        <div className="grid grid-cols-1 gap-12 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 text-white">
                <Car className="h-6 w-6" />
              </div>
              <div className="flex flex-col">
                <span className="font-display text-lg font-extrabold tracking-tight">{name}</span>
                <span className="text-[10px] uppercase tracking-[0.2em] text-white/50">Location premium · Maroc</span>
              </div>
            </div>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/60">
              Votre agence de location de voitures au Maroc. Une flotte récente, des tarifs
              transparents et un service haut de gamme à Casablanca, Rabat et partout au Royaume.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-white/80">Nos véhicules</h4>
            <ul className="mt-4 space-y-2.5">
              {vehicleLinks.map((l) => (
                <li key={l.label}>
                  <Link href={l.href} className="text-sm text-white/60 transition-colors hover:text-white">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-white/80">Entreprise</h4>
            <ul className="mt-4 space-y-2.5">
              {companyLinks.map((l) => (
                <li key={l.label}>
                  <Link href={l.href} className="text-sm text-white/60 transition-colors hover:text-white">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold uppercase tracking-wider text-white/80">Contact</h4>
            <ul className="mt-4 space-y-3 text-sm text-white/60">
              <li className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                <span>{address}</span>
              </li>
              <li className="flex items-center gap-3">
                <Phone className="h-4 w-4 shrink-0 text-gold" />
                <a href={`tel:${phone}`} className="transition-colors hover:text-white">{phone}</a>
              </li>
              <li className="flex items-center gap-3">
                <Mail className="h-4 w-4 shrink-0 text-gold" />
                <a href={`mailto:${email}`} className="transition-colors hover:text-white">{email}</a>
              </li>
              <li className="flex items-center gap-3">
                <Clock className="h-4 w-4 shrink-0 text-gold" />
                <span>Lun – Dim : 8h – 20h</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom */}
        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 sm:flex-row">
          <p className="text-xs text-white/40">
            © {new Date().getFullYear()} {name}. Tous droits réservés.
          </p>
          <div className="flex items-center gap-6 text-xs text-white/40">
            <Link href="/conditions" className="transition-colors hover:text-white">CGV</Link>
            <Link href="/confidentialite" className="transition-colors hover:text-white">Confidentialité</Link>
            <a href="/ahmed-red-cars-website.zip" download className="inline-flex items-center gap-1.5 transition-colors hover:text-white">
              <Download className="h-3.5 w-3.5" /> Télécharger le projet (ZIP)
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
