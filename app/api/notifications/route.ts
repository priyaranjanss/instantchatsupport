import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/middleware";
import { jsonError, routeError } from "@/lib/api-route";

// Get notifications for user
export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth(request);
    const { searchParams } = new URL(request.url);
    const unreadOnly = searchParams.get("unreadOnly") === "true";

    const where: any = {
      userId: user.userId,
    };

    if (unreadOnly) {
      where.isRead = false;
    }

    const notifications = await prisma.notification.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 50, // Last 50 notifications
    });

    return NextResponse.json(notifications);
  } catch (error) {
    return routeError("Get notifications error:", error, "Failed to fetch notifications");
  }
}

// Mark notification as read
export async function PATCH(request: NextRequest) {
  try {
    const user = await requireAuth(request);
    const { notificationId, markAllAsRead } = await request.json();

    if (markAllAsRead) {
      // Mark all notifications as read
      await prisma.notification.updateMany({
        where: {
          userId: user.userId,
          isRead: false,
        },
        data: {
          isRead: true,
        },
      });

      return NextResponse.json({ success: true });
    }

    if (!notificationId) {
      return jsonError("Notification ID is required", 400);
    }

    // Mark single notification as read
    const notification = await prisma.notification.findUnique({
      where: { id: notificationId },
    });

    if (!notification) {
      return jsonError("Notification not found", 404);
    }

    if (notification.userId !== user.userId) {
      return jsonError("Unauthorized action", 403);
    }

    await prisma.notification.update({
      where: { id: notificationId },
      data: { isRead: true },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return routeError("Update notification error:", error, "Failed to update notification");
  }
}

// Delete notification
export async function DELETE(request: NextRequest) {
  try {
    const user = await requireAuth(request);
    const { searchParams } = new URL(request.url);
    const notificationId = searchParams.get("id");

    if (!notificationId) {
      return jsonError("Notification ID is required", 400);
    }

    const notification = await prisma.notification.findUnique({
      where: { id: notificationId },
    });

    if (!notification) {
      return jsonError("Notification not found", 404);
    }

    if (notification.userId !== user.userId) {
      return jsonError("Unauthorized action", 403);
    }

    await prisma.notification.delete({
      where: { id: notificationId },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return routeError("Delete notification error:", error, "Failed to delete notification");
  }
}
