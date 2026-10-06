import { cn } from "@/lib/utils";

/**
 * Shared internal-page stage. It deliberately carries only content passed by
 * the current route; the redesign changes presentation, not page content.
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
    <section className={cn("band-dark relative isolate overflow-hidden text-white", className)}>
      <div className="h-px w-full rule-red" aria-hidden="true" />
      <div className="mx-auto max-w-[1440px] px-5 pb-10 pt-[calc(var(--header-h)+3rem)] sm:px-8 sm:pb-12 sm:pt-[calc(var(--header-h)+4rem)] lg:px-12 lg:pb-14 lg:pt-[calc(var(--header-h)+5rem)]">
        {eyebrow && (
          <p className="arc-eyebrow mb-4 flex items-center gap-3 font-display text-[10px] font-bold uppercase tracking-[0.16em] text-red-lift">
            <span className="h-px w-8 shrink-0 bg-red" aria-hidden="true" />
            {eyebrow}
          </p>
        )}
        <h1 className="arc-hero-title arc-title-rise max-w-4xl font-hero text-[clamp(2.5rem,9vw,4.5rem)] font-black uppercase leading-[0.94] tracking-[0.023em] text-balance text-white lg:text-[clamp(4rem,6vw,5rem)]">
          {title}
        </h1>
        {description && (
          <p className="mt-5 max-w-xl text-[14px] leading-7 text-white/70 sm:text-[15px] sm:leading-7">
            {description}
          </p>
        )}
        {children}
      </div>
    </section>
  );
}
