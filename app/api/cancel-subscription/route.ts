import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/middleware";
import { prisma } from "@/lib/prisma";
import { routeError } from "@/lib/api-route";

export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth(request);

    const subscription = await prisma.subscription.findUnique({
      where: { userId: user.userId },
    });

    if (!subscription) {
      return NextResponse.json(
        { error: "No active subscription found" },
        { status: 404 }
      );
    }

    if (subscription.plan === "FREE") {
      return NextResponse.json(
        { error: "Free plan cannot be canceled" },
        { status: 400 }
      );
    }

    // Set status to CANCELED — access continues until period end
    await prisma.subscription.update({
      where: { id: subscription.id },
      data: { status: "CANCELED" },
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Cancel subscription error:", error);
    return routeError("Failed to cancel subscription:", error, "Failed to cancel subscription");
  }
}
