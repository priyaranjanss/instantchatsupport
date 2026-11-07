import { NextResponse } from "next/server";
import { mongoTake } from "./rate-limit-store";
import { waitLabel } from "./auth-messages";

type Bucket = { count: number; reset: number };

// Degradation store: used when MongoDB is unreachable (fail-open to local
// limits rather than blocking traffic). Also the only store on single-instance
// setups that don't need sharing.
const buckets = new Map<string, Bucket>();
const MAX_BUCKETS = 50_000;

function prune(now: number) {
  if (buckets.size < MAX_BUCKETS) return;
  for (const [key, bucket] of buckets) {
    if (now > bucket.reset) buckets.delete(key);
  }
  if (buckets.size >= MAX_BUCKETS) buckets.clear();
}

function memoryTake(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const current = buckets.get(key);
  if (!current || now > current.reset) {
    prune(now);
    buckets.set(key, { count: 1, reset: now + windowMs });
    return { ok: true, retryAfterSec: Math.ceil(windowMs / 1000) };
  }
  if (current.count >= limit) {
    return { ok: false, retryAfterSec: Math.ceil((current.reset - now) / 1000) };
  }
  current.count += 1;
  return { ok: true, retryAfterSec: Math.ceil((current.reset - now) / 1000) };
}

// Circuit breaker: after a DB failure, stay on the in-memory store for a while
// instead of paying timeout latency on every request.
let degradedUntil = 0;
const DEGRADE_MS = 30_000;

export async function takeRateLimit(key: string, limit: number, windowMs: number) {
  if (Date.now() >= degradedUntil) {
    try {
      return await mongoTake(key, limit, windowMs);
    } catch (err) {
      degradedUntil = Date.now() + DEGRADE_MS;
      console.warn("[rate-limit] MongoDB unavailable, using in-memory fallback:", (err as Error)?.message);
    }
  }
  return memoryTake(key, limit, windowMs);
}

/** Set by middleware.ts on every /api request, overwriting any client-supplied value. */
export function clientIp(request: { headers: Headers }) {
  return request.headers.get("x-real-client-ip") || "unknown";
}

export function rateLimitKey(request: { headers: Headers }, suffix: string) {
  return `${clientIp(request)}:${suffix}`;
}

/** Returns a 429 response when the caller is over the limit, otherwise null. */
export async function rateLimited(
  request: { headers: Headers },
  suffix: string,
  limit: number,
  windowMs: number
) {
  const result = await takeRateLimit(rateLimitKey(request, suffix), limit, windowMs);
  if (result.ok) return null;
  return NextResponse.json(
    { error: `Too many attempts. Try again in ${waitLabel(result.retryAfterSec)}.`, retryAfter: result.retryAfterSec },
    { status: 429, headers: { "Retry-After": String(result.retryAfterSec) } }
  );
}
