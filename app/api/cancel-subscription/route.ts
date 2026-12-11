import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/middleware";
import { prisma } from "@/lib/prisma";
import { jsonError, routeError } from "@/lib/api-route";
import { getSubscriptionState } from "@/lib/subscription-access";
import { previewRefund, refundUnusedTime } from "@/lib/refunds.server";
import { formatRupees } from "@/lib/refund-math";
import { sendCancellationEmail } from "@/lib/email";

/** What cancelling now would refund, for the confirm dialog. */
export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth(request);
    const subscription = await prisma.subscription.findUnique({ where: { userId: user.userId } });
    const refundPaise = await previewRefund(user.userId);
    return NextResponse.json({
      refundPaise,
      refundText: formatRupees(refundPaise),
      currentPeriodEnd: subscription?.currentPeriodEnd ?? null,
      canCancel: !!subscription && subscription.plan !== "FREE" && subscription.status !== "CANCELED",
    });
  } catch (error) {
    return routeError("Cancel preview error:", error, "Failed to load cancellation details");
  }
}

/**
 * One-click cancel.
 * - mode "refund_now" (default): the plan ends now and the unused days of every
 *   payment go back to the card or UPI account they came from.
 * - mode "period_end": the plan runs to the end of the paid period, no refund.
 * There is no auto-renew, so nothing is charged after either.
 */
export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth(request);
    const body = await request.json().catch(() => ({}));
    const mode = body?.mode === "period_end" ? "period_end" : "refund_now";

    const subscription = await prisma.subscription.findUnique({
      where: { userId: user.userId },
    });

    if (!subscription) {
      return jsonError("No active subscription found", 404);
    }

    if (subscription.plan === "FREE") {
      return jsonError("Free plan cannot be canceled", 400);
    }

    if (subscription.status === "CANCELED" && mode === "period_end") {
      return NextResponse.json({
        success: true,
        alreadyCanceled: true,
        subscription: getSubscriptionState(subscription),
      });
    }

    const now = new Date();
    const refund = mode === "refund_now" ? await refundUnusedTime(user.userId, now) : null;

    const updatedSubscription = await prisma.subscription.update({
      where: { id: subscription.id },
      data:
        mode === "refund_now"
          ? { status: "CANCELED", currentPeriodEnd: now }
          : { status: "CANCELED" },
    });

    const account = await prisma.user.findUnique({ where: { id: user.userId }, select: { email: true, name: true } });

    if (refund && refund.failedPaise > 0) {
      // Money owed and not yet sent: the platform team must see it.
      const admins = await prisma.user.findMany({ where: { role: "SUPER_ADMIN" }, select: { id: true } });
      await prisma.notification
        .createMany({
          data: admins.map((admin) => ({
            userId: admin.id,
            type: "USAGE_ALERT" as const,
            title: "Refund needs a retry",
            message: `${formatRupees(refund.failedPaise)} for ${account?.email || user.userId} could not be refunded automatically. Retry it from Super admin > Refunds.`,
          })),
        })
        .catch(() => null);
    }

    if (account?.email) {
      await sendCancellationEmail({
        to: account.email,
        name: account.name,
        accessUntil: updatedSubscription.currentPeriodEnd,
        refundedPaise: refund?.refundedPaise ?? 0,
        pendingPaise: refund?.failedPaise ?? 0,
        creditNotes: (refund?.lines ?? []).map((line) => line.creditNoteNumber).filter((n): n is string => !!n),
      }).catch(() => null);
    }

    return NextResponse.json({
      success: true,
      mode,
      accessUntil: updatedSubscription.currentPeriodEnd,
      refundedPaise: refund?.refundedPaise ?? 0,
      pendingRefundPaise: refund?.failedPaise ?? 0,
      refundText: refund ? formatRupees(refund.refundedPaise + refund.failedPaise) : null,
      subscription: getSubscriptionState(updatedSubscription),
    });
  } catch (error: any) {
    console.error("Cancel subscription error:", error);
    return routeError("Failed to cancel subscription:", error, "Failed to cancel subscription");
  }
}
