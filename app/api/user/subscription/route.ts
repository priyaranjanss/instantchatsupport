import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/middleware";
import { routeError } from "@/lib/api-route";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth(request);

    const subscription = await prisma.subscription.findUnique({
      where: { userId: user.userId },
    });

    if (!subscription) {
      return NextResponse.json(null);
    }

    return NextResponse.json(subscription);
  } catch (error) {
    return routeError("Subscription fetch error:", error, "Failed to fetch subscription");
  }
}
