import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/middleware";
import { routeError } from "@/lib/api-route";

// Get unread notification count
export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth(request);

    const count = await prisma.notification.count({
      where: {
        userId: user.userId,
        isRead: false,
      },
    });

    return NextResponse.json({ count });
  } catch (error) {
    return routeError(
      "Get notification count error:",
      error,
      "Failed to get notification count"
    );
  }
}
