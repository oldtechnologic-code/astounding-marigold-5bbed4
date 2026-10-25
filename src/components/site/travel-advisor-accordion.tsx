"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown } from "lucide-react";
import { VehicleImage } from "@/components/site/vehicle-card";
import { cn } from "@/lib/utils";

export interface AdvisorRecommendedVehicle {
  id: string;
  brand: string;
  model: string;
  color: string | null;
  imageUrl: string | null;
  categoryName: string;
  name: string;
  priceLine: string;
  href: string;
}

export interface AdvisorAccordionItem {
  id: "arrival" | "discover" | "escapade" | "roadtrip";
  title: string;
  carType: string;
  criteria: [string, string, string];
  vehicle: AdvisorRecommendedVehicle | null;
}

function renderCriterionToken(token: string): ReactNode {
  const parts = token.split(/(\d+[–-]\d+\+?)/g);
  if (parts.length === 1) return token;
  return parts.map((part, idx) =>
    /^\d+[–-]\d+\+?$/.test(part) ? (
      <bdi key={idx} dir="ltr">
        {part}
      </bdi>
    ) : (
      part
    ),
  );
}

export function TravelAdvisorAccordion({
  items,
  seeVehicleLabel,
}: {
  items: AdvisorAccordionItem[];
  seeVehicleLabel: string;
}) {
  const uid = useId();
  const listRef = useRef<HTMLDivElement | null>(null);
  const [openIndex, setOpenIndex] = useState<number>(0);

  useEffect(() => {
    const section = listRef.current?.closest("section");
    if (!section) return;

    if (
      typeof IntersectionObserver === "undefined" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const rect = section.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.92 && rect.bottom > 0) {
      return;
    }

    section.dataset.pending = "true";

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            delete section.dataset.pending;
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.12 },
    );

    observer.observe(section);
    return () => {
      delete section.dataset.pending;
      observer.disconnect();
    };
  }, []);

  return (
    <div
      ref={listRef}
      className="divide-y divide-ink/10 border-y border-ink/10"
    >
      {items.map((item, index) => {
        const isOpen = openIndex === index;
        const triggerId = `${uid}-trigger-${item.id}`;
        const panelId = `${uid}-panel-${item.id}`;
        const car = item.vehicle;

        return (
          <div key={item.id}>
            <h3 className="m-0">
              <button
                type="button"
                id={triggerId}
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => setOpenIndex((prev) => (prev === index ? -1 : index))}
                className="flex w-full cursor-pointer items-center gap-3 py-3.5 text-start focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
              >
                <span
                  className="size-1.5 shrink-0 rounded-full bg-brand-red"
                  aria-hidden="true"
                />
                <span className="min-w-0 flex-1">
                  <span className="block font-heading text-[1.1875rem] font-medium leading-[1.12] text-ink sm:text-xl">
                    {item.title}
                  </span>
                  <span className="mt-0.5 block text-[0.8125rem] leading-snug text-muted-on-light">
                    {item.carType}
                  </span>
                </span>
                <ChevronDown
                  className={cn(
                    "size-4 shrink-0 text-muted-on-light motion-safe:transition-transform motion-safe:duration-300 motion-reduce:transition-none",
                    isOpen && "rotate-180 text-ink",
                  )}
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
              </button>
            </h3>

            <div
              id={panelId}
              role="region"
              aria-labelledby={triggerId}
              className={cn(
                "grid motion-safe:transition-[grid-template-rows,opacity] motion-safe:duration-300 motion-safe:ease-out motion-reduce:transition-none",
                isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
              )}
            >
              <div className="overflow-hidden" inert={!isOpen || undefined}>
                <div className="ps-[1.125rem] pb-4 pt-0.5 text-start">
                  <p className="text-xs leading-relaxed text-muted-on-light">
                    <span>{renderCriterionToken(item.criteria[0])}</span>
                    <span aria-hidden="true"> · </span>
                    <span>{renderCriterionToken(item.criteria[1])}</span>
                    <span aria-hidden="true"> · </span>
                    <span>{renderCriterionToken(item.criteria[2])}</span>
                  </p>

                  {car ? (
                    <div className="mt-3 flex items-center gap-3.5">
                      <VehicleImage
                        vehicle={{
                          brand: car.brand,
                          model: car.model,
                          color: car.color,
                          imageUrl: car.imageUrl,
                          category: { name: car.categoryName },
                        }}
                        className="size-[4.5rem] shrink-0 rounded-2xl"
                        sizes="72px"
                        quality={74}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-heading text-[1.125rem] font-medium leading-tight text-ink">
                          {car.name}
                        </p>
                        <p className="mt-0.5 text-xs text-muted-on-light tabular-nums">
                          {car.priceLine}
                        </p>
                        <Link
                          href={car.href}
                          className="mt-1 inline-flex items-center gap-1 text-[0.8125rem] font-medium text-ink underline decoration-ink/30 underline-offset-4 transition-colors hover:decoration-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                        >
                          <span>{seeVehicleLabel}</span>
                          <ArrowRight
                            className="size-3.5 shrink-0 rtl:-scale-x-100"
                            strokeWidth={2}
                            aria-hidden="true"
                          />
                        </Link>
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
