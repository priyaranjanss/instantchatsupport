import { prisma } from "@/lib/prisma";

export async function createLead(
    config: Record<string, any>,
    triggerData: any,
    workflow: any
): Promise<any> {
    const { email, phone, name, source } = config;

    try {
        const lead = await prisma.lead.create({
            data: {
                chatbotId: workflow.chatbotId,
                userId: workflow.userId,
                email: email || triggerData.data.email,
                phone: phone || triggerData.data.phone,
                name: name || triggerData.data.name || "Unknown",
                source: source || "workflow",
                status: "NEW",
            },
        });

        return { success: true, leadId: lead.id };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
}
