import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/middleware";
import { jsonError, routeError } from "@/lib/api-route";

export async function GET(
    req: Request,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const user = await requireAuth(req as any);
        const { id: chatbotId } = await params;
        const { searchParams } = new URL(req.url);
        const status = searchParams.get("status");

        // Verify chatbot ownership
        const chatbot = await prisma.chatbot.findFirst({
            where: {
                id: chatbotId,
                userId: user.userId
            }
        });

        if (!chatbot) return jsonError("Chatbot not found or unauthorized", 404);

        const where: any = { chatbotId };
        if (status && status !== "ALL") {
            where.status = status;
        }

        const tickets = await prisma.chatbotTicket.findMany({
            where,
            orderBy: { createdAt: "desc" },
            include: {
                _count: {
                    select: { messages: true },
                },
            },
        });

        return NextResponse.json(tickets);
    } catch (error) {
        return routeError("Failed to fetch tickets:", error);
    }
}
