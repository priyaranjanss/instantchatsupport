/** Failed buyer checks. Five misses in 30 minutes pause lookups for that chat. */

async function buckets() {
  const { prisma } = await import("./prisma");
  return prisma.rateLimitBucket;
}
export const WOO_FAILURE_LIMIT = 5;
export const WOO_LOCK_WINDOW_MS = 30 * 60 * 1000;

export function wooLockKey(chatbotId: string, subject: string): string {
  const safeSubject = subject.replace(/[^\w.:@-]/g, "").slice(0, 120) || "anonymous";
  return `woo-verify:${chatbotId}:${safeSubject}`;
}

export async function isWooLocked(key: string, now = Date.now()): Promise<boolean> {
  const bucket = await (await buckets()).findUnique({ where: { key } });
  if (!bucket || bucket.resetAt.getTime() <= now) return false;
  return bucket.count >= WOO_FAILURE_LIMIT;
}

/** Returns true once this failure reaches the lock. */
export async function recordWooFailure(key: string, now = Date.now()): Promise<boolean> {
  const resetAt = new Date(now + WOO_LOCK_WINDOW_MS);
  const table = await buckets();
  const existing = await table.findUnique({ where: { key } });
  if (!existing || existing.resetAt.getTime() <= now) {
    await table.upsert({
      where: { key },
      create: { key, count: 1, resetAt },
      update: { count: 1, resetAt },
    });
    return false;
  }
  const next = existing.count + 1;
  await table.update({ where: { key }, data: { count: next } });
  return next >= WOO_FAILURE_LIMIT;
}

export async function clearWooFailures(key: string): Promise<void> {
  await (await buckets()).deleteMany({ where: { key } });
}
