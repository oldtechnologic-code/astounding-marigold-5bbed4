import Image from "next/image";
import { ProQuoteClient } from "@/components/site/pro-quote-client";
import { ProReveal } from "@/components/site/pro-reveal";
import { dictionaries, type Locale } from "@/lib/messages";
import type { Agency } from "@/lib/types";
import { configuredWhatsAppDigits } from "@/lib/contact-links";

/**
 * Business enquiry section. Keeps the existing email/WhatsApp quote flow,
 * while omitting unsupported social-proof, response-time and tax-deduction claims.
 */
export function ProSection({
  locale = "fr",
  agency,
}: {
  locale?: Locale;
  agency?: Agency | null;
}) {
  const t = dictionaries[locale];
  const rawPhone =
    agency?.phone?.trim() || process.env.NEXT_PUBLIC_CONTACT_PHONE?.trim() || process.env.NEXT_PUBLIC_WHATSAPP?.trim() || "";
  const waDigits = configuredWhatsAppDigits(rawPhone);
  const waHref = waDigits
    ? `https://wa.me/${waDigits}?text=${encodeURIComponent(t.pro.form.whatsappMsg)}`
    : undefined;

  return (
    <section
      id="pro"
      aria-labelledby="pro-title"
      data-surface="warm"
      className="scroll-mt-[calc(var(--header-h)+1rem)] bg-surface-warm pb-[calc(5rem+env(safe-area-inset-bottom))] text-ink sm:pb-20"
    >
      <div className="relative isolate min-h-[14rem] overflow-hidden bg-ink text-white sm:min-h-[17rem]">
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
        <ProReveal className="relative mx-auto flex min-h-[14rem] max-w-6xl flex-col justify-end px-4 py-7 sm:min-h-[17rem] sm:px-6 sm:py-10 lg:px-8">
          <div className="flex items-center gap-2.5">
            <span className="h-0.5 w-5 shrink-0 bg-brand-red" aria-hidden="true" />
            <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-white/85 rtl:normal-case rtl:tracking-normal">
              {t.pro.eyebrow}
            </p>
          </div>
          <h2
            id="pro-title"
            className="mt-2 max-w-3xl font-heading text-[clamp(1.875rem,8vw,3.25rem)] font-semibold leading-[1.04] text-balance text-white"
          >
            {t.pro.titlePre} {t.pro.titleAccent} {t.pro.titlePost}
          </h2>
          <p className="mt-2 max-w-[48ch] text-sm leading-relaxed text-white/80 sm:text-base">
            {t.pro.lede}
          </p>
        </ProReveal>
      </div>

      <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 sm:pt-9 lg:px-8">
        <ProReveal delayMs={60} className="max-w-2xl">
          <ProQuoteClient waHref={waHref} />
        </ProReveal>
      </div>
    </section>
  );
}
