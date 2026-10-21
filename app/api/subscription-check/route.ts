import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/middleware";
import { jsonError } from "@/lib/api-route";
import { ensureFreeSubscription, getSubscriptionState } from "@/lib/subscription-access";

export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth(request);
    const subscription = await ensureFreeSubscription(user.userId);

    if (!subscription) {
      return NextResponse.json({
        ...getSubscriptionState(null),
        message: "No active subscription found. Please select a plan.",
      });
    }

    return NextResponse.json(getSubscriptionState(subscription));
  } catch (error: any) {
    console.error("Subscription check error:", error);
    return jsonError(error.message || "Failed to check subscription", 401);
  }
}
