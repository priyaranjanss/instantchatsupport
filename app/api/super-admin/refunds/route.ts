import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/middleware";
import { routeError } from "@/lib/api-route";
import { retryFailedRefunds } from "@/lib/refunds.server";

/** Refunds made on cancel, newest first, with the owner's email. */
export async function GET(request: NextRequest) {
  try {
    await requireSuperAdmin(request);
    const refunds = await prisma.refund.findMany({ orderBy: { createdAt: "desc" }, take: 200 });
    const userIds = [...new Set(refunds.map((r) => r.userId).filter((id): id is string => !!id))];
    const users = await prisma.user.findMany({ where: { id: { in: userIds } }, select: { id: true, email: true } });
    const emails = new Map(users.map((u) => [u.id, u.email]));
    return NextResponse.json({
      refunds: refunds.map((r) => ({ ...r, email: r.userId ? emails.get(r.userId) ?? null : null })),
    });
  } catch (error) {
    return routeError("List refunds error:", error, "Failed to load refunds");
  }
}

/** Retries every failed or stuck refund. Each payment is still refunded at most once. */
export async function POST(request: NextRequest) {
  try {
    await requireSuperAdmin(request);
    const result = await retryFailedRefunds();
    return NextResponse.json(result);
  } catch (error) {
    return routeError("Retry refunds error:", error, "Failed to retry refunds");
  }
}
