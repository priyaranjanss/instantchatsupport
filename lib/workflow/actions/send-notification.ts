import { prisma } from "@/lib/prisma";
import { NotificationType } from "@prisma/client";

export async function sendNotification(
    config: Record<string, any>,
    triggerData: any,
    workflow: any
): Promise<any> {
    const { title, message, type } = config;

    // Carry the record through so the bell item opens it instead of a generic list.
    const leadId: string | undefined = triggerData?.lead?.id || triggerData?.leadId || undefined;
    const conversationId: string | undefined =
        triggerData?.conversation?.id || triggerData?.conversationId || triggerData?.lead?.conversationId || undefined;

    try {
        await prisma.notification.create({
            data: {
                userId: workflow.userId,
                type: (type as NotificationType) || "NEW_MESSAGE",
                title: title || "Workflow Notification",
                message: message || "A workflow has been triggered",
                isRead: false,
                ...(leadId ? { leadId } : {}),
                ...(conversationId ? { conversationId } : {}),
            },
        });

        return { success: true, message: "Notification sent" };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
}
