"use client";

import { HeroReviews } from "@/components/site/hero-reviews";
import { useI18n } from "@/components/site/i18n-provider";
import { Reveal } from "@/components/site/reveal";
import { getUsableReviewEntries } from "@/lib/reviews";

/**
 * BANDE D'AVIS CLIENTS (Google & Trustpilot) — placée directement sous la
 * carte de réservation (`QuickBooking`) sur une surface blanc cassé.
 * Ne rend rien si `src/lib/reviews.ts` ne porte aucune note exploitable.
 */
export function ReassuranceStrip() {
  const { t } = useI18n();
  if (getUsableReviewEntries().length === 0) return null;

  return (
    <section aria-label={t.hero.reviews.label} className="reassurance-strip">
      <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 md:py-5 lg:px-8 xl:px-10 2xl:max-w-[90rem] 2xl:px-12">
        <div className="reassurance-strip__inner">
          <Reveal variant="line">
            <HeroReviews variant="offwhite" />
          </Reveal>
        </div>
      </div>
    </section>
  );
}
