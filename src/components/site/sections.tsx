"use client";

import type { CSSProperties } from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown, Star, PhoneCall, MapPin, Phone, Mail, Clock } from "lucide-react";
import { advantages, services, bookingProcess } from "@/lib/content";
import { FleetSearchForm } from "@/components/site/fleet-search";
import { SectionHeading } from "@/components/ui/section-heading";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/components/site/i18n-provider";
import { VehicleCard } from "@/components/site/vehicle-card";
import type { Agency, PublicVehicle } from "@/lib/types";
import { WhatsAppGlyph } from "@/components/site/whatsapp-glyph";
import { useLiveVehicles } from "@/components/site/use-live-vehicles";

// ============================================================
// HERO — composition MOBILE-FIRST. Le smartphone est la cible
// primaire (320–430 px) : le bloc éditorial (logo, sur-ligne,
// H1, deux actions) vit sur une encre calme et parfaitement
// lisible, puis la photographie arrive IMMÉDIATEMENT sous le
// message comme une bande pleine largeur : la voiture — entière,
// feux arrière et kasbah compris — porte la promesse premium,
// et le moteur de réservation suit. Le cadrage mobile est
// verrouillé dans le fichier hero-editorial-mobile.jpg (recadrage
// pur de hero-editorial.jpg, aucun ré-étalonnage) : le ratio de
// la bande épouse exactement celui du fichier, donc la voiture
// ne peut jamais être coupée, et le zoom reste constant (~55 %
// de la source à 390 px). Seuls deux fondus cinéma discrets
// raccordent la bande à l'encre — aucun voile massif : la
// voiture garde sa lumière. À partir de 640 px la bande devient
// une plaque éditoriale centrée (largeur alignée sur la console,
// max-w 680 px) ; à partir de 1024 px le plan redevient un cadre
// pleine largeur derrière le texte (voiture à droite, texte à
// gauche sur un dégradé d'encre) — composition inchangée, avec
// des hauteurs de cadre qui préservent la ligne de toit jusqu'à
// 1920 px et plus. Le rouge reste réservé : filet, tiret de la
// sur-ligne, CTA principal.
// ============================================================
export function Hero() {
  const { t } = useI18n();
  // Décalage d'apparition (une seule fois, jamais permanent).
  const delay = (ms: number) => ({ "--d": `${ms}ms` }) as CSSProperties;
  return (
    <section className="relative isolate overflow-hidden bg-ink text-ivory">
      {/* Signature de marque : une seule ligne rouge */}
      <div className="absolute inset-x-0 top-0 z-10 h-0.5 rule-red opacity-90" aria-hidden="true" />

      {/* — Bloc éditorial : sur-ligne, H1 sur deux lignes, texte court, deux
           actions — posé sur l'encre : zone de lecture calme garantie, sans
           voile sur une photographie. La min-h suit la hauteur du cadre du
           plan à partir de 1024 px pour que la console n'empiète jamais sur
           la voiture. — */}
      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="pt-[calc(var(--header-h)+1.25rem)] sm:pt-[calc(var(--header-h)+1.5rem)] lg:min-h-[460px] lg:pt-[calc(var(--header-h)+2rem)] xl:min-h-[520px] 2xl:min-h-[600px] min-[1800px]:min-h-[680px]">
          {/* Logo complet — seule identification de marque du hero, centré
              horizontalement au-dessus de la sur-ligne. Aucun texte de
              marque répété : le lettrage du fichier porte le nom.
              L'échelle est celle de .arc-hero-logo (~17,5 % plus sobre) et
              la respiration sous le logo est légèrement étendue : la marque
              se lit d'abord, le titre prend la main ensuite. */}
          <div className="hero-rise mb-5 flex justify-center sm:mb-6" style={delay(0)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              className="arc-hero-logo"
              src="/new-logo.png"
              alt="AHMED RED CARS"
              decoding="async"
              fetchPriority="high"
            />
          </div>

          {/* Sur-ligne : or champagne (#C8A96B) — seul changement de couleur,
              le filet rouge reste inchangé. */}
          <p
            className="hero-rise arc-hero-tracked flex items-center gap-3 text-[10.5px] font-semibold uppercase tracking-[0.22em] text-[#C8A96B]"
            style={delay(90)}
          >
            <span className="hidden h-px w-8 shrink-0 bg-red min-[365px]:block" aria-hidden="true" />
            {t.hero.eyebrow}
          </p>

          <h1
            className="arc-hero-title hero-rise mt-3.5 font-display font-extrabold leading-[1.1] tracking-[-0.04em] text-white text-[clamp(1.25rem,calc(7.3vw_-_3.5px),2.5rem)] sm:mt-4 sm:text-[2.5rem] md:text-[2.6rem] lg:max-w-[580px] lg:text-[2.45rem] xl:max-w-[700px] xl:text-[3rem]"
            style={delay(180)}
          >
            {t.hero.title1}
            <span className="block text-ivory/75">{t.hero.title2}</span>
          </h1>

          <p
            className="hero-rise mt-3 max-w-md text-[15px] font-medium leading-6 text-ivory/85 sm:mt-3.5 sm:text-base sm:leading-7"
            style={delay(270)}
          >
            {t.hero.subtitle}
          </p>

          <div
            className="hero-rise mt-5 flex flex-col gap-2.5 min-[420px]:flex-row min-[420px]:items-center"
            style={delay(350)}
          >
            <Link href="#reservation" className="min-w-0 min-[420px]:shrink-0">
              <Button size="lg" variant="primary" className="w-full min-[420px]:w-auto">
                {t.hero.ctaPrimary}
                <ArrowRight className="rtl-flip h-4 w-4" strokeWidth={2.2} />
              </Button>
            </Link>
            {/* Action secondaire : toujours plus discrète que le CTA rouge,
                mais posée sur un fond réellement rempli — sur l'encre du hero,
                une bordure à 15 % seule rendait le libellé illisible. */}
            <Link href="/vehicules" className="min-w-0 min-[420px]:shrink-0">
              <span className="flex h-11 w-full items-center justify-center rounded-full border border-white/35 bg-white/[0.22] px-6 text-sm font-semibold text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] backdrop-blur-[2px] transition-colors duration-200 hover:border-white/55 hover:bg-white/[0.3] hover:text-white min-[420px]:h-12 min-[420px]:w-auto sm:h-13">
                {t.hero.ctaSecondary}
              </span>
            </Link>
          </div>
        </div>
      </div>

      {/* — Plan photographique (voir .arc-hero-frame pour le miroir RTL).
           MOBILE D'ABORD : sous 1024 px, le plan est une bande DANS LE FLUX,
           posée entre les actions et la console — la voiture soutient le
           message au lieu de rivaliser avec lui. Le fichier dédié
           hero-editorial-mobile.jpg (708 × 618, recadrage pur de la scène
           éditoriale : voiture entière, barre LED, kasbah, liseré de ciel)
           verrouille le cadrage : le ratio aspect-[708/618] de la bande est
           exactement celui du fichier, donc object-cover ne coupe RIEN —
           ni les flancs, ni le toit, ni les feux — de 320 à 680 px de large,
           et le zoom reste constant (~55 % de la source à 390 px). À partir
           de 640 px la bande devient une plaque éditoriale centrée, alignée
           sur la largeur de la console (max-w 680 px). À partir de 1024 px,
           le même conteneur devient le cadre plein écran d'origine (fichier
           source complet servi par <picture>) : voiture à droite, texte à
           gauche sur un dégradé d'encre, ligne de toit préservée jusqu'à
           1920 px et plus grâce aux hauteurs 460 / 520 / 600 / 680. — */}
      <div
        className="arc-hero-frame relative z-0 mt-4 aspect-[708/618] max-h-[440px] overflow-hidden sm:mx-auto sm:mt-5 sm:max-h-none sm:max-w-[680px] lg:absolute lg:inset-x-0 lg:top-0 lg:z-0 lg:m-0 lg:max-h-none lg:max-w-none lg:aspect-auto lg:h-[460px] xl:h-[520px] 2xl:h-[600px] min-[1800px]:h-[680px]"
        aria-hidden="true"
      >
        <picture>
          {/* Chaque appareil télécharge le cadrage qui lui correspond :
              mobile/tablette = le recadrage dédié (60 Ko), desktop = le
              plan large d'origine. */}
          <source media="(min-width: 1024px)" srcSet="/hero-editorial.jpg" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/hero-editorial-mobile.jpg"
            alt=""
            decoding="async"
            fetchPriority="high"
            className="hero-settle absolute inset-0 h-full w-full bg-ink object-cover object-[50%_100%]"
          />
        </picture>
        {/* < 1024 px : deux fondus cinéma discrets seulement — la photographie
             garde sa lumière, la voiture n'est jamais assombrie ; le fondu de
             tête fond le liseré de ciel dans l'encre du message, celui de pied
             raccorde la caisse à l'encre avant la console. */}
        <div className="absolute inset-0 bg-ink/5 lg:hidden" />
        <div className="absolute inset-x-0 top-0 h-28 bg-[linear-gradient(180deg,rgba(10,10,10,0.92)_0%,rgba(10,10,10,0.5)_46%,transparent_100%)] lg:hidden" />
        <div className="absolute inset-x-0 bottom-0 h-20 bg-[linear-gradient(0deg,rgba(10,10,10,0.75)_0%,rgba(10,10,10,0.28)_55%,transparent_100%)] lg:hidden" />
        {/* ≥ 1024 px : letterbox discret sous l'en-tête fixe + dégradé
             éditorial côté texte — il s'arrête avant la voiture, qui garde
             toute sa lumière à droite du plan. */}
        <div className="absolute inset-0 hidden bg-ink/6 lg:block" />
        <div className="absolute inset-x-0 top-0 hidden h-24 bg-gradient-to-b from-ink/80 to-transparent lg:block" />
        <div className="absolute inset-0 hidden bg-[linear-gradient(90deg,#0a0a0a_0%,rgba(10,10,10,0.9)_38%,rgba(10,10,10,0.58)_55%,rgba(10,10,10,0.08)_70%,transparent_82%)] lg:block" />
        <div className="absolute inset-x-0 bottom-0 hidden h-24 bg-gradient-to-t from-ink via-ink/35 to-transparent lg:block" />
      </div>

      {/* — Moteur de réservation : posé immédiatement sous le plan.
           Carte console sous 1024 px, barre de recherche au-dessus.
           La logique (période + lieux → recherche de disponibilité → choix
           du véhicule dans les résultats) vit dans FleetSearchForm. — */}
      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 pb-6 sm:px-6 sm:pb-8 lg:px-8 lg:pb-10 xl:pb-12">
        <div id="reservation" className="relative mt-5 w-full min-w-0 scroll-mt-24 sm:mt-6 lg:mt-7">
          <div className="mx-auto max-w-[680px] overflow-hidden rounded-2xl bg-warm-white text-foreground shadow-deep ring-1 ring-black/10 md:max-w-none">
            <div className="flex items-center justify-between gap-3 bg-ink px-5 py-3">
              {/* Titre de la console : or champagne (#C8A96B). Le point vert et
                  « Disponibilité en temps réel » conservent leur teinte. */}
              <p className="arc-hero-tracked font-display text-[11px] font-bold uppercase tracking-[0.16em] text-[#C8A96B]">
                {t.booking.title}
              </p>
              <p className="flex shrink-0 items-center gap-2 text-[10.5px] font-medium text-ivory/55">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-ok" aria-hidden="true" />
                {t.hero.live}
              </p>
            </div>
            <FleetSearchForm />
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
