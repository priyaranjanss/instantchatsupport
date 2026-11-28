import { NextRequest, NextResponse } from "next/server";
import { jsonError } from "@/lib/api-route";
import { applyVerifiedPayment, hmacMatches, PaymentError } from "@/lib/payments";

const HANDLED_EVENTS = new Set(["payment.authorized", "payment.captured", "order.paid"]);

export async function POST(request: NextRequest) {
  // Reject unsigned requests first, so a forged call never learns whether the secret is configured.
  const signature = request.headers.get("x-razorpay-signature");
  if (!signature) {
    return jsonError("Invalid signature", 400);
  }

  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) {
    // Nothing can be verified without the secret, so no payload is trusted.
    console.error("[Razorpay webhook] RAZORPAY_WEBHOOK_SECRET is not set; rejecting signed request");
    return jsonError("Invalid signature", 401);
  }

  const raw = await request.text();
  if (!hmacMatches(raw, signature, secret)) {
    return jsonError("Invalid signature", 400);
  }

  let event: any;
  try {
    event = JSON.parse(raw);
  } catch {
    return jsonError("Invalid payload", 400);
  }

  if (!HANDLED_EVENTS.has(event?.event)) {
    return NextResponse.json({ received: true, ignored: true });
  }

  const entity = event.payload?.payment?.entity;
  const paymentId = entity?.id;
  const orderId = entity?.order_id || event.payload?.order?.entity?.id;
  if (typeof paymentId !== "string" || typeof orderId !== "string") {
    return NextResponse.json({ received: true, ignored: true });
  }

  try {
    await applyVerifiedPayment({ orderId, paymentId });
    return NextResponse.json({ received: true });
  } catch (error) {
    if (error instanceof PaymentError && error.status < 500) {
      // Not ours or not payable; acknowledging stops pointless retries.
      console.warn(`[Razorpay webhook] ${event.event} ${paymentId}: ${error.message}`);
      return NextResponse.json({ received: true, ignored: true });
    }
    console.error("[Razorpay webhook] Processing failed:", error);
    return jsonError("Webhook processing failed", 500);
  }
}
