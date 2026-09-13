import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/middleware";
import { prisma } from "@/lib/prisma";
import { jsonError, routeError } from "@/lib/api-route";

/**
 * POST /api/payment-session/billing
 * Saves billing address for the current user's subscription.
 * Body: { country: string, address: string }
 */
export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth(request);
    const { country, address } = await request.json();

    if (!country || !country.trim()) {
      return jsonError("Country is required", 400);
    }

    const { ensureFreeSubscription } = await import("@/lib/subscription-access");
    await ensureFreeSubscription(user.userId);
    await prisma.subscription.update({
      where: { userId: user.userId },
      data: {
        billingCountry: country.trim(),
        billingAddress: address?.trim() || "",
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return routeError("Billing save error:", error, "Failed to save billing address");
  }
}
