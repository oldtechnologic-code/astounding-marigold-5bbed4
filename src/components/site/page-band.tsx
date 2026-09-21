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
      <div className="mx-auto max-w-7xl px-4 pb-12 pt-26 sm:px-6 sm:pb-14 sm:pt-30 lg:px-8 lg:pb-18 lg:pt-34">
        {eyebrow && (
          <p className="mb-4 flex items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-red-lift">
            <span className="flex h-[2px] w-6 shrink-0 overflow-hidden rounded-full" aria-hidden="true">
              <span className="h-full flex-1 bg-red-lift" />
              <span className="h-full w-[28%] bg-gold-lift/70" />
            </span>
            {eyebrow}
          </p>
        )}
        <h1 className="arc-hero-title arc-title-rise max-w-3xl font-hero text-[2rem] font-black uppercase leading-[1.02] tracking-[-0.024em] text-balance text-white sm:text-[2.5rem] lg:text-[2.9rem]">
          {title}
        </h1>
        {description && (
          <p className="mt-4 max-w-xl text-[15px] leading-7 text-on-night-soft sm:text-base sm:leading-8">
            {description}
          </p>
        )}
        {children}
      </div>
    </section>
  );
}
