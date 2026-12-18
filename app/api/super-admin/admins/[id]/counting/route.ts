import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/middleware";
import { jsonError, routeError } from "@/lib/api-route";
import { canChangeCounting, countsAsReal, parseCountingUpdate } from "@/lib/workspace-counting";

/**
 * Marks a customer workspace as real (counted in platform numbers) or testing
 * (left out). Body: { countAsReal: boolean }. Super admin accounts are always
 * testing and cannot be switched.
 */
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: userId } = await params;
    await requireSuperAdmin(request);

    const update = parseCountingUpdate(await request.json().catch(() => null));
    if (!update) return jsonError("Send countAsReal as true or false", 400);

    const target = await prisma.user.findUnique({ where: { id: userId }, select: { id: true, role: true } });
    if (!target) return jsonError("User not found", 404);
    if (!canChangeCounting(target)) {
      return jsonError("Super admin accounts are always testing and are never counted.", 403);
    }

    const user = await prisma.user.update({
      where: { id: userId },
      data: {
        excludedFromCounts: !update.countAsReal,
        excludedFromCountsAt: update.countAsReal ? null : new Date(),
      },
      select: { id: true, role: true, excludedFromCounts: true, excludedFromCountsAt: true },
    });

    return NextResponse.json({
      user: { ...user, countsAsReal: countsAsReal(user), canChangeCounting: canChangeCounting(user) },
    });
  } catch (error) {
    return routeError("Error updating workspace counting:", error);
  }
}
