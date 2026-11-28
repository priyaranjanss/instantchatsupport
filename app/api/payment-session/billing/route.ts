import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/middleware";
import { prisma } from "@/lib/prisma";
import { jsonError, routeError } from "@/lib/api-route";
import { validateBillingAddress } from "@/lib/billing-address";

/**
 * GET /api/payment-session/billing
 * Returns the saved billing details for the current user's subscription.
 */
export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth(request);

    const subscription = await prisma.subscription.findUnique({
      where: { userId: user.userId },
      select: {
        billingCountry: true,
        billingAddress: true,
        gstin: true,
        tradeName: true,
        billingState: true,
      },
    });

    return NextResponse.json({
      country: subscription?.billingCountry || "",
      address: subscription?.billingAddress || "",
      gstin: subscription?.gstin || "",
      tradeName: subscription?.tradeName || "",
      billingState: subscription?.billingState || "",
    });
  } catch (error) {
    return routeError("Billing fetch error:", error, "Failed to load billing details");
  }
}

/**
 * POST /api/payment-session/billing
 * Saves billing details for the current user's subscription.
 * Body: { country: string, address?: string, gstin?: string, tradeName?: string, billingState?: string }
 */
export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth(request);
    const body = await request.json().catch(() => ({}));
    const country = body?.country;
    const address = typeof body?.address === "string" ? body.address.trim() : "";
    const gstin = body?.gstin;
    const tradeName = body?.tradeName;
    const billingState = body?.billingState;

    const place = validateBillingAddress({ country, billingState });
    if ("error" in place) return jsonError(place.error, 400);

    const cleanGstin = typeof gstin === "string" ? gstin.trim().toUpperCase() : "";
    if (cleanGstin && !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(cleanGstin)) {
      return jsonError("GSTIN format is invalid (expected 15-character GST number)", 400);
    }

    const { ensureFreeSubscription } = await import("@/lib/subscription-access");
    await ensureFreeSubscription(user.userId);
    await prisma.subscription.update({
      where: { userId: user.userId },
      data: {
        billingCountry: place.country,
        billingAddress: address,
        gstin: cleanGstin || null,
        tradeName: typeof tradeName === "string" && tradeName.trim() ? tradeName.trim().slice(0, 200) : null,
        billingState: place.billingState,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return routeError("Billing save error:", error, "Failed to save billing address");
  }
}
