import { prisma } from "@/lib/prisma";
import { NotificationType } from "@prisma/client";

export async function sendNotification(
    config: Record<string, any>,
    triggerData: any,
    workflow: any
): Promise<any> {
    const { title, message, type } = config;

    try {
        await prisma.notification.create({
            data: {
                userId: workflow.userId,
                type: (type as NotificationType) || "NEW_MESSAGE",
                title: title || "Workflow Notification",
                message: message || "A workflow has been triggered",
                isRead: false,
            },
        });

        return { success: true, message: "Notification sent" };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
}
