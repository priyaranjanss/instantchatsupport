import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

import { requireAuth } from "@/lib/middleware";
import { jsonError, routeError } from "@/lib/api-route";

export async function GET(
    req: Request,
    { params }: { params: Promise<{ id: string; ticketId: string }> }
) {
    try {
        const user = await requireAuth(req as any);
        const { ticketId, id: chatbotId } = await params;

        const ticket = await prisma.chatbotTicket.findFirst({
            where: { id: ticketId, chatbotId, chatbot: { userId: user.userId } },
            select: {
                id: true,
                subject: true,
                description: true,
                status: true,
                priority: true,
                name: true,
                email: true,
                department: true,
                createdAt: true,
                messages: {
                    orderBy: { createdAt: "asc" },
                    select: { id: true, content: true, isSupport: true, createdAt: true },
                },
            },
        });

        if (!ticket) return jsonError("Ticket not found or unauthorized", 404);

        return NextResponse.json(ticket);
    } catch (error) {
        return routeError("Failed to fetch ticket details:", error);
    }
}

export async function PATCH(
    req: Request,
    { params }: { params: Promise<{ id: string; ticketId: string }> }
) {
    try {
        const user = await requireAuth(req as any);
        const { ticketId } = await params;
        const body = await req.json();
        const { status, priority } = body;

        // Verify ownership
        const existingTicket = await prisma.chatbotTicket.findUnique({
            where: { id: ticketId },
            include: { chatbot: { select: { userId: true } } }
        });

        if (!existingTicket || existingTicket.chatbot.userId !== user.userId) {
            return jsonError("Unauthorized", 404);
        }

        const ticket = await prisma.chatbotTicket.update({
            where: { id: ticketId },
            data: {
                ...(status && { status }),
                ...(priority && { priority }),
            },
        });

        return NextResponse.json(ticket);
    } catch (error) {
        return routeError("Failed to update ticket:", error);
    }
}
