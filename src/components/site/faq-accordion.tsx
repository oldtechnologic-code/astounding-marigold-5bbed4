"use client";

import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { Reveal, stagger } from "@/components/site/reveal";

type FaqItem = {
  q: string;
  a: string;
};

/**
 * FAQ accordion shared by the homepage and the standalone FAQ page.
 * Keeping the native details element gives us progressive enhancement while
 * the shared panel treatment keeps the interaction identical everywhere.
 */
export function FaqAccordion({
  items,
  className,
}: {
  items: FaqItem[];
  className?: string;
}) {
  return (
    <section
      id="faq"
      aria-labelledby="faq-title"
      data-surface="dark"
      className={cn("faq-section-root min-w-0 border-t border-border-strong/60", className)}
    >
      <div className="faq-accordion-container">
        {items.map((item, index) => (
        <Reveal key={index} variant="line" delay={stagger(index)}>
          <details className="group border-b border-border-strong/60">
            <summary className="faq-q flex min-h-[64px] cursor-pointer list-none items-center justify-between gap-4 py-4 text-[15px] font-medium text-foreground transition-colors duration-300 hover:text-ink [&::-webkit-details-marker]:hidden sm:text-base">
              <span className="flex min-w-0 items-baseline gap-3 sm:gap-4">
                {/* Numéro XXL : typographie de titre, présent sur mobile aussi. */}
                <span className="faq-num tnum shrink-0 font-medium text-ink/45 transition-colors duration-300 group-open:text-ink/70 group-hover:text-ink/70">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="min-w-0">{item.q}</span>
              </span>
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border transition-all duration-300 group-hover:border-brand-fill/60 group-open:border-brand-fill/70 group-open:bg-brand-soft">
                <ChevronDown
                  className="h-4 w-4 text-foreground-faint transition-transform duration-300 group-open:rotate-180 group-open:text-ink"
                  aria-hidden="true"
                />
              </span>
            </summary>
            <div className="arc-acc__panel">
              <div className="overflow-hidden">
                <p className="max-w-2xl pb-4 pe-8 text-[13.5px] leading-7 text-foreground-soft">
                  {item.a}
                </p>
              </div>
            </div>
          </details>
        </Reveal>
      ))}
      </div>
    </section>
  );
}
