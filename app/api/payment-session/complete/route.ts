import { NextRequest } from "next/server";
import { requireAuth } from "@/lib/middleware";
import { prisma } from "@/lib/prisma";
import { jsonError, routeError } from "@/lib/api-route";

/**
 * Legacy endpoint kept for compatibility. Paid sessions must be completed by
 * `/api/razorpay/verify-payment`, which verifies the Razorpay signature and
 * updates both the session and subscription atomically from the app's point
 * of view.
 */
export async function PATCH(request: NextRequest) {
  try {
    const user = await requireAuth(request);

    const { token } = await request.json();

    if (!token) {
      return jsonError("Session token is required", 400);
    }

    const session = await prisma.paymentSession.findUnique({
      where: { token },
    });

    if (!session) {
      return jsonError("Session not found", 404);
    }

    if (session.userId !== user.userId) {
      return jsonError("Session does not belong to this user", 403);
    }

    if (session.status !== "ACTIVE") {
      return jsonError("Session is not active", 400);
    }

    return jsonError(
      "Payment sessions are completed only after verified Razorpay payment. Use /api/razorpay/verify-payment.",
      409
    );
  } catch (error) {
    return routeError("Session complete error:", error, "Failed to complete session");
  }
}
