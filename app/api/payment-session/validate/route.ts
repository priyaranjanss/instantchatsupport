import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/middleware";
import { prisma } from "@/lib/prisma";
import { jsonError, routeError } from "@/lib/api-route";

/**
 * GET /api/payment-session/validate?token=xxx
 * Validates a payment session token.
 * Returns the session plan/price if valid and active.
 * Auto-expires sessions older than 10 minutes.
 */
export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth(request);
    const token = request.nextUrl.searchParams.get("token");

    if (!token) {
      return jsonError("Session token is required", 400);
    }

    const session = await prisma.paymentSession.findUnique({
      where: { token },
    });

    if (!session) {
      return jsonError("Invalid session. Please select a plan and try again.", 404);
    }

    // Ensure this session belongs to the authenticated user
    if (session.userId !== user.userId) {
      return jsonError("Session does not belong to this user", 403);
    }

    // Check if already completed
    if (session.status === "COMPLETED") {
      return NextResponse.json(
        { error: "This payment session has already been used", expired: true, reason: "completed" },
        { status: 410 }
      );
    }

    // Check if expired
    const now = new Date();
    if (session.status === "EXPIRED" || now > session.expiresAt) {
      // Auto-mark as expired if past time
      if (session.status === "ACTIVE") {
        await prisma.paymentSession.update({
          where: { id: session.id },
          data: { status: "EXPIRED" },
        });
      }
      return NextResponse.json(
        { error: "Session has expired. Please select a plan again.", expired: true, reason: "expired" },
        { status: 410 }
      );
    }

    // Session is valid and active
    const remainingSeconds = Math.floor((session.expiresAt.getTime() - now.getTime()) / 1000);

    return NextResponse.json({
      valid: true,
      plan: session.plan,
      price: session.price,
      expiresAt: session.expiresAt.toISOString(),
      remainingSeconds,
    });
  } catch (error) {
    return routeError("Session validate error:", error, "Failed to validate session");
  }
}
