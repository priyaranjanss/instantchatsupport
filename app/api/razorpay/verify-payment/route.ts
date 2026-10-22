import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/middleware";
import { jsonError, routeError } from "@/lib/api-route";
import { getSubscriptionState } from "@/lib/subscription-access";
import { applyVerifiedPayment, hmacMatches, PaymentError } from "@/lib/payments";
import { isTransactionNotSupported } from "@/lib/mongo-capability";

export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth(request);

    const body = await request.json();
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = body ?? {};

    if (
      typeof razorpay_order_id !== "string" ||
      typeof razorpay_payment_id !== "string" ||
      typeof razorpay_signature !== "string" ||
      !razorpay_order_id ||
      !razorpay_payment_id
    ) {
      return jsonError("Missing payment verification fields", 400);
    }

    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keySecret) {
      return jsonError("Payments are not configured", 500);
    }

    if (!hmacMatches(`${razorpay_order_id}|${razorpay_payment_id}`, razorpay_signature, keySecret)) {
      return jsonError("Payment verification failed. Invalid signature.", 400);
    }

    const result = await applyVerifiedPayment({
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      userId: user.userId,
    });

    return NextResponse.json({
      success: true,
      plan: result.plan,
      subscription: getSubscriptionState(result.subscription),
    });
  } catch (error: any) {
    if (error instanceof PaymentError) {
      return jsonError(error.message, error.status);
    }
    if (isTransactionNotSupported(error)) {
      console.error("[Razorpay verify] MongoDB replica set required for transactions:", error);
      return jsonError(
        "Payment could not be finalized due to a database configuration issue. The charge is safe — contact support with your payment ID.",
        500
      );
    }
    return routeError("Razorpay verify payment error:", error, "Payment verification failed");
  }
}
