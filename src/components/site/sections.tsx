"use client";

import type { CSSProperties } from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown, Star, PhoneCall, MapPin, Phone, Mail, Clock } from "lucide-react";
import { advantages, services, bookingProcess } from "@/lib/content";
import { VehicleSearchForm } from "@/components/site/booking-form";
import { SectionHeading } from "@/components/ui/section-heading";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/components/site/i18n-provider";
import { VehicleCard } from "@/components/site/vehicle-card";
import type { Agency, PublicVehicle } from "@/lib/types";
import { WhatsAppGlyph } from "@/components/site/whatsapp-glyph";
import { useLiveVehicles } from "@/components/site/use-live-vehicles";

// ============================================================
// HERO — bandeau d'encre + photo réelle de la marque, console
// de réservation en relief. Le rouge : uniquement le CTA et
// le mot accentué du titre.
// ============================================================
export function Hero({ vehicles }: { vehicles: PublicVehicle[] }) {
  const { t } = useI18n();
  const liveVehicles = useLiveVehicles(vehicles);
  // Décalage d'apparition (une seule fois, jamais permanent).
  const delay = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;
  return (
    <section className="relative isolate overflow-hidden bg-ink text-ivory">
      {/* Signature de marque : une seule ligne rouge */}
      <div className="absolute inset-x-0 top-0 h-0.5 rule-red opacity-90" aria-hidden="true" />
      {/* Profondeur d'encre très discrète — aucun effet coloré */}
      <div
        className="absolute inset-0 -z-10 bg-[radial-gradient(1100px_480px_at_88%_-12%,rgba(255,255,255,0.05),transparent_62%)]"
        aria-hidden="true"
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-12 pb-16 pt-28 sm:pt-32 lg:grid-cols-[1.04fr_0.96fr] lg:items-center lg:gap-16 lg:pb-24 lg:pt-40">
          {/* — Colonne éditoriale : sur-ligne, H1, sous-texte, CTA, mentions — */}
          <div className="min-w-0">
            <p
              className="hero-rise arc-hero-tracked flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.24em] text-ivory/60"
              style={delay(0)}
            >
              <span className="h-px w-8 shrink-0 bg-red" aria-hidden="true" />
              {t.hero.eyebrow}
            </p>

            <h1
              className="hero-rise mt-6 font-display text-[2.5rem] font-extrabold leading-[1.06] tracking-[-0.04em] text-balance text-white min-[390px]:text-[2.8rem] sm:text-[3.3rem] lg:text-[3.55rem] xl:text-[3.9rem]"
              style={delay(90)}
            >
              {t.hero.title1}
              <span className="block text-ivory/60">{t.hero.title2}</span>
            </h1>

            <p
              className="hero-rise mt-6 max-w-md text-[15px] leading-7 text-ivory/60 sm:text-base sm:leading-8"
              style={delay(180)}
            >
              {t.hero.subtitle}
            </p>

            <div
              className="hero-rise mt-9 flex flex-col gap-3 min-[420px]:flex-row min-[420px]:items-center min-[420px]:gap-4"
              style={delay(260)}
            >
              <Link href="#reservation" className="min-[420px]:shrink-0">
                <Button size="lg" variant="primary" className="w-full min-[420px]:w-auto">
                  {t.hero.ctaPrimary}
                  <ArrowRight className="rtl-flip h-4 w-4" strokeWidth={2.2} />
                </Button>
              </Link>
              <Link href="/vehicules" className="min-w-0 min-[420px]:shrink-0">
                <Button size="lg" variant="outline-light" className="w-full min-[420px]:w-auto">
                  {t.hero.ctaSecondary}
                </Button>
              </Link>
            </div>

            {/* Mentions discrètes : géographie + réassurance */}
            <div
              className="hero-rise mt-9 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-white/10 pt-6 text-xs text-ivory/50"
              style={delay(340)}
            >
              <span className="arc-hero-tracked font-medium tracking-[0.1em] text-ivory/60">{t.hero.geo}</span>
              <span className="h-3 w-px bg-white/15" aria-hidden="true" />
              <span>{t.hero.assurance}</span>
            </div>
          </div>

          {/* — Console de réservation : un composant produit, pas un formulaire posé */}
          <div id="reservation" className="hero-rise w-full min-w-0 scroll-mt-24" style={delay(200)}>
            <div className="overflow-hidden rounded-2xl bg-warm-white text-foreground shadow-deep ring-1 ring-white/10">
              <div className="flex items-center justify-between gap-3 bg-ink px-5 py-3.5">
                <p className="arc-hero-tracked font-display text-[11px] font-bold uppercase tracking-[0.16em] text-ivory/85">
                  {t.booking.title}
                </p>
                <p className="flex items-center gap-2 text-[10.5px] font-medium text-ivory/55">
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-ok" aria-hidden="true" />
                  {t.hero.live}
                </p>
              </div>
              <VehicleSearchForm vehicles={liveVehicles} />
            </div>
          </div>
        </div>
      </div>

      {/* — Photographie cinématique posée en pied d'affiche — */}
      <div className="relative h-[240px] overflow-hidden sm:h-[320px] lg:h-[420px]">
        <div
          className="absolute inset-x-0 top-0 z-10 h-20 bg-gradient-to-b from-ink via-ink/55 to-transparent sm:h-28"
          aria-hidden="true"
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/hero-editorial.jpg"
          alt="Berline premium au crépuscule sur l'esplanade de Rabat — AHMED-RED-CARS"
          className="hero-settle absolute inset-0 h-full w-full object-cover object-[70%_50%] md:object-center"
          decoding="async"
          fetchPriority="low"
        />
      </div>
    </section>
  );
}

