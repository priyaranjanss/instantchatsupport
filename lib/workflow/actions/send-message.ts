import { prisma } from "@/lib/prisma";
import { checkMessageLimit } from "@/lib/subscription";

export async function sendMessage(
    config: Record<string, any>,
    triggerData: any,
    workflow: any
): Promise<any> {
    const { message, conversationId } = config;

    try {
        const convId = conversationId || triggerData?.data?.conversationId;

        if (!convId || typeof convId !== "string") {
            return { success: false, error: "No conversation ID provided" };
        }

        const conversation = await prisma.conversation.findUnique({
            where: { id: convId },
            select: { id: true, chatbot: { select: { userId: true } } },
        });

        if (!conversation || conversation.chatbot.userId !== workflow.userId) {
            return { success: false, error: "Conversation not found" };
        }

        const msgLimit = await checkMessageLimit(convId, conversation.chatbot.userId);
        if (!msgLimit.canSend) {
            return { success: false, error: msgLimit.error || "Message limit reached for this conversation" };
        }

        await prisma.message.create({
            data: {
                conversationId: convId,
                content: String(message || "Automated message").slice(0, 5000),
                sender: "BOT",
                // A workflow's fixed text is not an AI answer, so it never counts.
                billable: false,
            },
        });

        return { success: true, message: "Message sent to conversation" };
    } catch (error: any) {
        console.error("Workflow send_message failed:", error);
        return { success: false, error: "Failed to send message" };
    }
}
