import Image from "next/image";
import { ProQuoteClient } from "@/components/site/pro-quote-client";
import { ProReveal } from "@/components/site/pro-reveal";
import { dictionaries, type Locale } from "@/lib/messages";
import type { Agency, PublicVehicle } from "@/lib/types";

export function ProSection({
  locale = "fr",
  vehicles = [],
  agency,
}: {
  locale?: Locale;
  vehicles?: PublicVehicle[];
  agency?: Agency | null;
}) {
  const t = dictionaries[locale];
  const fleetCount = vehicles.length > 0 ? String(vehicles.length) : "11";
  const rawPhone =
    agency?.phone?.trim() || process.env.NEXT_PUBLIC_CONTACT_PHONE || "+212 661 412759";
  const waHref = `https://wa.me/${rawPhone.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(
    t.pro.form.whatsappMsg,
  )}`;

  return (
    <section
      id="pro"
      aria-labelledby="pro-title"
      data-surface="warm"
      className="scroll-mt-[calc(var(--header-h)+1rem)] bg-surface-warm pb-[calc(6rem+env(safe-area-inset-bottom))] text-ink sm:pb-20"
    >
      {/* 1. Hero compact sombre avec sa photo et un simple petit filet rouge */}
      <div className="relative isolate overflow-hidden bg-ink text-white">
        <Image
          src="/images/espace-pro-interieur.jpg"
          alt={t.pro.photoAlt}
          fill
          quality={82}
          sizes="100vw"
          loading="lazy"
          className="object-cover object-[45%_42%] opacity-55"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/55 to-black/30"
        />
        <ProReveal className="relative mx-auto max-w-2xl px-4 py-7 text-start sm:px-6 sm:py-10">
          <div className="flex items-center gap-2.5">
            <span className="h-0.5 w-5 shrink-0 bg-brand-red" aria-hidden="true" />
            <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-white/85 rtl:normal-case rtl:tracking-normal">
              {t.pro.eyebrow}
            </p>
          </div>
          <h2
            id="pro-title"
            className="mt-2 font-heading text-[clamp(1.875rem,8vw,2.625rem)] font-semibold leading-[1.04] text-balance text-white"
          >
            {t.pro.titlePre} {t.pro.titleAccent} {t.pro.titlePost}
          </h2>
          <p className="mt-1.5 max-w-[38ch] text-sm leading-snug text-white/80">
            {t.pro.lede}
          </p>
        </ProReveal>
      </div>

      {/* Corps sur surface claire (même registre que « Bientôt de retour ») */}
      <div className="mx-auto max-w-2xl px-4 pt-6 sm:px-6 sm:pt-9">
        {/* 2. Chiffre héros en noir + ligne secondaire discrète */}
        <ProReveal delayMs={40} className="text-start">
          <p className="font-heading text-[clamp(2.25rem,10vw,3.125rem)] font-semibold leading-[1.02] text-ink">
            {t.pro.heroFigure.value}
          </p>
          <p className="mt-1 text-sm font-medium leading-snug text-ink">
            {t.pro.heroFigure.sub}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-muted-on-light">
            {t.pro.heroFigure.metaResponse} ·{" "}
            {t.pro.heroFigure.metaFleet.replace("{count}", fleetCount)}
          </p>
        </ProReveal>

        {/* 3. Liste de 4 lignes séparées par des filets fins gris + point rouge 6 px */}
        <ProReveal delayMs={80} className="mt-5">
          <ul className="divide-y divide-ink/10 border-y border-ink/10">
            {t.pro.roadmap.map((item) => (
              <li key={item.title} className="flex items-baseline gap-3 py-3 text-start">
                <span
                  className="size-1.5 shrink-0 -translate-y-0.5 rounded-full bg-brand-red"
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                  <h3 className="font-heading text-[1.125rem] font-medium leading-[1.12] text-ink sm:text-xl">
                    {item.title}
                  </h3>
                  <p className="mt-0.5 text-[0.8125rem] leading-snug text-muted-on-light">
                    {item.desc}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </ProReveal>

        {/* 4. Devis direct sans carte */}
        <ProReveal delayMs={120} className="mt-6">
          <ProQuoteClient waHref={waHref} />
        </ProReveal>
      </div>
    </section>
  );
}
