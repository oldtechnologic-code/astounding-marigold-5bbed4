"use client";

import { useI18n } from "@/components/site/i18n-provider";
import { PageHeader } from "@/components/site/page-header";

/**
 * Pages légales — rendu « document » : sections numérotées à filets,
 * typographie de lecture confortable. Aucune carte, aucun décor.
 */
function LegalDoc({
  items,
  updated,
}: {
  items: { title: string; body: string }[];
  updated: string;
}) {
  return (
    <section className="bg-warm-white py-14 sm:py-16">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <article>
          {items.map((s, idx) => (
            <div key={idx} className="border-b border-border py-8 first:border-t first:pt-8">
              <div className="flex items-baseline gap-4">
                <span className="font-display text-[13px] font-extrabold text-red/80 tnum">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <h2 className="font-display text-[17px] font-bold tracking-[-0.02em] text-foreground">{s.title}</h2>
              </div>
              <p className="mt-3 text-[14.5px] leading-7 text-foreground-soft sm:ps-11">{s.body}</p>
            </div>
          ))}
        </article>
        <p className="mt-10 text-[12.5px] text-foreground-faint">{updated}</p>
      </div>
    </section>
  );
}

export function ConditionsClient() {
  const { t } = useI18n();
  return (
    <>
      <PageHeader eyebrow={t.conditions.eyebrow} title={t.conditions.title} description={t.conditions.desc} />
      <LegalDoc items={t.conditions.sections} updated={t.conditions.updated} />
    </>
  );
}

export function PrivacyClient() {
  const { t } = useI18n();
  return (
    <>
      <PageHeader eyebrow={t.privacy.eyebrow} title={t.privacy.title} description={t.privacy.desc} />
      <LegalDoc items={t.privacy.sections} updated={t.privacy.updated} />
    </>
  );
}
