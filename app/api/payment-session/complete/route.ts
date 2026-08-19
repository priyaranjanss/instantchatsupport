import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/middleware";
import { prisma } from "@/lib/prisma";
import { demoWriteForbiddenResponse, isDemoEmail } from "@/lib/demo-credentials";
import { jsonError, routeError } from "@/lib/api-route";

/**
 * PATCH /api/payment-session/complete
 * Marks a payment session as COMPLETED after successful payment.
 * Body: { token: string }
 */
export async function PATCH(request: NextRequest) {
  try {
    const user = await requireAuth(request);

    if (isDemoEmail(user.email)) {
      return NextResponse.json(demoWriteForbiddenResponse(), { status: 403 });
    }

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

    await prisma.paymentSession.update({
      where: { id: session.id },
      data: { status: "COMPLETED" },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return routeError("Session complete error:", error, "Failed to complete session");
  }
}
