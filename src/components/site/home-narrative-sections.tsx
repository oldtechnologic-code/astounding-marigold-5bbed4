import Link from "next/link";
import { ArrowRight, CarFront, ChevronRight } from "lucide-react";
import { SectionHeading } from "@/components/ui/section-heading";
import { dictionaries, type Locale } from "@/lib/messages";
import { localizedPath } from "@/lib/i18n-routing";
import type { PublicVehicle } from "@/lib/types";

interface HomeCategoriesSectionProps {
  vehicles: PublicVehicle[];
  locale: Locale;
}

/** Category links come only from categories attached to the current fleet. */
export function HomeCategoriesSection({ vehicles, locale }: HomeCategoriesSectionProps) {
  const t = dictionaries[locale];
  const categories = new Map<string, { id: string; name: string }>();

  for (const vehicle of vehicles) {
    const category = vehicle.category;
    const name = category?.name?.trim();
    if (!name || name === "—") continue;
    const id = category.id?.trim() || name;
    if (!categories.has(id)) categories.set(id, { id, name });
  }

  const items = [...categories.values()].sort((a, b) =>
    a.name.localeCompare(b.name, locale, { sensitivity: "base" }),
  );

  if (items.length === 0) return null;

  return (
    <section
      className="bg-surface-warm py-12 text-ink sm:py-16 lg:py-20"
      data-surface="warm"
      aria-labelledby="home-categories-title"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          id="home-categories-title"
          eyebrow={t.home.categoriesEyebrow}
          title={t.home.categoriesTitle}
          description={t.home.categoriesDesc}
        />

        <nav className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:mt-9 lg:grid-cols-4" aria-label={t.home.categoriesTitle}>
          {items.map((category) => (
            <Link
              key={category.id}
              href={localizedPath(`/vehicules?categorie=${encodeURIComponent(category.name)}`, locale)}
              className="group flex min-h-[4.25rem] items-center gap-3 rounded-2xl border border-ink/10 bg-white px-4 py-3.5 shadow-[0_10px_32px_-28px_rgba(23,25,27,0.4)] transition-[transform,border-color,box-shadow] duration-200 motion-safe:hover:-translate-y-0.5 motion-safe:hover:border-brand-champagne/50 motion-safe:hover:shadow-[0_15px_34px_-25px_rgba(23,25,27,0.45)] motion-reduce:transform-none motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              dir="auto"
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-ink/[0.045] text-ink transition-colors group-hover:bg-brand-red/10 group-hover:text-brand-red" aria-hidden="true">
                <CarFront size={19} strokeWidth={1.7} />
              </span>
              <span className="min-w-0 flex-1 text-sm font-semibold leading-snug text-ink">{category.name}</span>
              <ArrowRight className="shrink-0 text-muted-on-light transition-transform duration-200 group-hover:translate-x-0.5 rtl-flip motion-reduce:transition-none" size={18} aria-hidden="true" />
            </Link>
          ))}
        </nav>
      </div>
    </section>
  );
}

interface LocalizedHomeSectionProps {
  locale: Locale;
}

/** Short editorial link to the existing About page; copy stays in the dictionary. */
export function HomeAboutSection({ locale }: LocalizedHomeSectionProps) {
  const t = dictionaries[locale];

  return (
    <section
      className="relative isolate overflow-hidden bg-ink py-12 text-white sm:py-16 lg:py-20"
      data-surface="dark"
      aria-labelledby="home-about-title"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_82%_30%,rgba(183,161,125,0.12),transparent_45%)]" />
      <div className="relative mx-auto grid max-w-7xl grid-cols-1 gap-5 px-4 sm:px-6 lg:grid-cols-[0.65fr_1.35fr] lg:items-start lg:gap-12 lg:px-8">
        <p className="flex items-center gap-3 text-[0.6875rem] font-semibold uppercase tracking-[0.17em] text-brand-text-on-dark rtl:normal-case rtl:tracking-normal">
          <span className="h-px w-7 shrink-0 bg-brand-text-on-dark/70" aria-hidden="true" />
          {t.about.sectionEyebrow}
        </p>
        <div className="max-w-4xl">
          <h2 id="home-about-title" className="font-heading text-balance text-[clamp(2rem,6vw,4rem)] font-medium leading-[1.02] tracking-[-0.035em] text-white" dir="auto">
            {t.about.title}
          </h2>
          <p className="mt-4 max-w-[62ch] text-sm leading-7 text-white/75 sm:text-base" dir="auto">
            {t.about.desc}
          </p>
          <Link
            href={localizedPath("/a-propos", locale)}
            className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-full border border-white/20 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:border-brand-text-on-dark/70 hover:text-brand-text-on-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-reduce:transition-none"
          >
            <span>{t.nav.about}</span>
            <ChevronRight className="rtl-flip" size={18} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}

/** Final booking invitation; it returns visitors to the real search flow. */
export function HomeFinalCtaSection({ locale }: LocalizedHomeSectionProps) {
  const t = dictionaries[locale];

  return (
    <section className="relative isolate overflow-hidden bg-ink px-4 py-12 text-white sm:px-6 sm:py-16 lg:py-20" data-surface="dark" aria-labelledby="home-final-cta-title">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_120%,rgba(217,35,50,0.24),transparent_55%)]" />
      <div className="relative mx-auto flex max-w-4xl flex-col items-center text-center">
        <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.17em] text-brand-text-on-dark rtl:normal-case rtl:tracking-normal">{t.finalCta.eyebrow}</p>
        <h2 id="home-final-cta-title" className="mt-3 font-heading text-balance text-[clamp(2rem,7vw,4.25rem)] font-medium leading-[1.02] tracking-[-0.035em] text-white" dir="auto">
          {t.finalCta.title}
        </h2>
        <p className="mt-4 max-w-[55ch] text-sm leading-7 text-white/75 sm:text-base" dir="auto">
          {t.finalCta.desc}
        </p>
        <Link
          href={localizedPath("/#reservation", locale)}
          className="mt-7 inline-flex min-h-12 items-center justify-center gap-3 rounded-full bg-brand-red px-6 py-3 text-sm font-semibold text-white shadow-[0_12px_30px_-14px_rgba(217,35,50,0.72)] transition-[transform,background-color,box-shadow] duration-200 motion-safe:hover:-translate-y-0.5 motion-safe:hover:bg-[var(--brand-fill-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-reduce:transform-none motion-reduce:transition-none"
        >
          <span>{t.finalCta.cta}</span>
          <ArrowRight className="rtl-flip" size={18} aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
