"use client";

import { QRCodeSVG } from "qrcode.react";
import { useI18n } from "@/components/site/i18n-provider";

const PHONE = process.env.NEXT_PUBLIC_WHATSAPP || "+212661412759";

export function WhatsAppQr({ size = 116, className }: { size?: number; className?: string }) {
  const { t } = useI18n();
  const number = PHONE.replace(/[^0-9]/g, "");
  const href = `https://wa.me/${number}`;

  return (
    <div className={className}>
      <div className="inline-block rounded-xl bg-white p-2.5 shadow-soft ring-1 ring-black/5">
        <QRCodeSVG value={href} size={size} bgColor="#ffffff" fgColor="#171717" level="M" />
      </div>
      <p className="mt-2.5 max-w-[180px] text-[11px] leading-5 opacity-60">{t.contact.whatsappScan}</p>
    </div>
  );
}
