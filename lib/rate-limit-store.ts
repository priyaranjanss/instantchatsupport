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

  // Re-open expired windows before counting.
  await prisma.rateLimitBucket.updateMany({
    where: { key, resetAt: { lte: new Date(now) } },
    data: { count: 0, resetAt: new Date(now + windowMs) },
  });

  let bucket;
  try {
    bucket = await prisma.rateLimitBucket.update({
      where: { key },
      data: { count: { increment: 1 } },
    });
  } catch (err) {
    if ((err as { code?: string }).code === "P2025") {
      try {
        bucket = await prisma.rateLimitBucket.create({
          data: { key, count: 1, resetAt: new Date(now + windowMs) },
        });
      } catch (createErr) {
        // Lost a race with another request creating the same bucket.
        if ((createErr as { code?: string }).code === "P2002") {
          bucket = await prisma.rateLimitBucket.update({
            where: { key },
            data: { count: { increment: 1 } },
          });
        } else {
          throw createErr;
        }
      }
    } else {
      throw err;
    }
  }

  const retryAfterSec = Math.max(1, Math.ceil((bucket.resetAt.getTime() - now) / 1000));
  return { ok: bucket.count <= limit, retryAfterSec };
}
