import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/middleware";
import { prisma } from "@/lib/prisma";
import { getStripe } from "@/lib/stripe-client";
import { isDemoEmail } from "@/lib/demo-credentials";
import { refreshDemoAccess } from "@/lib/demo-sync";

export async function GET(request: NextRequest) {
  try {
    const stripe = getStripe();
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

    // If expired and has Stripe subscription, check with Stripe
    // Skip for demo accounts — their Pro plan is always admin-granted
    if (
      !demoAccount &&
      isExpired &&
      subscription.stripeSubscriptionId &&
      subscription.status === "ACTIVE"
    ) {
      try {
        const stripeSubscription = await stripe.subscriptions.retrieve(subscription.stripeSubscriptionId);

        // If expired on Stripe or payment failed
        if (stripeSubscription.status === "past_due" || stripeSubscription.status === "canceled" ||
          stripeSubscription.status === "unpaid" || stripeSubscription.status === "incomplete_expired") {

          // Downgrade subscription to FREE plan
          subscription = await prisma.subscription.update({
            where: { id: subscription.id },
            data: {
              status: "CANCELED",
              plan: "FREE",
            },
          });
        }
      } catch (error) {
        console.error("Stripe subscription check error:", error);

        // If Stripe info unavailable, cancel subscription
        if (subscription.status === "ACTIVE") {
          subscription = await prisma.subscription.update({
            where: { id: subscription.id },
            data: {
              status: "CANCELED",
              plan: "FREE",
            },
          });
        }
      }
    }

    // Check subscription status
    // If CANCELED but not expired, still active (Grace Period)
    // New date check (for updated subscription)
    const finalIsExpired = subscription.currentPeriodEnd &&
      new Date() > new Date(subscription.currentPeriodEnd);

    const isActive = subscription.status === "ACTIVE" ||
      subscription.status === "TRIALING" ||
      (subscription.status === "CANCELED" && !finalIsExpired);

    // Check if real payment was made (should have Stripe subscription ID)
    // Admin-granted subscriptions may not have stripeSubscriptionId
    const hasRealPayment = !!subscription.stripeSubscriptionId;

    // All non-FREE plans should be paid
    const isPaidPlan = subscription.plan !== "FREE";

    // Admin-granted subscription check
    // If status ACTIVE, plan not FREE, and no stripeSubscriptionId, it was granted by admin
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
    return NextResponse.json(
      { error: error.message || "Failed to check subscription" },
      { status: 401 }
    );
  }
}
