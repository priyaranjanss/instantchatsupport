import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/middleware";
import { prisma } from "@/lib/prisma";
import {
  demoWriteForbiddenResponse,
  isDemoEmail,
} from "@/lib/demo-credentials";
import { refreshDemoAccess } from "@/lib/demo-sync";

export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth(request);

    if (isDemoEmail(user.email)) {
      await refreshDemoAccess(user.userId, user.email);
      return NextResponse.json(demoWriteForbiddenResponse(), { status: 403 });
    }

    const { plan } = await request.json();

    if (!plan) {
      return NextResponse.json(
        { error: "Plan is required" },
        { status: 400 }
      );
    }

    // Check if subscription exists
    let subscription = await prisma.subscription.findUnique({
      where: { userId: user.userId },
    });

    if (subscription) {
      // Update existing subscription
      subscription = await prisma.subscription.update({
        where: { userId: user.userId },
        data: {
          plan,
          status: "TRIALING",
        },
      });
    } else {
      // Create new subscription
      subscription = await prisma.subscription.create({
        data: {
          userId: user.userId,
          plan,
          status: "TRIALING",
        },
      });
    }

    return NextResponse.json(subscription);
  } catch (error: any) {
    console.error("Update subscription error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to update subscription" },
      { status: 500 }
    );
  }
}
























