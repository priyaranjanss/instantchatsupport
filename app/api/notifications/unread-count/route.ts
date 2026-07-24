import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/middleware";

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
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to get notification count" },
      { status: error.message === "Unauthorized" ? 401 : 500 }
    );
  }
}













