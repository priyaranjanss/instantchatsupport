import { prisma } from "@/lib/prisma";
import { checkMessageLimit } from "@/lib/subscription";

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

        const conversation = await prisma.conversation.findUnique({
            where: { id: convId },
            include: { chatbot: true },
        });

        if (conversation) {
            const msgLimit = await checkMessageLimit(convId, conversation.chatbot.userId);
            if (!msgLimit.canSend) {
                return { success: false, error: msgLimit.error || "Message limit reached for this conversation" };
            }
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
