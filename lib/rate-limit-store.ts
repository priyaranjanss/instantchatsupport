import { prisma } from "./prisma";

let lastCleanupAt = 0;

/**
 * Fixed-window counter shared across instances via MongoDB.
 * Not perfectly atomic under high concurrency (increment may overshoot by a
 * few requests), but consistent enough for abuse throttling.
 * Throws on DB errors — caller decides the fallback.
 */
export async function mongoTake(key: string, limit: number, windowMs: number) {
  const now = Date.now();

  if (now - lastCleanupAt > 5 * 60_000) {
    lastCleanupAt = now;
    prisma.rateLimitBucket
      .deleteMany({ where: { resetAt: { lt: new Date(now - 24 * 3600_000) } } })
      .catch(() => {});
  }

  // One round trip for the common case: create the bucket or bump its counter.
  let bucket = await prisma.rateLimitBucket.upsert({
    where: { key },
    create: { key, count: 1, resetAt: new Date(now + windowMs) },
    update: { count: { increment: 1 } },
  });

  // The window rolled over: reopen it and count this request as the first one.
  if (bucket.resetAt.getTime() <= now) {
    bucket = await prisma.rateLimitBucket.update({
      where: { key },
      data: { count: 1, resetAt: new Date(now + windowMs) },
    });
  }

  const retryAfterSec = Math.max(1, Math.ceil((bucket.resetAt.getTime() - now) / 1000));
  return { ok: bucket.count <= limit, retryAfterSec };
}
