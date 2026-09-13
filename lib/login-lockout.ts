import { prisma } from "@/lib/prisma";
import type { NextRequest } from "next/server";

const MAX_FAILURES = 5;
const WINDOW_MS = 15 * 60 * 1000;
const LOCK_MS = 15 * 60 * 1000;

export function clientIp(request: NextRequest) {
  return (
    request.headers.get("x-real-client-ip") ||
    request.headers.get("cf-connecting-ip") ||
    request.headers.get("x-real-ip") ||
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown"
  );
}

export async function getLoginLock(email: string) {
  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, lockedUntil: true },
  });

  if (user?.lockedUntil && user.lockedUntil > new Date()) {
    return {
      locked: true as const,
      lockedUntil: user.lockedUntil,
      retryAfterSec: Math.ceil((user.lockedUntil.getTime() - Date.now()) / 1000),
    };
  }

  return { locked: false as const, userId: user?.id ?? null };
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

  const since = new Date(Date.now() - WINDOW_MS);
  const failures = await prisma.loginAttempt.count({
    where: { email, success: false, createdAt: { gte: since } },
  });

  if (failures >= MAX_FAILURES && userId) {
    const lockedUntil = new Date(Date.now() + LOCK_MS);
    await prisma.user.update({
      where: { id: userId },
      data: { lockedUntil },
    });
    return { locked: true as const, lockedUntil };
  }

  return { locked: false as const };
}

export async function recordLoginSuccess(
  email: string,
  request: NextRequest,
  userId: string
) {
  await prisma.loginAttempt.create({
    data: {
      email,
      success: true,
      ipAddress: clientIp(request),
      userAgent: request.headers.get("user-agent") || null,
      userId,
    },
  });

  await prisma.user.update({
    where: { id: userId },
    data: { lockedUntil: null },
  });

  const since = new Date(Date.now() - WINDOW_MS);
  await prisma.loginAttempt.deleteMany({
    where: { email, success: false, createdAt: { gte: since } },
  });
}
