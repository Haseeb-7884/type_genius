import { createHash } from "node:crypto";

// Server-only helpers for /api/collect.

/**
 * An anonymous per-day visitor id. It mixes the IP, the browser string and a
 * secret salt with TODAY's date, so the same person gets a different id every
 * day: enough to count unique visitors per day, impossible to follow across
 * days, and not reversible to an IP address. The IP itself is never stored.
 *
 * The salt comes from ANALYTICS_SALT (optional); without it the Supabase
 * service key is used, and without that a fixed fallback.
 */
export function visitorId(ip: string | null, userAgent: string, now = new Date()): string {
  const salt = process.env.ANALYTICS_SALT || process.env.SUPABASE_SERVICE_ROLE_KEY || "typegenius";
  const day = now.toISOString().slice(0, 10);
  return createHash("sha256").update(`${salt}|${day}|${ip ?? "?"}|${userAgent}`).digest("hex").slice(0, 32);
}

// A small per-instance limit: no single visitor id can send more than
// LIMIT events a minute. (Serverless instances each keep their own count, so
// this only blunts floods; it is not a security boundary.)
const WINDOW_MS = 60_000;
const LIMIT = 90;
const hits = new Map<string, { count: number; reset: number }>();

export function allowEvent(id: string, now = Date.now()): boolean {
  if (hits.size > 5000) {
    for (const [key, entry] of hits) if (entry.reset <= now) hits.delete(key);
    if (hits.size > 5000) hits.clear();
  }
  const entry = hits.get(id);
  if (!entry || entry.reset <= now) {
    hits.set(id, { count: 1, reset: now + WINDOW_MS });
    return true;
  }
  entry.count += 1;
  return entry.count <= LIMIT;
}
