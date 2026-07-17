import { prisma } from "@/lib/prisma";

export async function sendMessage(
    config: Record<string, any>,
    triggerData: any,
    workflow: any
): Promise<any> {
    const { message, conversationId } = config;

    try {
        const convId = conversationId || triggerData.data.conversationId;

        if (!convId) {
            return { success: false, error: "No conversation ID provided" };
        }

        await prisma.message.create({
            data: {
                conversationId: convId,
                content: message || "Automated message",
                sender: "BOT",
            },
        });

        return { success: true, message: "Message sent to conversation" };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
}
