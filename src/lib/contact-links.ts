/**
 * Normalize an explicitly configured international number for WhatsApp.
 * Local-only numbers are intentionally rejected: wa.me requires a country
 * code, and silently guessing one would invent contact details.
 */
export function configuredWhatsAppDigits(value: string | null | undefined): string | null {
  const raw = value?.trim();
  if (!raw) return null;

  const startsWithInternationalPrefix = raw.startsWith("+") || raw.startsWith("00");
  const digits = raw.replace(/\D/g, "");
  const digitsWithout00 = raw.startsWith("00") ? digits.slice(2) : digits;
  const hasCountryCodeForm = startsWithInternationalPrefix || /^\d{11,15}$/.test(digits);
  if (!hasCountryCodeForm || digitsWithout00.length < 8 || digitsWithout00.length > 15) return null;
  if (digitsWithout00.startsWith("0")) return null;

  return digitsWithout00;
}

/** Keep a configured phone usable for a tel: link without fabricating a number. */
export function configuredTelNumber(value: string | null | undefined): string | null {
  const raw = value?.trim();
  if (!raw || !/^[+0-9\s().-]+$/.test(raw)) return null;

  const normalized = raw.replace(/[\s().-]/g, "");
  const digits = normalized.replace(/\D/g, "");
  if (!/^\+?\d+$/.test(normalized) || digits.length < 7 || digits.length > 15) return null;

  return normalized;
}
