"use client";

import Link from "next/link";
import { ArrowRight, ChevronDown, Star, PhoneCall } from "lucide-react";
import { advantages, services, bookingProcess } from "@/lib/content";
import { VehicleSearchForm } from "@/components/site/booking-form";
import { SectionHeading } from "@/components/ui/section-heading";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/components/site/i18n-provider";
import { VehicleCard } from "@/components/site/vehicle-card";
import type { PublicVehicle } from "@/lib/types";

// ============================================================
// HERO — bandeau d'encre + photo réelle de la marque, console
// de réservation en relief. Le rouge : uniquement le CTA et
// le mot accentué du titre.
// ============================================================
export function Hero({ vehicles }: { vehicles: PublicVehicle[] }) {
  const { t } = useI18n();
  return (
    <section className="relative overflow-hidden bg-ink text-ivory">
      {/* Photo — lisible, voilée sans effet « néon » */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/hero-gtr-home.jpg"
        alt="Supercar GTR premium AHMED-RED-CARS à coucher de soleil"
        className="absolute inset-0 h-full w-full object-cover object-[50%_42%]"
        fetchPriority="high"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/62 to-black/30" aria-hidden="true" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/88 via-black/10 to-black/45" aria-hidden="true" />
      <div className="absolute inset-x-0 top-0 h-0.5 rule-red opacity-90" aria-hidden="true" />

      <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 pb-20 pt-28 sm:px-6 sm:pt-32 lg:grid-cols-[1.02fr_0.98fr] lg:gap-14 lg:px-8 lg:pb-28 lg:pt-40">
        <div>
          <p className="mb-5 inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1.5 text-[10.5px] font-semibold uppercase tracking-[0.22em] text-ivory/85 backdrop-blur-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-red" aria-hidden="true" />
            {t.hero.badge}
          </p>
          <h1 className="font-display text-[2.45rem] font-extrabold leading-[1.06] tracking-[-0.038em] text-balance text-white sm:text-[3.1rem] lg:text-[3.55rem]">
            {t.hero.title1}
            <span className="text-red">{t.hero.title2}</span>
            {t.hero.title3}
            <span className="text-red">{t.hero.title4}</span>
          </h1>
          <p className="mt-5 max-w-xl text-[15.5px] leading-7 text-ivory/70 sm:text-base sm:leading-8">
            {t.hero.subtitle}
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
            <Link href="/vehicules">
              <Button size="lg" variant="primary">
                {t.common.discoverFleet}
                <ArrowRight className="rtl-flip h-4 w-4" strokeWidth={2.2} />
              </Button>
            </Link>
            <a
              href="tel:+212661412759"
              className="inline-flex items-center gap-2.5 text-sm font-medium text-ivory/80 transition-colors hover:text-white"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20">
                <PhoneCall className="h-4 w-4" strokeWidth={2} />
              </span>
              <span dir="ltr" className="tabular-nums">+212 661 412759</span>
            </a>
          </div>
        </div>

        {/* Console de réservation — surface claire posée sur l'image */}
        <div className="w-full">
          <div className="rounded-3xl border border-white/40 bg-warm-white p-1.5 shadow-deep">
            <div className="flex items-center justify-between px-4 pb-1 pt-3">
              <p className="font-display text-[13px] font-bold uppercase tracking-[0.14em] text-foreground/70">
                {t.booking.title}
              </p>
              <p className="text-[11px] font-medium text-foreground-faint">{t.booking.subt}</p>
            </div>
            <VehicleSearchForm vehicles={vehicles} />
          </div>
        </div>
      </div>
    </section>
  );
}

// ============================================================
// STATS — bandeau de chiffres sur fond clair, filets de
// séparation (pas de carte flottante).
// ============================================================
export function StatsBar() {
  const { t } = useI18n();
  const stats = [
    { value: "14+", label: t.stats.vehicles },
    { value: "6", label: t.stats.categories },
    { value: "20%", label: t.stats.tva },
    { value: "7j/7", label: t.stats.support },
  ];
  return (
    <div className="border-b border-border bg-warm-white">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-px sm:px-6 lg:grid-cols-4 lg:px-8">
        {stats.map((s, i) => (
          <div
            key={s.label}
            className={`flex items-baseline justify-between gap-3 px-4 py-5 sm:px-6 lg:block lg:py-7 ${
              i % 2 === 1 ? "border-l border-border" : ""
            } ${i >= 2 ? "border-t border-border lg:border-t-0" : ""} ${
              i === 2 ? "lg:border-l lg:border-border" : ""
            }`}
          >
            <div className="font-display text-[1.6rem] font-extrabold tracking-[-0.03em] text-foreground tnum lg:text-2xl">
              {s.value}
            </div>
            <div className="text-[11px] font-medium uppercase tracking-[0.12em] text-foreground-faint lg:mt-1.5">
              {s.label}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================================
// FLOTTE — aperçu populaires
// ============================================================
export function FleetPreview({ vehicles }: { vehicles: PublicVehicle[] }) {
  const { t } = useI18n();
  const popular = vehicles.filter((v) => ["available", "reserved"].includes(v.status)).slice(0, 3);
  return (
    <section className="bg-warm-white py-16 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-end">
          <SectionHeading
            align="left"
            eyebrow={t.advantages.eyebrow}
            title={t.common.fleetPreviewTitle}
            description={t.common.fleetPreviewDesc}
          />
          <Link href="/vehicules" className="mb-2 inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-foreground transition-colors hover:text-red">
            {t.nav.fleet}
            <ArrowRight className="rtl-flip h-4 w-4" />
          </Link>
        </div>
        {popular.length > 0 ? (
          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3 lg:gap-6">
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
    <section className="bg-ivory py-16 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow={t.advantages.eyebrow}
          title={t.advantages.title}
          description={t.advantages.desc}
        />
        <div className="mt-12 grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
          {t.advantages.items.map((a, idx) => {
            const Icon = advantages[idx]?.icon;
            return (
              <div
                key={idx}
                className="group bg-surface p-7 transition-colors duration-200 hover:bg-warm-white"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-warm-white text-foreground transition-colors duration-200 group-hover:border-red/30 group-hover:text-red">
                  {Icon && <Icon className="h-5 w-5" strokeWidth={1.9} />}
                </div>
                <h3 className="mt-5 font-display text-[15.5px] font-bold tracking-[-0.01em] text-foreground">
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
    <section className="bg-warm-white py-16 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow={t.services.eyebrow}
          title={t.services.title}
          description={t.services.desc}
        />
        <div className="mt-12 grid grid-cols-1 gap-x-14 lg:grid-cols-2">
          {t.services.items.map((s, idx) => {
            const Icon = services[idx]?.icon;
            return (
              <div
                key={idx}
                className="group flex items-start gap-5 border-b border-border py-6 transition-colors duration-200 last:border-b-0 lg:odd:border-b lg:[&:nth-last-child(-n+2)]:border-b-0"
              >
                <div className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border bg-surface text-foreground transition-all duration-200 group-hover:border-red/40 group-hover:text-red">
                  {Icon && <Icon className="h-5 w-5" strokeWidth={1.9} />}
                </div>
                <div className="min-w-0">
                  <h3 className="font-display text-[16px] font-bold tracking-[-0.01em] text-foreground">
                    {s.title}
                  </h3>
                  <p className="mt-1.5 text-[13.5px] leading-6 text-foreground-soft">{s.desc}</p>
                </div>
                <span className="ml-auto hidden self-center text-[11px] font-semibold tabular-nums text-foreground-faint sm:block">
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
    <section className="bg-ivory py-16 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow={t.process.eyebrow}
          title={t.process.title}
          description={t.process.desc}
        />
        <div className="mt-12 grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
          {t.process.steps.map((p, i) => (
            <div key={i} className="relative bg-surface p-7">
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
    <section className="bg-warm-white py-16 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow={t.testimonials.eyebrow}
          title={t.testimonials.title}
          description={t.testimonials.desc}
        />
        <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-3 lg:gap-6">
          {t.testimonials.items.map((tm, idx) => (
            <figure key={idx} className="flex flex-col rounded-2xl border border-border bg-surface p-7 shadow-soft">
              <div className="flex items-center justify-between">
                <div className="flex gap-0.5" aria-hidden="true">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                  ))}
                </div>
                <span className="font-display text-2xl leading-none text-foreground/15" aria-hidden="true">“</span>
              </div>
              <blockquote className="mt-3 flex-1 text-[14px] leading-7 text-foreground-soft">
                “{tm.quote}”
              </blockquote>
              <figcaption className="mt-6 flex items-center gap-3 border-t border-border pt-5">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-graphite font-display text-[11px] font-bold text-ivory">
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
    <section className="bg-ivory py-16 sm:py-20 lg:py-24">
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
              <p className="pb-6 pr-8 text-sm leading-7 text-foreground-soft">{f.a}</p>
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
export function ContactSection() {
  const { t } = useI18n();
  return (
    <section className="bg-warm-white py-16 sm:py-20 lg:py-24">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 sm:px-6 lg:grid-cols-2 lg:gap-12 lg:px-8">
        <div>
          <SectionHeading
            align="left"
            eyebrow={t.contact.eyebrow}
            title={t.contact.title}
            description={t.contact.desc}
          />
          <dl className="mt-8 divide-y divide-border border-y border-border">
            <div className="flex items-center justify-between gap-4 py-4">
              <dt className="text-[13px] font-semibold uppercase tracking-[0.08em] text-foreground-faint">{t.contact.address}</dt>
              <dd className="text-right text-sm font-medium text-foreground">12 Bd Mohammed V, Casablanca</dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-4">
              <dt className="text-[13px] font-semibold uppercase tracking-[0.08em] text-foreground-faint">{t.contact.phone}</dt>
              <dd className="text-sm font-medium tabular-nums text-foreground" dir="ltr">+212 661 412759</dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-4">
              <dt className="text-[13px] font-semibold uppercase tracking-[0.08em] text-foreground-faint">{t.contact.email}</dt>
              <dd className="text-sm font-medium text-foreground">contact@ahmed-red-cars.ma</dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-4">
              <dt className="text-[13px] font-semibold uppercase tracking-[0.08em] text-foreground-faint">{t.contact.hours}</dt>
              <dd className="text-sm font-medium tabular-nums text-foreground">8h – 20h</dd>
            </div>
          </dl>
          <Link href="/contact" className="mt-7 inline-block">
            <Button variant="outline">{t.contact.send}</Button>
          </Link>
        </div>

        <div className="relative overflow-hidden rounded-3xl bg-graphite p-8 text-ivory shadow-lift sm:p-10">
          <div className="h-0.5 w-12 rule-red" aria-hidden="true" />
          <h3 className="mt-6 font-display text-xl font-bold tracking-[-0.02em] text-white">
            {t.contact.deliveryTitle}
          </h3>
          <p className="mt-3 text-sm leading-7 text-ivory/65">{t.contact.deliveryDesc}</p>
          <div className="mt-7 flex flex-wrap gap-2">
            {t.contact.zones.map((l) => (
              <span key={l} className="rounded-full border border-white/12 bg-white/[0.05] px-3 py-1.5 text-xs font-medium text-ivory/80">
                {l}
              </span>
            ))}
          </div>
          <Link
            href="/contact"
            className="mt-8 inline-flex items-center gap-1.5 text-sm font-semibold text-ivory transition-colors hover:text-white"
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
    <section className="bg-warm-white px-4 pb-16 sm:px-6 lg:px-8 lg:pb-24">
      <div className="band-dark relative mx-auto max-w-7xl overflow-hidden rounded-3xl px-6 py-14 text-center sm:px-12 sm:py-20">
        <div className="absolute inset-x-0 top-0 h-0.5 rule-red opacity-90" aria-hidden="true" />
        <p className="mb-4 inline-flex items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-red">
          <span className="h-px w-7 bg-red/60" aria-hidden="true" />
          {t.finalCta.eyebrow}
          <span className="h-px w-7 bg-red/60" aria-hidden="true" />
        </p>
        <h2 className="mx-auto max-w-2xl font-display text-[1.9rem] font-extrabold leading-[1.1] tracking-[-0.035em] text-balance text-white sm:text-[2.6rem]">
          {t.finalCta.title}
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-[15px] leading-7 text-ivory/60">{t.finalCta.desc}</p>
        <Link href="/vehicules" className="mt-9 inline-block">
          <Button size="lg" variant="primary">
            {t.finalCta.cta}
            <ArrowRight className="rtl-flip h-4 w-4" strokeWidth={2.2} />
          </Button>
        </Link>
      </div>
    </section>
  );
}
