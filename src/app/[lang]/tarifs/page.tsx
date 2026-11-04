import type { Metadata } from "next";
import Link from "next/link";
import { getCategories } from "@/lib/repo";
import { fallbackOnRepositoryUnavailable } from "@/lib/static-fallbacks";
import { buildMetadata } from "@/lib/seo";
import { dictionaries } from "@/lib/messages";
import { formatMAD } from "@/lib/format";
import { localizedPath, toRouteLocale } from "@/lib/i18n-routing";
import { configuredWhatsAppDigits } from "@/lib/contact-links";
import { WhatsAppGlyph } from "@/components/site/whatsapp-glyph";

export const revalidate = 60;

type Params = Promise<{ lang: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const locale = toRouteLocale((await params).lang);
  const dict = dictionaries[locale];
  return buildMetadata({
    title: dict.pricing.title,
    description: dict.pricing.intro,
    path: "/tarifs",
    locale,
  });
}

/**
 * TARIFS ET CONDITIONS
 *
 * Deux sources, aucune invention :
 * · les tarifs journaliers viennent des catégories de la base
 *   (`basePriceDay`, TTC) et de la remise longue durée calculée côté serveur ;
 * · les conditions reprennent les règles réellement appliquées par l'agence
 *   (documents, âge, caution, kilométrage, annulation, livraison).
 *
 * La page ne promet ni option, ni service, ni remise qui ne soit pas déjà
 * dans les données.
 */
export default async function PricingPage({ params }: { params: Params }) {
  const locale = toRouteLocale((await params).lang);
  const dict = dictionaries[locale];
  const categories = await getCategories().catch(
    fallbackOnRepositoryUnavailable([], "pricing:categories"),
  );

  const digits = configuredWhatsAppDigits(
    process.env.NEXT_PUBLIC_WHATSAPP?.trim() ||
      process.env.NEXT_PUBLIC_CONTACT_PHONE?.trim() ||
      "",
  );
  const waHref = digits
    ? `https://wa.me/${digits}?text=${encodeURIComponent(dict.common.whatsappMsg)}`
    : null;

  return (
    <div className="bg-background text-ink">
      {/* ---------- En-tête de page ---------- */}
      <header className="mx-auto max-w-7xl px-4 pb-8 pt-[calc(var(--ahd-h)+2.5rem)] sm:px-6 lg:px-8 lg:pb-12">
        <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-muted-on-light rtl:normal-case rtl:tracking-normal">
          {dict.pricing.eyebrow}
        </p>
        <h1 className="mt-3 max-w-3xl text-balance font-heading text-[clamp(2.25rem,5.5vw,3.75rem)] font-normal leading-[1.04] tracking-[-0.03em]">
          {dict.pricing.title}
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-on-light">
          {dict.pricing.intro}
        </p>
      </header>

      {/* ---------- Grille tarifaire ---------- */}
      <section aria-labelledby="pricing-table-title" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <h2 id="pricing-table-title" className="text-lg font-medium tracking-[-0.01em]">
          {dict.pricing.tableTitle}
        </h2>

        {categories.length === 0 ? null : (
          <div className="mt-4 overflow-hidden rounded-xl border border-border">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="bg-surface text-[0.6875rem] uppercase tracking-[0.14em] text-muted-on-light rtl:normal-case rtl:tracking-normal">
                  <th scope="col" className="px-4 py-3 font-semibold sm:px-5">
                    {dict.pricing.colCategory}
                  </th>
                  <th scope="col" className="px-4 py-3 font-semibold sm:px-5">
                    {dict.pricing.colDay}
                  </th>
                  <th scope="col" className="hidden px-4 py-3 font-semibold sm:table-cell sm:px-5">
                    {dict.pricing.colWeek}
                  </th>
                </tr>
              </thead>
              <tbody>
                {categories.map((category) => {
                  const weekly = category.discountedDailyRate ?? null;
                  return (
                    <tr key={category.id} className="border-t border-border">
                      <th scope="row" className="px-4 py-4 text-start text-[0.9375rem] font-medium sm:px-5">
                        {dict.vehicleData.categories[category.name] ?? category.name}
                      </th>
                      <td className="px-4 py-4 sm:px-5">
                        <span className="font-heading text-xl tabular-nums">
                          {formatMAD(category.basePriceDay, locale)}
                        </span>
                        <span className="ms-1.5 text-xs text-muted-on-light">
                          {dict.pricing.perDay}
                        </span>
                      </td>
                      <td className="hidden px-4 py-4 sm:table-cell sm:px-5">
                        {weekly !== null ? (
                          <span className="flex items-baseline gap-2">
                            <span className="text-[0.9375rem] tabular-nums">
                              {formatMAD(weekly, locale)}
                            </span>
                            <span className="rounded-md bg-ink/[0.06] px-1.5 py-0.5 text-[0.6875rem] font-semibold text-ink">
                              {dict.pricing.discount}
                            </span>
                          </span>
                        ) : (
                          <span className="text-sm text-muted-on-light">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <p className="mt-3 text-xs text-muted-on-light">{dict.pricing.taxNote}</p>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href={localizedPath("/vehicules", locale)}
            className="inline-flex min-h-[48px] items-center rounded-lg bg-brand-red px-5 text-sm font-semibold text-white transition-colors hover:bg-[#b91b28]"
          >
            {dict.pricing.cta}
          </Link>
          {waHref ? (
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[48px] items-center gap-2 rounded-lg border border-border px-5 text-sm font-medium transition-colors hover:border-ink"
            >
              <WhatsAppGlyph className="size-4" />
              {dict.pricing.ctaWhatsapp}
            </a>
          ) : null}
        </div>
      </section>

      {/* ---------- Conditions ---------- */}
      <section
        aria-labelledby="pricing-conditions-title"
        className="mx-auto mt-12 max-w-7xl px-4 pb-20 sm:px-6 lg:mt-16 lg:px-8"
      >
        <h2 id="pricing-conditions-title" className="text-lg font-medium tracking-[-0.01em]">
          {dict.pricing.conditionsTitle}
        </h2>
        <dl className="mt-4 grid grid-cols-1 gap-x-10 gap-y-6 sm:grid-cols-2">
          {dict.pricing.conditions.map((item) => (
            <div key={item.title} className="border-t border-border pt-4">
              <dt className="text-[0.9375rem] font-medium">{item.title}</dt>
              <dd className="mt-1.5 text-sm leading-relaxed text-muted-on-light">{item.text}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-8 max-w-2xl text-xs leading-relaxed text-muted-on-light">
          {dict.pricing.note}
        </p>
      </section>
    </div>
  );
}
