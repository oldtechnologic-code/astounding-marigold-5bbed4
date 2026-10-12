import { cn } from "@/lib/utils";

/**
 * PageBand — bandeau d'ouverture des pages intérieures : encre profonde,
 * filet rouge supérieur, typographie éditoriale ivoire. Référence commune
 * de toutes les pages (flotte, contact, à propos, services, FAQ, légal).
 */
export function PageBand({
  eyebrow,
  title,
  description,
  children,
  className,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("band-dark relative isolate overflow-hidden text-ivory", className)}>
      <div className="h-0.5 w-full rule-red opacity-80" aria-hidden="true" />
      {/* Bandeau compact : l'en-tête fixe est compensé au plus juste, la
          lame d'encre introduit puis s'efface — jamais un réservoir de
          vide noir avant le contenu. Le bas du bandeau est lui aussi
          resserré (24 / 28 / 32 px) : c'est le premier vide que l'on
          rencontre en ouvrant une page intérieure. */}
      <div className="mx-auto max-w-7xl px-4 pt-[calc(var(--header-h)+1.25rem)] pb-6 sm:px-6 sm:pt-[calc(var(--header-h)+1.5rem)] sm:pb-7 lg:px-8 lg:pt-[calc(var(--header-h)+1.75rem)] lg:pb-8 xl:px-10 xl:pb-10 2xl:max-w-[90rem] 2xl:px-12 2xl:pb-12">
        {eyebrow && (
          <p className="arc-eyebrow mb-3 flex items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-gold">
            {/* Même trait que `Eyebrow` (tone sombre) : segment gauche au
                rouge de signature (variante nuit, lisible sur l'encre),
                segment droit en or champagne. */}
            <span className="flex h-[2px] w-6 shrink-0 overflow-hidden rounded-full" aria-hidden="true">
              <span className="h-full flex-1 bg-brand-night" />
              <span className="h-full w-[28%] bg-gold-lift/70" />
            </span>
            {eyebrow}
          </p>
        )}
        <h1
          className="arc-hero-title arc-title-rise max-w-3xl font-display tracking-display text-page-title font-normal uppercase text-balance text-white"
        >
          {title}
        </h1>
        {description && (
          <p className="mt-3 max-w-xl text-[14.5px] leading-7 text-on-night-soft sm:text-[15px] sm:leading-7">
            {description}
          </p>
        )}
        {children}
      </div>
    </section>
  );
}
