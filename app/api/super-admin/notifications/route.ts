import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/middleware";

// Helper function to replace variables in text
function replaceVariables(text: string, user: any, siteName: string = "LaconAI"): string {
  const now = new Date();
  
  return text
    .replace(/\{\{userName\}\}/g, user?.name || user?.email || "User")
    .replace(/\{\{userEmail\}\}/g, user?.email || "")
    .replace(/\{\{date\}\}/g, now.toLocaleDateString())
    .replace(/\{\{time\}\}/g, now.toLocaleTimeString())
    .replace(/\{\{siteName\}\}/g, siteName);
}

// Send notification to users
export async function POST(request: NextRequest) {
  try {
    // Check authentication first
    let user;
    try {
      user = await requireSuperAdmin(request);
    } catch (authError: any) {
      console.error("Auth error:", authError);
      return NextResponse.json(
        { error: authError.message || "Authentication failed" },
        { status: authError.message === "Unauthorized" ? 401 : 403 }
      );
    }

    const body = await request.json();
    const { userIds, title, message } = body;

    console.log("Notification request:", { userIdsCount: userIds?.length, hasTitle: !!title, hasMessage: !!message });

    if (!title || !message) {
      return NextResponse.json(
        { error: "Title and message are required" },
        { status: 400 }
      );
    }

    if (!userIds || !Array.isArray(userIds) || userIds.length === 0) {
      return NextResponse.json(
        { error: "At least one user must be selected" },
        { status: 400 }
      );
    }

    // Ensure prisma is properly initialized
    if (!prisma || !prisma.user || !prisma.notification) {
      console.error("Prisma client or required models not available");
      return NextResponse.json(
        { error: "Database connection error" },
        { status: 500 }
      );
    }

    // Get all users and site settings
    const [users, siteSettings] = await Promise.all([
      prisma.user.findMany({
        where: { id: { in: userIds } },
        select: {
          id: true,
          name: true,
          email: true,
        },
      }),
      prisma.siteSettings.findFirst({
        orderBy: { createdAt: 'asc' }
      }),
    ]);

    console.log("Found users:", users.length, "out of", userIds.length);

    if (users.length === 0) {
      return NextResponse.json(
        { error: "No valid users found" },
        { status: 400 }
      );
    }

    const siteName = siteSettings?.siteName || "LaconAI";

    // Create notifications for selected users with variable replacement
    const notifications = await Promise.all(
      users.map((user) => {
        const processedTitle = replaceVariables(title, user, siteName);
        const processedMessage = replaceVariables(message, user, siteName);

        return prisma.notification.create({
          data: {
            userId: user.id,
            type: "NEW_MESSAGE",
            title: processedTitle,
            message: processedMessage,
          },
        });
      })
    );

    console.log("Notifications created:", notifications.length);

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

