import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

import { requireAuth } from "@/lib/middleware";

export async function GET(
    req: Request,
    { params }: { params: Promise<{ id: string; ticketId: string }> }
) {
    try {
        const user = await requireAuth(req as any);
        const { ticketId, id: chatbotId } = await params;

        const ticket = await prisma.chatbotTicket.findUnique({
            where: { id: ticketId },
            include: {
                messages: {
                    orderBy: { createdAt: "asc" },
                },
                chatbot: {
                    select: { userId: true }
                }
            },
        });

        if (!ticket || ticket.chatbot.userId !== user.userId) {
            return NextResponse.json({ error: "Ticket not found or unauthorized" }, { status: 404 });
        }

        return NextResponse.json(ticket);
    } catch (error) {
        console.error("Failed to fetch ticket details:", error);
        return NextResponse.json(
            { error: "Internal server error" },
            { status: 500 }
        );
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
            return NextResponse.json({ error: "Unauthorized" }, { status: 404 });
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
        console.error("Failed to update ticket:", error);
        return NextResponse.json(
            { error: "Internal server error" },
            { status: 500 }
        );
    }
}
