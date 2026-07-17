import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/middleware";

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

        if (!chatbot) {
            return NextResponse.json(
                { error: "Chatbot not found or unauthorized" },
                { status: 404 }
            );
        }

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
        console.error("Failed to fetch tickets:", error);
        return NextResponse.json(
            { error: "Internal server error" },
            { status: 500 }
        );
    }
}
