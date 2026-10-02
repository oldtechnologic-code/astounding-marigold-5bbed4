/**
 * Rate limiting for public routes.
 * Uses Upstash Redis REST when configured, with the in-memory limiter as a
 * development / outage fallback (no extra dependency).
 *
 * Confidentialité : les clés ne contiennent jamais l'IP en clair. L'IP client
 * est remplacée par un HMAC-SHA256 signé avec le secret serveur
 * RATE_LIMIT_SALT, tronqué à 16 caractères hexadécimaux. Clé Redis finale :
 * `rl:<route>:<hachage-ip>[:<suffixe>]:<fenêtre>`.
 */

import { createHmac } from "node:crypto";

const g = globalThis as unknown as { __rateLimit?: Map<string, number[]> };
if (!g.__rateLimit) g.__rateLimit = new Map();

const WINDOW_MS = 60_000; // 1 minute
const IP_HASH_CHARS = 16;

export interface RateLimitResult {
  ok: boolean;
  remaining: number;
  retryAfterMs?: number;
}

let warnedMissingSalt = false;

/**
 * Identifiant dérivé de l'IP pour les clés du rate limiter : HMAC-SHA256 avec
 * le secret serveur RATE_LIMIT_SALT, tronqué à 16 caractères hexadécimaux.
 * Déterministe (même IP ⇒ même clé), non réversible sans le secret : aucune
 * adresse IP n'est stockée en clair dans Redis (ni dans le repli mémoire).
 */
function hashIp(ip: string): string {
  const salt = process.env.RATE_LIMIT_SALT;
  if (!salt && !warnedMissingSalt) {
    warnedMissingSalt = true;
    console.warn(
      "[rate-limit] RATE_LIMIT_SALT absent : les IP sont hachées avec un secret vide. " +
        "Définir RATE_LIMIT_SALT (chaîne aléatoire longue) en production."
    );
  }
  return createHmac("sha256", salt ?? "")
    .update(ip, "utf8")
    .digest("hex")
    .slice(0, IP_HASH_CHARS);
}

function memoryRateLimit(key: string, max: number, windowMs: number): RateLimitResult {
  const map = g.__rateLimit!;
  const now = Date.now();
  const arr = (map.get(key) || []).filter((t) => now - t < windowMs);
  if (arr.length >= max) {
    const retryAfterMs = windowMs - (now - arr[0]);
    map.set(key, arr);
    return { ok: false, remaining: 0, retryAfterMs };
  }
  arr.push(now);
  map.set(key, arr);
  return { ok: true, remaining: max - arr.length };
}

async function upstashRateLimit(key: string, max: number, windowMs: number): Promise<RateLimitResult | null> {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;

  const now = Date.now();
  const bucket = Math.floor(now / windowMs);
  const redisKey = `rl:${key}:${bucket}`;
  try {
    const res = await fetch(`${url.replace(/\/$/, "")}/pipeline`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify([
        ["INCR", redisKey],
        // TTL de chaque clé = durée de la fenêtre (en millisecondes),
        // réappliqué à chaque incrément pour ne jamais laisser de clé sans TTL.
        ["PEXPIRE", redisKey, windowMs],
      ]),
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = await res.json();
    const countRaw = Array.isArray(data) ? data[0]?.result : undefined;
    const count = Number(countRaw);
    if (!Number.isFinite(count)) return null;
    if (count > max) {
      const retryAfterMs = windowMs - (now % windowMs);
      return { ok: false, remaining: 0, retryAfterMs };
    }
    return { ok: true, remaining: Math.max(0, max - count) };
  } catch (e) {
    console.error("[rate-limit] Upstash indisponible, repli mémoire", e);
    return null;
  }
}

/**
 * Applique le rate limiting d'une route pour une IP client.
 *
 * `ip` n'est jamais utilisée en clair : elle est hachée (HMAC-SHA256,
 * RATE_LIMIT_SALT, 16 caractères hexadécimaux) pour composer la clé
 * `rl:<route>:<hachage>[:<suffixe>]:<fenêtre>`. Le `suffixe` optionnel
 * (p. ex. un token de signature) distingue des ressources au sein d'une même
 * route. Limites, fenêtres et comportement sont inchangés par rapport à
 * l'ancien format `rl:<route>:<ip>:<fenêtre>`.
 */
export async function rateLimit(
  route: string,
  ip: string,
  max: number,
  suffix?: string,
  windowMs: number = WINDOW_MS
): Promise<RateLimitResult> {
  const identity = hashIp(ip);
  const key = suffix ? `${route}:${identity}:${suffix}` : `${route}:${identity}`;
  const upstash = await upstashRateLimit(key, max, windowMs);
  if (upstash) return upstash;
  return memoryRateLimit(key, max, windowMs);
}

function cleanIp(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 80) return null;
  // Keep common IP forms only; avoids header garbage becoming part of keys.
  if (!/^[a-zA-Z0-9:.%-]+$/.test(trimmed)) return null;
  return trimmed;
}

function firstValid(list: string | null): string | null {
  if (!list) return null;
  for (const part of list.split(",")) {
    const ip = cleanIp(part);
    if (ip) return ip;
  }
  return null;
}

function lastValid(list: string | null): string | null {
  if (!list) return null;
  const parts = list.split(",").map((p) => p.trim()).filter(Boolean);
  for (let i = parts.length - 1; i >= 0; i--) {
    const ip = cleanIp(parts[i]);
    if (ip) return ip;
  }
  return null;
}

export function getClientIpFromHeaders(headers: Pick<Headers, "get">): string {
  // Prefer headers set by trusted platform/proxy layers.
  const realIp = cleanIp(headers.get("x-real-ip"));
  if (realIp) return realIp;

  const vercelForwarded = firstValid(headers.get("x-vercel-forwarded-for"));
  if (vercelForwarded) return vercelForwarded;

  // x-forwarded-for is often client-controlled at the left edge. Without a
  // trusted proxy list, do not blindly trust the first value; prefer the last
  // syntactically valid hop as the least-spoofable fallback.
  const forwarded = lastValid(headers.get("x-forwarded-for"));
  if (forwarded) return forwarded;

  return "unknown";
}

export function getClientIp(req: Request): string {
  return getClientIpFromHeaders(req.headers);
}
