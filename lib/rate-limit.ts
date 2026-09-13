type Bucket = { count: number; reset: number };

const buckets = new Map<string, Bucket>();

export function takeRateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const current = buckets.get(key);
  if (!current || now > current.reset) {
    buckets.set(key, { count: 1, reset: now + windowMs });
    return { ok: true, retryAfterSec: Math.ceil(windowMs / 1000) };
  }
  if (current.count >= limit) {
    return { ok: false, retryAfterSec: Math.ceil((current.reset - now) / 1000) };
  }
  current.count += 1;
  return { ok: true, retryAfterSec: Math.ceil((current.reset - now) / 1000) };
}

export function rateLimitKey(request: { headers: Headers }, suffix: string) {
  const ip =
    request.headers.get("x-real-client-ip") ||
    request.headers.get("cf-connecting-ip") ||
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown";
  return `${ip}:${suffix}`;
}
