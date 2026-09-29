import { timingSafeEqual } from "crypto";

export function isProduction(): boolean {
  return process.env.NODE_ENV === "production";
}

/**
 * Constant-time string comparison for shared secrets.
 * Returns false for empty / length-mismatched inputs without throwing.
 */
export function timingSafeEqualString(provided: string | null | undefined, expected: string | null | undefined): boolean {
  if (!provided || !expected) return false;
  const a = Buffer.from(provided, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

/** Prevent CR/LF header injection in email subjects and other header values. */
export function stripHeaderValue(value: string | null | undefined): string {
  return String(value ?? "").replace(/[\r\n]+/g, " ").replace(/\s+/g, " ").trim();
}
