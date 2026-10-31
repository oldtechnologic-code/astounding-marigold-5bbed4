import Link from "next/link";
import { ArrowRight, ChevronRight } from "lucide-react";
import { CategoryCards } from "@/components/site/category-cards";
import { SectionHeading } from "@/components/ui/section-heading";
import { dictionaries, type Locale } from "@/lib/messages";
import { localizedPath } from "@/lib/i18n-routing";
import type { PublicVehicle } from "@/lib/types";

interface HomeCategoriesSectionProps {
  vehicles: PublicVehicle[];
  locale: Locale;
}

/** Une catégorie réellement présente dans la flotte publique. */
export interface CategoryListItem {
  id: string;
  name: string;
  /** Nombre de véhicules réellement présents dans cette catégorie. */
  count: number;
}

/** Category links come only from categories attached to the current fleet. */
export function HomeCategoriesSection({ vehicles, locale }: HomeCategoriesSectionProps) {
  const t = dictionaries[locale];
  const categories = new Map<string, CategoryListItem>();

  for (const vehicle of vehicles) {
    const category = vehicle.category;
    const name = category?.name?.trim();
    if (!name || name === "—") continue;
    const id = category.id?.trim() || name;
    const current = categories.get(id);
    if (current) {
      current.count += 1;
    } else {
      categories.set(id, { id, name, count: 1 });
    }
  }

  const items = [...categories.values()].sort((a, b) =>
    a.name.localeCompare(b.name, locale, { sensitivity: "base" }),
  );

  if (items.length === 0) return null;

  return (
    <section className="hm-selection hm-categories" aria-labelledby="home-categories-title">
      <div className="hm-selection__inner">
        <div className="hm-head">
          <p className="hm-head__label">{t.home.categoriesEyebrow}</p>
          <h2 id="home-categories-title" className="hm-head__title">
            {t.home.categoriesTitle}
          </h2>
          <p className="hm-head__desc">{t.home.categoriesDesc}</p>
        </div>

        <div className="mt-8">
          <CategoryCards categories={items} locale={locale} />
        </div>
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
