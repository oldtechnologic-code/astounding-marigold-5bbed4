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
    <section className={cn("band-dark relative overflow-hidden text-ivory", className)}>
      <div className="h-0.5 w-full rule-red opacity-80" aria-hidden="true" />
      <div className="mx-auto max-w-7xl px-4 pb-14 pt-28 sm:px-6 sm:pb-16 sm:pt-32 lg:px-8 lg:pb-20 lg:pt-36">
        {eyebrow && (
          <p className="mb-4 inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-red">
            <span className="h-px w-7 bg-red/60" aria-hidden="true" />
            {eyebrow}
          </p>
        )}
        <h1 className="max-w-3xl font-display text-[2rem] font-extrabold leading-[1.08] tracking-[-0.035em] text-balance text-white sm:text-[2.6rem] lg:text-[3rem]">
          {title}
        </h1>
        {description && (
          <p className="mt-4 max-w-xl text-[15px] leading-7 text-ivory/60 sm:text-base sm:leading-8">
            {description}
          </p>
        )}
        {children}
      </div>
      {/* Ligne de fuite basse vers le contenu */}
      <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-b from-transparent to-black/45" aria-hidden="true" />
    </section>
  );
}
