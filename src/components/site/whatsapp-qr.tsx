"use client";

import { QRCodeSVG } from "qrcode.react";
import { useI18n } from "@/components/site/i18n-provider";
import { configuredWhatsAppDigits } from "@/lib/contact-links";

/**
 * QR WhatsApp — même numéro que le bouton flottant et le bandeau contact
 * (donnée de l'agence en priorité), pour ne jamais diverger.
 */
export function WhatsAppQr({
  size = 116,
  className,
  phone,
  showHint = true,
}: {
  size?: number;
  className?: string;
  phone?: string;
  showHint?: boolean;
}) {
  const { t } = useI18n();
  const number = configuredWhatsAppDigits(phone || process.env.NEXT_PUBLIC_WHATSAPP);
  if (!number) return null;
  const href = `https://wa.me/${number}`;

  return (
    <div className={className}>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-block rounded-xl bg-white p-2.5 shadow-soft ring-1 ring-black/5 transition-shadow duration-200 hover:shadow-lift"
        aria-label={t.contact.whatsappQr}
      >
        <QRCodeSVG value={href} size={size} bgColor="hsl(var(--neutral-100))" fgColor="hsl(var(--neutral-9))" level="M" aria-hidden="true" />
      </a>
      {showHint && (
        <p className="mt-2.5 max-w-[180px] text-xs leading-5 opacity-60">{t.contact.whatsappScan}</p>
      )}
    </div>
  );
}
