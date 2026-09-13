import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/middleware";
import { jsonError } from "@/lib/api-route";
import { ensureFreeSubscription, isSubscriptionUsable } from "@/lib/subscription-access";

export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth(request);
    const subscription = await ensureFreeSubscription(user.userId);

    if (!subscription) {
      return NextResponse.json({
        plan: null,
        status: null,
        hasAccess: false,
        currentPeriodEnd: null,
        isExpired: false,
        hasRealPayment: false,
        isTrial: false,
        message: "No active subscription found. Please select a plan.",
      });
    }

    const isExpired = !!(
      subscription.currentPeriodEnd && new Date() > new Date(subscription.currentPeriodEnd)
    );
    const hasRealPayment = !!subscription.razorpayPaymentId;
    const hasAccess = isSubscriptionUsable(subscription);

    return NextResponse.json({
      plan: hasAccess ? subscription.plan : "FREE",
      status: subscription.status,
      hasAccess,
      currentPeriodEnd: subscription.currentPeriodEnd,
      isExpired,
      hasRealPayment,
      isTrial: subscription.status === "TRIALING",
      message:
        !hasAccess && (isExpired || subscription.status === "CANCELED")
          ? "Your plan has ended. Please upgrade to continue using paid features."
          : undefined,
    });
  } catch (error: any) {
    console.error("Subscription check error:", error);
    return jsonError(error.message || "Failed to check subscription", 401);
  }
}
