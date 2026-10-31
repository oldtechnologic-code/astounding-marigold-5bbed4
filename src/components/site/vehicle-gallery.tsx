"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useI18n } from "@/components/site/i18n-provider";
import { fill } from "@/lib/messages";
import type { GalleryPhoto } from "@/lib/vehicle-photos";
import "@/app/vehicle-gallery.css";

/**
 * GALERIE D'UNE FICHE VÉHICULE
 * ------------------------------------------------------------
 * • 1 photo  : l'image seule, sans vignettes ni bloc vide.
 * • 2+ mobile: carrousel au glissement (scroll-snap) + compteur « 2 / 5 ».
 * • 2+ grand : image principale + vignettes fines (filet doré sous l'active).
 * • Partout : agrandissement plein écran, flèches ← →, Échap, clic sur le
 *   fond ; ratio 3:2 constant, première image chargée en priorité, les
 *   autres en différé, un texte alternatif par photo.
 *
 * Le composant ne décide PAS quelles photos existent : il reçoit la liste
 * résolue par `vehiclePhotos()` (voir src/lib/vehicle-photos.ts).
 */
export function VehicleGallery({
  photos,
  vehicleName,
  priority = false,
}: {
  photos: GalleryPhoto[];
  /** « Marque Modèle » — sert aux textes alternatifs de repli. */
  vehicleName: string;
  priority?: boolean;
}) {
  const { t } = useI18n();
  const [active, setActive] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const stripRef = useRef<HTMLDivElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const restoreFocus = useRef<HTMLElement | null>(null);

  const total = photos.length;
  const multiple = total > 1;

  /**
   * Texte alternatif : celui fourni avec la photo s'il existe, sinon
   * « Marque Modèle, vue N » (traduit). Jamais un alt vide.
   */
  const altOf = useCallback(
    (index: number) => {
      const photo = photos[index];
      const provided = photo?.alt?.trim();
      if (provided) return provided;
      return fill(t.vehicleDetail.photoAlt, { name: vehicleName, n: index + 1 });
    },
    [photos, t.vehicleDetail.photoAlt, vehicleName],
  );

  /* Mobile : la position de défilement EST l'état. On lit l'index après
     chaque geste, sans re-render pendant le scroll. */
  const onStripScroll = useCallback(() => {
    const el = stripRef.current;
    if (!el || !el.clientWidth) return;
    const index = Math.round(el.scrollLeft / el.clientWidth);
    setActive((current) => (index === current ? current : Math.min(Math.max(index, 0), total - 1)));
  }, [total]);

  const goTo = useCallback(
    (index: number) => {
      const next = ((index % total) + total) % total;
      setActive(next);
      const el = stripRef.current;
      if (el && el.clientWidth && el.scrollWidth > el.clientWidth) {
        const reduced =
          typeof window !== "undefined" &&
          window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        el.scrollTo({ left: next * el.clientWidth, behavior: reduced ? "auto" : "smooth" });
      }
    },
    [total],
  );

  const open = (index: number) => {
    restoreFocus.current = document.activeElement as HTMLElement | null;
    setActive(index);
    setZoomed(true);
  };

  const close = useCallback(() => {
    setZoomed(false);
    restoreFocus.current?.focus?.();
  }, []);

  /* Verrou de défilement + clavier (← → Échap), RTL compris. */
  useEffect(() => {
    if (!zoomed) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    const onKey = (event: KeyboardEvent) => {
      const rtl = document.documentElement.dir === "rtl";

      // Piège à focus : Tab reste dans la visionneuse tant qu'elle est ouverte.
      if (event.key === "Tab") {
        const overlay = closeRef.current?.closest(".vg-zoom");
        const focusables = overlay
          ? Array.from(
              overlay.querySelectorAll<HTMLElement>("button, [href], [tabindex]:not([tabindex='-1'])"),
            )
          : [];
        if (focusables.length > 0) {
          const first = focusables[0];
          const last = focusables[focusables.length - 1];
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
          }
        }
        return;
      }

      if (event.key === "Escape") {
        event.preventDefault();
        close();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        goTo(active + (rtl ? -1 : 1));
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        goTo(active + (rtl ? 1 : -1));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [zoomed, active, goTo, close]);

  if (total === 0) {
    return (
      <div className="vg">
        <div className="vg__shot vg__plate">
          <p className="vg__plate-text">{t.vehicleDetail.photoPending}</p>
        </div>
      </div>
    );
  }

  return (
    <figure className="vg" data-multiple={multiple ? "true" : "false"}>
      <div
        className="vg__strip"
        ref={stripRef}
        onScroll={multiple ? onStripScroll : undefined}
        role={multiple ? "group" : undefined}
        aria-label={multiple ? t.a11y.gallery : undefined}
      >
        {photos.map((photo, index) => {
          const isActive = index === active;
          return (
            <button
              key={`${photo.url}-${index}`}
              type="button"
              className="vg__shot"
              data-active={isActive ? "true" : "false"}
              onClick={() => open(index)}
              aria-label={multiple ? `${t.a11y.galleryOpen} — ${index + 1}/${total}` : t.a11y.galleryOpen}
            >
              <Image
                src={photo.url}
                alt={altOf(index)}
                fill
                sizes="(min-width: 1024px) 90rem, 100vw"
                quality={82}
                priority={priority && index === 0}
                loading={priority && index === 0 ? "eager" : "lazy"}
                className="vg__img"
              />
            </button>
          );
        })}
      </div>

      {multiple ? (
        <div className="vg__bar">
          <p className="vg__counter" aria-live="polite">
            <strong>{active + 1}</strong> / {total}
          </p>
          <div className="vg__thumbs" role="group" aria-label={t.a11y.gallery}>
            {photos.map((photo, index) => (
              <button
                key={`thumb-${photo.url}-${index}`}
                type="button"
                className="vg__thumb"
                data-active={index === active ? "true" : "false"}
                onClick={() => goTo(index)}
                aria-label={fill(t.a11y.slideN, { n: index + 1, total })}
                aria-current={index === active ? "true" : "false"}
              >
                <Image
                  src={photo.url}
                  alt=""
                  fill
                  sizes="120px"
                  quality={70}
                  loading="lazy"
                  className="vg__thumb-img"
                />
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {zoomed ? (
        <div className="vg-zoom" role="dialog" aria-modal="true" aria-label={t.a11y.gallery}>
          <button
            type="button"
            className="vg-zoom__close"
            ref={closeRef}
            onClick={close}
            aria-label={t.a11y.galleryClose}
          >
            <X size={20} strokeWidth={1.8} aria-hidden="true" />
          </button>

          {multiple ? (
            <>
              <button
                type="button"
                className="vg-zoom__nav vg-zoom__nav--prev"
                onClick={() => goTo(active - 1)}
                aria-label={t.a11y.galleryPrev}
              >
                <ChevronLeft size={24} strokeWidth={1.6} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="vg-zoom__nav vg-zoom__nav--next"
                onClick={() => goTo(active + 1)}
                aria-label={t.a11y.galleryNext}
              >
                <ChevronRight size={24} strokeWidth={1.6} aria-hidden="true" />
              </button>
            </>
          ) : null}

          <div className="vg-zoom__frame" onClick={close}>
            <Image
              src={photos[active].url}
              alt={altOf(active)}
              fill
              sizes="100vw"
              quality={85}
              className="vg-zoom__img"
            />
          </div>

          {multiple ? (
            <p className="vg-zoom__counter" aria-live="polite">
              {active + 1} / {total}
            </p>
          ) : null}
        </div>
      ) : null}
    </figure>
  );
}
