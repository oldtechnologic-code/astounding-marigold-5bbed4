import Link from "next/link";
import { ChevronDown, Star, PhoneCall } from "lucide-react";
import { advantages, services, bookingProcess, testimonials, faqItems } from "@/lib/content";
import { VehicleSearchForm } from "@/components/site/booking-form";
import { SectionHeading } from "@/components/ui/section-heading";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { PublicVehicle } from "@/lib/types";

// ===================== HERO =====================
export function Hero({ vehicles }: { vehicles: PublicVehicle[] }) {
  return (
    <section className="relative overflow-hidden bg-hero">
      {/* Image Mustang supercar en fond avec dégradé sombre à gauche pour la lisibilité */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/hero-forest.jpg"
        alt="Mustang supercar premium AHMED-RED-CARS"
        className="absolute inset-0 h-full w-full object-cover object-center"
        fetchPriority="high"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-[#050506] via-[#050506]/80 to-[#050506]/25" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#050506] via-transparent to-[#050506]/70" />

      {/* Halos néon */}
      <div className="absolute inset-0 opacity-40 [background-image:radial-gradient(circle_at_72%_55%,rgba(255,42,54,0.28),transparent_45%),radial-gradient(circle_at_90%_20%,rgba(255,42,54,0.18),transparent_40%)]" />
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#ff2a36]/70 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-[#ff2a36]/40 to-transparent" />

      <div className="relative mx-auto max-w-7xl px-4 pb-24 pt-36 sm:px-6 lg:px-8 lg:pt-44">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2">
          <div>
            <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-gold backdrop-blur">
              <span className="h-1.5 w-1.5 rounded-full bg-gold" />
              Agence de location premium · Maroc
            </p>
            <h1 className="text-balance font-display text-4xl font-extrabold leading-tight text-white sm:text-5xl lg:text-[3.4rem]">
              Louez votre voiture avec <span className="text-gradient-gold neon-red">élégance</span> et <span className="text-gradient-gold neon-red">sérénité</span>
            </h1>
            <p className="mt-5 max-w-lg text-lg leading-relaxed text-white/70">
              Découvrez notre flotte récente et réservez en ligne votre véhicule idéal. Tarifs
              transparents, TVA 20% incluse et un service haut de gamme à Casablanca, Rabat et partout au Maroc.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link href="/vehicules">
                <Button size="lg" variant="red">Découvrir la flotte</Button>
              </Link>
              <a href="tel:+212661412759" className="inline-flex items-center gap-2 text-white/80 transition-colors hover:text-white">
                <PhoneCall className="h-5 w-5 text-gold" /> +212 661 412759
              </a>
            </div>
          </div>

          <div>
            <VehicleSearchForm vehicles={vehicles} />
          </div>
        </div>
      </div>
    </section>
  );
}

// ===================== STATS =====================
export function StatsBar() {
  const stats = [
    { value: "14+", label: "Véhicules récents" },
    { value: "6", label: "Catégories de véhicules" },
    { value: "20%", label: "TVA incluse" },
    { value: "7j/7", label: "Support client" },
  ];
  return (
    <div className="relative z-10 mx-auto -mt-12 max-w-5xl px-4 sm:px-6 lg:px-8">
      <div className="grid grid-cols-2 gap-6 rounded-3xl border border-border bg-card p-8 shadow-xl shadow-black/40 backdrop-blur sm:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="text-center">
            <div className="font-display text-3xl font-extrabold text-navy">{s.value}</div>
            <div className="mt-1 text-sm text-muted-foreground">{s.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ===================== ADVANTAGES =====================
export function AdvantagesSection() {
  return (
    <section className="py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Pourquoi nous choisir"
          title="Une expérience de location haut de gamme"
          description="Nous mettons l'accent sur la transparence, la qualité et la simplicité pour que votre location soit une expérience sans stress."
        />
        <div className="mt-14 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {advantages.map((a) => (
            <div key={a.title} className="card-hover rounded-3xl border border-border bg-card p-7">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gold-soft text-navy">
                <a.icon className="h-6 w-6" />
              </div>
              <h3 className="mt-5 font-display text-lg font-bold text-navy">{a.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{a.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ===================== SERVICES =====================
export function ServicesSection() {
  return (
    <section className="bg-[#0a0a0e] py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Nos services"
          title="Tout pour votre mobilité"
          description="Des services pensés pour les particuliers comme pour les professionnels, partout au Maroc."
        />
        <div className="mt-14 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((s) => (
            <div key={s.title} className="rounded-3xl border border-border bg-background p-7 transition-colors hover:border-[#ff2a36]/50">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-navy text-white">
                <s.icon className="h-6 w-6" />
              </div>
              <h3 className="mt-5 font-display text-lg font-bold text-navy">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ===================== PROCESS =====================
export function ProcessSection() {
  return (
    <section className="py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Comment ça marche"
          title="Réservation en 4 étapes"
          description="Réservez votre véhicule en quelques minutes, directement en ligne."
        />
        <div className="mt-14 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {bookingProcess.map((p, i) => (
            <div key={p.step} className="relative rounded-3xl border border-border bg-card p-7">
              <span className="font-display text-5xl font-extrabold text-[#ff2a36]/30">{p.step}</span>
              <h3 className="mt-3 font-display text-lg font-bold text-navy">{p.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{p.desc}</p>
              {i < bookingProcess.length - 1 && (
                <span className="absolute right-0 top-1/2 hidden -translate-y-1/2 text-[#ff2a36] lg:block">→</span>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ===================== TESTIMONIALS =====================
export function TestimonialsSection() {
  return (
    <section className="bg-[#0a0a0e] py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Témoignages"
          title="Ils nous ont fait confiance"
          description="La satisfaction de nos clients est notre meilleure publicité."
        />
        <div className="mt-14 grid grid-cols-1 gap-6 md:grid-cols-3">
          {testimonials.map((t) => (
            <div key={t.name} className="card-hover rounded-3xl border border-border bg-background p-8">
              <div className="flex gap-1">
                {Array.from({ length: t.rating }).map((_, i) => (
                  <Star key={i} className="h-4 w-4 fill-amber-400 text-amber-400" />
                ))}
              </div>
              <p className="mt-4 text-sm leading-relaxed text-muted-foreground">“{t.quote}”</p>
              <div className="mt-6 flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-navy font-display font-bold text-white">
                  {t.name.split(" ").map((w) => w[0]).join("")}
                </div>
                <div>
                  <div className="text-sm font-semibold text-navy">{t.name}</div>
                  <div className="text-xs text-muted-foreground">{t.role}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ===================== FAQ =====================
export function FaqSection() {
  return (
    <section className="py-24">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="FAQ"
          title="Questions fréquentes"
          description="Les réponses aux questions les plus courantes."
        />
        <div className="mt-12 space-y-4">
          {faqItems.map((f) => (
            <details key={f.q} className="group rounded-2xl border border-border bg-card p-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-navy">
                {f.q}
                <ChevronDown className="h-5 w-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

// ===================== FINAL CTA =====================
export function FinalCta() {
  return (
    <section className="px-4 pb-24 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl overflow-hidden rounded-[2.5rem] bg-hero px-8 py-16 text-center sm:px-16">
        <p className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-gold">Prêt à prendre la route ?</p>
        <h2 className="text-balance font-display text-3xl font-extrabold text-white sm:text-4xl">
          Réservez dès maintenant votre véhicule idéal
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-white/70">
          Choisissez parmi notre flotte récente et profitez d'un tarif transparent avec TVA 20% incluse.
        </p>
        <Link href="/vehicules" className="mt-8 inline-block">
          <Button size="lg" variant="red">Voir la flotte & réserver</Button>
        </Link>
      </div>
    </section>
  );
}

// ===================== CONTACT =====================
export function ContactSection() {
  return (
    <section className="bg-[#0a0a0e] py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow="Contact"
          title="Nous sommes à votre écoute"
          description="Une question ? Un besoin spécifique ? Contactez-nous, nous répondons rapidement."
        />
        <div className="mt-12 grid grid-cols-1 gap-8 lg:grid-cols-2">
          <div className="rounded-3xl border border-border bg-background p-8">
            <h3 className="font-display text-lg font-bold text-navy">Nos coordonnées</h3>
            <div className="mt-6 space-y-5 text-sm">
              <p className="flex items-start gap-3"><span className="font-semibold text-navy">Adresse :</span> 12 Bd Mohammed V, Casablanca</p>
              <p className="flex items-center gap-3"><span className="font-semibold text-navy">Téléphone :</span> +212 661 412759</p>
              <p className="flex items-center gap-3"><span className="font-semibold text-navy">Email :</span> contact@ahmed-red-cars.ma</p>
              <p className="flex items-center gap-3"><span className="font-semibold text-navy">Horaires :</span> Lun – Dim, 8h – 20h</p>
            </div>
            <Link href="/contact" className="mt-8 inline-block">
              <Button variant="secondary">Envoyer un message</Button>
            </Link>
          </div>
          <div className="rounded-3xl border border-border bg-gradient-navy p-8 text-white">
            <h3 className="font-display text-lg font-bold">Livraison & prise en charge</h3>
            <p className="mt-3 text-sm leading-relaxed text-white/70">
              Nous livrons votre véhicule à l'aéroport, à votre hôtel ou à votre domicile à Casablanca,
              Rabat et dans les grandes villes, selon disponibilité.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              {["Aéroport Mohammed V", "Aéroport Rabat-Salé", "Centre-ville Casablanca", "Centre-ville Rabat", "Gare Casa-Voyageurs"].map((l) => (
                <span key={l} className="rounded-full bg-white/10 px-3 py-1 text-xs">{l}</span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
