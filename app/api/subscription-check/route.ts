import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/middleware";
import { jsonError } from "@/lib/api-route";
import { prisma } from "@/lib/prisma";
import { isDemoEmail } from "@/lib/demo-credentials";
import { refreshDemoAccess } from "@/lib/demo-sync";

export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth(request);
    const demoAccount = isDemoEmail(user.email);

    if (demoAccount) {
      await refreshDemoAccess(user.userId, user.email);
    }

    // Check user's subscription
    let subscription = await prisma.subscription.findUnique({
      where: { userId: user.userId },
    });

    if (!subscription) {
      return NextResponse.json({
        plan: null,
        status: null,
        hasAccess: false,
        currentPeriodEnd: null,
        isExpired: false,
        hasRealPayment: false,
        isTrial: false,
        isDemoAccount: demoAccount,
        message: "No active subscription found. Please select a plan."
      });
    }

    // Check if expired
    const isExpired = subscription.currentPeriodEnd &&
      new Date() > new Date(subscription.currentPeriodEnd);

    // Check subscription status
    const finalIsExpired = subscription.currentPeriodEnd &&
      new Date() > new Date(subscription.currentPeriodEnd);

    const isActive = subscription.status === "ACTIVE" ||
      subscription.status === "TRIALING" ||
      (subscription.status === "CANCELED" && !finalIsExpired);

    // Check if real payment was made (should have Razorpay order ID)
    // Admin-granted subscriptions may not have razorpayOrderId
    const hasRealPayment = !!subscription.razorpayOrderId;

    // All non-FREE plans should be paid
    const isPaidPlan = subscription.plan !== "FREE";

    // Admin-granted subscription check
    const isAdminGranted = isActive && isPaidPlan && !hasRealPayment;

    // Access control:
    // FREE plan: Access only during trial (TRIALING), upgrade required after
    // Paid plans: Must be active + (Real payment OR admin grant) + Not expired
    // Demo accounts: always full Pro access
    // All admin accounts: always full access (same layout/UI as demo)
    const hasAccess = demoAccount
      ? true
      : user.role === "ADMIN"
        ? true
        : subscription.plan === "FREE"
          ? isActive && !finalIsExpired
          : isActive && (hasRealPayment || isAdminGranted) && !finalIsExpired && isPaidPlan;

    return NextResponse.json({
      plan: subscription.plan,
      status: subscription.status,
      hasAccess,
      currentPeriodEnd: subscription.currentPeriodEnd,
      isExpired: finalIsExpired,
      hasRealPayment,
      isTrial: subscription.status === "TRIALING",
      isDemoAccount: demoAccount,
      // Message for expired FREE trial users
      message: !hasAccess && subscription.plan === "FREE" && (finalIsExpired || subscription.status === "CANCELED")
        ? "Your free trial has ended. Please upgrade to a paid plan to continue using our services."
        : undefined,
    });
  } catch (error: any) {
    console.error("Subscription check error:", error);
    return jsonError(error.message || "Failed to check subscription", 401);
  }
}
