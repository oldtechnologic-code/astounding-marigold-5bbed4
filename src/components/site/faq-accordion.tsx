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
    <div className={cn("min-w-0 border-t border-border-strong/60", className)}>
      {items.map((item, index) => (
        <Reveal key={index} variant="line" delay={stagger(index)}>
          <details className="group border-b border-border-strong/60">
            <summary className="flex min-h-[50px] cursor-pointer list-none items-center justify-between gap-4 py-3 text-[14.5px] font-semibold text-foreground transition-colors duration-300 hover:text-red-deep [&::-webkit-details-marker]:hidden sm:text-[15px]">
              <span className="flex min-w-0 items-baseline gap-3">
                <span className="tnum hidden text-[10.5px] font-bold tracking-[0.06em] text-gold-deep/70 transition-colors duration-300 group-hover:text-gold-deep sm:inline">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="min-w-0">{item.q}</span>
              </span>
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-border transition-all duration-300 group-hover:border-gold/60 group-open:border-gold/70 group-open:bg-gold-soft/50">
                <ChevronDown
                  className="h-4 w-4 text-foreground-faint transition-transform duration-300 group-open:rotate-180 group-open:text-red-deep"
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
  );
}
