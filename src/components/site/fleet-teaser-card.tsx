"use client";

import { useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useI18n } from "@/components/site/i18n-provider";
import { formatMAD } from "@/lib/format";
import peugeot208Studio from "@public/images/peugeot-208-studio.webp";

/** One link, one product. The baked composite is cropped in CSS, never edited. */
export function FleetTeaserCard({ price }: { price: number }) {
  const { t, locale } = useI18n();
  const ref = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    const card = ref.current;
    if (!card || typeof IntersectionObserver === "undefined" ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && entry.intersectionRatio >= 0.25) {
        card.dataset.entered = "true";
        observer.disconnect();
      }
    }, { threshold: 0.25 });
    observer.observe(card);
    return () => observer.disconnect();
  }, []);

  return (
    <Link ref={ref} href="/vehicules/peugeot-208" className="ns-window">
      <Image
        src={peugeot208Studio}
        alt=""
        width={1122}
        height={1402}
        loading="lazy"
        decoding="async"
        sizes="(max-width: 767px) calc(100vw - 40px), 560px"
        quality={82}
        className="ns-window__image"
      />
      <div className="ns-info">
        <div className="ns-info__text">
          <h2 className="ns-info__title"><bdi>{t.homeExtra.selectionTitle}</bdi></h2>
          <p className="ns-info__price">
            {t.common.from}{" "}<strong><bdi dir="ltr">{formatMAD(price, locale)}</bdi></strong>{" "}
            {t.home.fleetCardPerDay}
          </p>
        </div>
        <span className="ns-info__arrow" aria-hidden="true">
          <ArrowRight size={20} strokeWidth={2} />
        </span>
      </div>
    </Link>
  );
}