// ============================================================
// STATS — bandeau de chiffres sur fond clair, filets de
// séparation (pas de carte flottante).
// ============================================================
export function StatsBar({ vehicles = [] }: { vehicles?: PublicVehicle[] }) {
  const { t } = useI18n();
  // Les chiffres de flotte sont lus dans la donnée réelle — jamais inventés.
  const fleetCount = vehicles.length;
  const categoryCount = new Set(vehicles.map((v) => v.category.name)).size;
  const stats = [
    { value: fleetCount > 0 ? String(fleetCount) : "—", label: t.stats.vehicles },
    { value: categoryCount > 0 ? String(categoryCount) : "—", label: t.stats.categories },
    { value: "20%", label: t.stats.tva },
    { value: "7j/7", label: t.stats.support },
  ];
  return (
    <div className="border-b border-border bg-warm-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <dl className="grid grid-cols-2 gap-px bg-border lg:grid-cols-4">
          {stats.map((s) => (
            <div
              key={s.label}
              className="flex flex-col-reverse bg-warm-white px-4 py-5 sm:px-6 lg:py-6"
            >
              <dt className="mt-1.5 text-[10.5px] font-medium uppercase tracking-[0.13em] text-foreground-faint">
                {s.label}
              </dt>
              <dd className="font-display text-[1.55rem] font-extrabold leading-none tracking-[-0.03em] text-foreground tnum lg:text-[1.75rem]">
                {s.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}

// ============================================================
// FLOTTE — aperçu populaires
// ============================================================
export function FleetPreview({ vehicles }: { vehicles: PublicVehicle[] }) {
  const { t } = useI18n();
  const liveVehicles = useLiveVehicles(vehicles);
  // Sélection : les véhicules actuellement disponibles d'abord, dans l'ordre
  // de la flotte. Aucun classement « populaire » ou statut déduit côté client.
  const popular = liveVehicles
    .filter((v) => v.status === "available")
    .slice(0, 3);
  return (
    <section className="bg-warm-white py-14 sm:py-18 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-end sm:gap-6">
          <SectionHeading
            align="left"
            eyebrow={t.fleet.eyebrow}
            title={t.common.fleetPreviewTitle}
            description={t.common.fleetPreviewDesc}
          />
          <Link
            href="/vehicules"
            className="link-accent shrink-0 text-sm sm:mb-1.5"
          >
            {t.nav.fleet}
            <ArrowRight className="rtl-flip h-4 w-4" />
          </Link>
        </div>
        {popular.length > 0 ? (
          <div className="mt-9 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3 lg:gap-6">
            {popular.map((v) => (
              <VehicleCard key={v.id} vehicle={v} />
            ))}
          </div>
        ) : (
          <div className="mt-10 rounded-2xl border border-dashed border-border-strong bg-surface px-6 py-14 text-center">
            <p className="text-sm font-medium text-foreground-soft">{t.common.noVehicle}</p>
            <Link href="/contact" className="mt-4 inline-flex text-sm font-semibold text-red hover:text-red-deep">
              {t.contact.send} <ArrowRight className="rtl-flip h-4 w-4" />
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}

// ============================================================
// AVANTAGES — mosaïque de cellules à filets (pas d'empilement
// de cartes identiques).
// ============================================================
export function AdvantagesSection() {
  const { t } = useI18n();
  return (
    <section className="bg-ivory py-14 sm:py-18 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow={t.advantages.eyebrow}
          title={t.advantages.title}
          description={t.advantages.desc}
        />
        <div className="mt-10 grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-border bg-border sm:mt-12 sm:grid-cols-2 lg:grid-cols-3">
          {t.advantages.items.map((a, idx) => {
            const Icon = advantages[idx]?.icon;
            return (
              <div
                key={idx}
                className="group bg-surface p-6 transition-colors duration-300 hover:bg-warm-white sm:p-7"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-warm-white text-foreground transition-colors duration-300 group-hover:border-red/25 group-hover:text-red">
                  {Icon && <Icon className="h-[19px] w-[19px]" strokeWidth={1.8} />}
                </div>
                <h3 className="mt-5 font-display text-[16px] font-bold leading-snug tracking-[-0.015em] text-foreground">
                  {a.title}
                </h3>
                <p className="mt-2 text-[13.5px] leading-6 text-foreground-soft">{a.desc}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

// ============================================================
// SERVICES — liste éditoriale en deux colonnes, filets.
// ============================================================
export function ServicesSection() {
  const { t } = useI18n();
  return (
    <section className="bg-warm-white py-14 sm:py-18 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow={t.services.eyebrow}
          title={t.services.title}
          description={t.services.desc}
        />
        <div className="mt-10 grid grid-cols-1 gap-x-14 sm:mt-12 lg:grid-cols-2">
          {t.services.items.map((s, idx) => {
            const Icon = services[idx]?.icon;
            return (
              <div
                key={idx}
                className="group flex items-start gap-4 border-b border-border py-6 transition-colors duration-300 last:border-b-0 sm:gap-5 lg:odd:border-b lg:[&:nth-last-child(-n+2)]:border-b-0"
              >
                <div className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border bg-surface text-foreground transition-colors duration-300 group-hover:border-red/30 group-hover:text-red">
                  {Icon && <Icon className="h-[19px] w-[19px]" strokeWidth={1.8} />}
                </div>
                <div className="min-w-0">
                  <h3 className="font-display text-[16px] font-bold leading-snug tracking-[-0.015em] text-foreground">
                    {s.title}
                  </h3>
                  <p className="mt-1.5 text-[13.5px] leading-6 text-foreground-soft">{s.desc}</p>
                </div>
                <span className="ms-auto hidden self-center text-[11px] font-semibold tabular-nums text-foreground-faint sm:block">
                  {String(idx + 1).padStart(2, "0")}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

// ============================================================
// PROCESS — quatre temps, ligne de fuite et marqueurs.
// ============================================================
export function ProcessSection() {
  const { t } = useI18n();
  return (
    <section className="bg-ivory py-14 sm:py-18 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow={t.process.eyebrow}
          title={t.process.title}
          description={t.process.desc}
        />
        <div className="mt-10 grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-border bg-border sm:mt-12 sm:grid-cols-2 lg:grid-cols-4">
          {t.process.steps.map((p, i) => (
            <div key={i} className="relative bg-surface p-6 sm:p-7">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-foreground-faint">
                  {bookingProcess[i]?.step ?? String(i + 1).padStart(2, "0")}
                </span>
                <span className="h-1.5 w-1.5 rounded-full bg-red" aria-hidden="true" />
              </div>
              <h3 className="mt-4 font-display text-[16px] font-bold leading-snug tracking-[-0.01em] text-foreground">
                {p.title}
              </h3>
              <p className="mt-2 text-[13.5px] leading-6 text-foreground-soft">{p.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ============================================================
// TÉMOIGNAGES — citations éditoriales.
// ============================================================
export function TestimonialsSection() {
  const { t } = useI18n();
  return (
    <section className="bg-warm-white py-14 sm:py-18 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow={t.testimonials.eyebrow}
          title={t.testimonials.title}
          description={t.testimonials.desc}
        />
        <div className="mt-10 grid grid-cols-1 gap-5 sm:mt-12 md:grid-cols-3 lg:gap-6">
          {t.testimonials.items.map((tm, idx) => (
            <figure key={idx} className="flex flex-col rounded-2xl border border-border bg-surface p-6 shadow-soft sm:p-7">
              <div className="flex items-center justify-between">
                <div className="flex gap-0.5" aria-hidden="true">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className="h-3.5 w-3.5 fill-[#C9A227] text-[#C9A227]" />
                  ))}
                </div>
                <span className="font-display text-2xl leading-none text-foreground/15" aria-hidden="true">“</span>
              </div>
              <blockquote className="mt-3 flex-1 text-[14px] leading-7 text-foreground-soft">
                “{tm.quote}”
              </blockquote>
              <figcaption className="mt-6 flex items-center gap-3 border-t border-border pt-5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-graphite font-display text-[11px] font-bold text-ivory">
                  {tm.name.split(" ").map((w) => w[0]).join("")}
                </div>
                <div className="min-w-0">
                  <div className="truncate text-[13px] font-semibold text-foreground">{tm.name}</div>
                  <div className="truncate text-[11.5px] text-foreground-faint">{tm.role}</div>
                </div>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

// ============================================================
// FAQ — accordéon éditorial à filets (sans cartes).
// ============================================================
export function FaqSection() {
  const { t } = useI18n();
  return (
    <section className="bg-ivory py-14 sm:py-18 lg:py-24">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow={t.faq.eyebrow}
          title={t.faq.title}
          description={t.faq.desc}
        />
        <div className="mt-10 border-t border-border-strong/60">
          {t.faq.items.map((f, idx) => (
            <details key={idx} className="group border-b border-border-strong/60">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-[15px] font-semibold text-foreground transition-colors hover:text-red-deep [&::-webkit-details-marker]:hidden">
                {f.q}
                <ChevronDown className="h-5 w-5 shrink-0 text-foreground-faint transition-transform duration-200 group-open:rotate-180 group-open:text-red" />
              </summary>
              <p className="max-w-2xl pb-6 pe-8 text-sm leading-7 text-foreground-soft">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

// ============================================================
// CONTACT — coordonnées en lignes, panneau livraison sombre.
// ============================================================
export function ContactSection({ agency }: { agency?: Agency | null }) {
  const { t } = useI18n();
  const phone = agency?.phone?.trim() || "+212 661 412759";
  const email = agency?.email?.trim() || "contact@ahmed-red-cars.ma";
  const address = agency?.address?.trim()
    ? `${agency.address}${agency.city ? `, ${agency.city}` : ""}`
    : "12 Bd Mohammed V, Casablanca";
  const waNumber = phone.replace(/[^0-9]/g, "");

  const rows = [
    { icon: MapPin, label: t.contact.address, value: address, href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`, external: true },
    { icon: Phone, label: t.contact.phone, value: phone, href: `tel:${phone}`, ltr: true },
    { icon: Mail, label: t.contact.email, value: email, href: `mailto:${email}` },
    { icon: Clock, label: t.contact.hours, value: "8h – 20h", ltr: true },
  ];

  return (
    <section className="bg-warm-white py-14 sm:py-18 lg:py-24">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-9 px-4 sm:px-6 lg:grid-cols-2 lg:gap-14 lg:px-8">
        <div className="min-w-0">
          <SectionHeading
            align="left"
            eyebrow={t.contact.eyebrow}
            title={t.contact.title}
            description={t.contact.desc}
          />

          <dl className="mt-8 border-t border-border">
            {rows.map((r) => (
              <div key={r.label} className="flex items-start gap-4 border-b border-border py-4">
                <r.icon className="mt-0.5 h-4 w-4 shrink-0 text-foreground-faint" strokeWidth={1.8} aria-hidden="true" />
                <dt className="w-[5.5rem] shrink-0 text-[11px] font-semibold uppercase tracking-[0.11em] text-foreground-faint">
                  {r.label}
                </dt>
                <dd className="min-w-0 flex-1 text-right text-[13.5px] font-medium leading-6 text-foreground">
                  {r.href ? (
                    <a
                      href={r.href}
                      dir={r.ltr ? "ltr" : undefined}
                      {...(r.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                      className="transition-colors hover:text-red-deep"
                    >
                      {r.value}
                    </a>
                  ) : (
                    <span dir={r.ltr ? "ltr" : undefined} className="tabular-nums">{r.value}</span>
                  )}
                </dd>
              </div>
            ))}
          </dl>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <a href={`tel:${phone}`} className="inline-flex">
              <Button variant="outline" size="md">
                <PhoneCall className="h-4 w-4" strokeWidth={2} />
                {phone}
              </Button>
            </a>
            <a
              href={`https://wa.me/${waNumber}?text=${encodeURIComponent(t.common.whatsappMsg)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 items-center gap-2 rounded-full bg-[#1FA855] px-5 text-sm font-semibold text-white shadow-soft transition-[filter,transform] duration-200 hover:brightness-105 active:scale-[0.98]"
            >
              <WhatsAppGlyph className="h-4 w-4" />
              WhatsApp
            </a>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-3xl bg-graphite p-7 text-ivory shadow-lift sm:p-9">
          <div className="h-0.5 w-12 rule-red" aria-hidden="true" />
          <h3 className="mt-6 font-display text-xl font-bold tracking-[-0.02em] text-white">
            {t.contact.deliveryTitle}
          </h3>
          <p className="mt-3 max-w-md text-sm leading-7 text-ivory/65">{t.contact.deliveryDesc}</p>
          <div className="mt-7 flex flex-wrap gap-2">
            {t.contact.zones.map((l) => (
              <span
                key={l}
                className="rounded-full border border-white/12 bg-white/[0.05] px-3 py-1.5 text-xs font-medium text-ivory/80"
              >
                {l}
              </span>
            ))}
          </div>
          <Link
            href="/contact"
            className="link-accent mt-8 inline-flex text-sm text-ivory hover:text-white"
          >
            {t.contact.send} <ArrowRight className="rtl-flip h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}

// ============================================================
// CTA FINAL — bande sombre mesurée, une seule action.
// ============================================================
export function FinalCta() {
  const { t } = useI18n();
  return (
    <section className="bg-warm-white px-4 pb-14 sm:px-6 sm:pb-18 lg:px-8 lg:pb-24">
      <div className="band-dark relative mx-auto max-w-7xl overflow-hidden rounded-3xl px-6 py-14 text-center sm:px-12 sm:py-20">
        <div className="absolute inset-x-0 top-0 h-0.5 rule-red opacity-90" aria-hidden="true" />
        <p className="mb-4 inline-flex items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-red">
          <span className="h-px w-7 bg-red/60" aria-hidden="true" />
          {t.finalCta.eyebrow}
          <span className="h-px w-7 bg-red/60" aria-hidden="true" />
        </p>
        <h2 className="mx-auto max-w-2xl font-display text-[1.75rem] font-extrabold leading-[1.1] tracking-[-0.035em] text-balance text-white sm:text-[2.4rem]">
          {t.finalCta.title}
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-[15px] leading-7 text-ivory/65">{t.finalCta.desc}</p>
        <Link href="/vehicules" className="mt-8 inline-block">
          <Button size="lg" variant="primary">
            {t.finalCta.cta}
            <ArrowRight className="rtl-flip h-4 w-4" strokeWidth={2.2} />
          </Button>
        </Link>
      </div>
    </section>
  );
}
