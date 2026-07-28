import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/middleware";
import { jsonError, routeError } from "@/lib/api-route";

function replaceVariables(text: string, user: any, siteName: string = "LaconAI"): string {
  const now = new Date();

  return text
    .replace(/\{\{userName\}\}/g, user?.name || user?.email || "User")
    .replace(/\{\{userEmail\}\}/g, user?.email || "")
    .replace(/\{\{date\}\}/g, now.toLocaleDateString())
    .replace(/\{\{time\}\}/g, now.toLocaleTimeString())
    .replace(/\{\{siteName\}\}/g, siteName);
}

export async function POST(request: NextRequest) {
  try {
    try {
      await requireSuperAdmin(request);
    } catch (authError) {
      return routeError("Auth error:", authError, "Authentication failed");
    }

    const body = await request.json();
    const { userIds, title, message } = body;

    if (!title || !message) {
      return jsonError("Title and message are required", 400);
    }

    if (!userIds || !Array.isArray(userIds) || userIds.length === 0) {
      return jsonError("At least one user must be selected", 400);
    }

    if (!prisma || !prisma.user || !prisma.notification) {
      console.error("Prisma client or required models not available");
      return jsonError("Database connection error", 500);
    }

    const [users, siteSettings] = await Promise.all([
      prisma.user.findMany({
        where: { id: { in: userIds } },
        select: { id: true, name: true, email: true },
      }),
      prisma.siteSettings.findFirst({ orderBy: { createdAt: 'asc' } }),
    ]);

    if (users.length === 0) {
      return jsonError("No valid users found", 400);
    }

    const siteName = siteSettings?.siteName || "LaconAI";

    const notifications = await Promise.all(
      users.map((user) =>
        prisma.notification.create({
          data: {
            userId: user.id,
            type: "NEW_MESSAGE",
            title: replaceVariables(title, user, siteName),
            message: replaceVariables(message, user, siteName),
          },
        })
      )
    );

    return NextResponse.json({
      success: true,
      count: notifications.length,
      message: `Notification sent to ${notifications.length} user(s)`,
    });
  } catch (error: any) {
    console.error("Error sending notification:", error);
    console.error("Error stack:", error.stack);
    return NextResponse.json(
      { error: error.message || "Failed to send notification", details: process.env.NODE_ENV === "development" ? error.stack : undefined },
      { status: error.message === "Unauthorized" || error.message === "Forbidden" ? 403 : 500 }
    );
  }
}
