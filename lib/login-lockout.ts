import { prisma } from "@/lib/prisma";
import type { NextRequest } from "next/server";
import { clientIp } from "@/lib/rate-limit";

const WINDOW_MS = 15 * 60 * 1000;
// Keyed by email + IP so a stranger can't lock someone else out of their account.
const MAX_FAILURES_PER_IP = 5;
// Backstop against distributed guessing on a single account.
const MAX_FAILURES_PER_EMAIL = 50;

async function recentFailures(where: { email: string; ipAddress?: string }) {
  const since = new Date(Date.now() - WINDOW_MS);
  return prisma.loginAttempt.findMany({
    where: { ...where, success: false, createdAt: { gte: since } },
    orderBy: { createdAt: "desc" },
    select: { createdAt: true },
    take: MAX_FAILURES_PER_EMAIL,
  });
}

function retryAfter(failures: { createdAt: Date }[], max: number) {
  const oldestCounted = failures[max - 1]?.createdAt ?? new Date();
  return Math.max(1, Math.ceil((oldestCounted.getTime() + WINDOW_MS - Date.now()) / 1000));
}

export async function getLoginLock(email: string, request: NextRequest) {
  const byIp = await recentFailures({ email, ipAddress: clientIp(request) });
  if (byIp.length >= MAX_FAILURES_PER_IP) {
    return { locked: true as const, retryAfterSec: retryAfter(byIp, MAX_FAILURES_PER_IP) };
  }

  const byEmail = await recentFailures({ email });
  if (byEmail.length >= MAX_FAILURES_PER_EMAIL) {
    return { locked: true as const, retryAfterSec: retryAfter(byEmail, MAX_FAILURES_PER_EMAIL) };
  }

  return { locked: false as const };
}

export async function recordLoginFailure(
  email: string,
  request: NextRequest,
  userId?: string | null
) {
  await prisma.loginAttempt.create({
    data: {
      email,
      success: false,
      ipAddress: clientIp(request),
      userAgent: request.headers.get("user-agent") || null,
      userId: userId || undefined,
    },
  });
}

export async function recordLoginSuccess(
  email: string,
  request: NextRequest,
  userId: string
) {
  const ipAddress = clientIp(request);
  await prisma.loginAttempt.create({
    data: {
      email,
      success: true,
      ipAddress,
      userAgent: request.headers.get("user-agent") || null,
      userId,
    },
  });

  const since = new Date(Date.now() - WINDOW_MS);
  await prisma.loginAttempt.deleteMany({
    where: { email, ipAddress, success: false, createdAt: { gte: since } },
  });
}
