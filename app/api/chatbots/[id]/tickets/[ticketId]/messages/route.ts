import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/middleware";
import { sendTicketReplyEmail } from "@/lib/email";

export async function POST(
    req: Request,
    { params }: { params: Promise<{ id: string; ticketId: string }> }
) {
    try {
        const user = await requireAuth(req as any);
        const { ticketId, id: chatbotId } = await params;
        const body = await req.json();
        const { content, isSupport } = body;

        if (!content) {
            return NextResponse.json(
                { error: "Content is required" },
                { status: 400 }
            );
        }

        // Verify ownership
        const existingTicket = await prisma.chatbotTicket.findUnique({
            where: { id: ticketId },
            include: { chatbot: { select: { userId: true } } }
        });

        if (!existingTicket || existingTicket.chatbot.userId !== user.userId) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 404 });
        }

        const message = await prisma.chatbotTicketMessage.create({
            data: {
                ticketId,
                content,
                isSupport: isSupport || false,
            },
        });

        // Update updated at
        await prisma.chatbotTicket.update({
            where: { id: ticketId },
            data: { updatedAt: new Date() }
        });

        if (isSupport && existingTicket.email) {
            try {
                await sendTicketReplyEmail(
                    existingTicket.email,
                    existingTicket.name,
                    ticketId,
                    content,
                    chatbotId
                );
            } catch (emailError) {
                console.error("Failed to send ticket reply email:", emailError);
            }
        }

        return NextResponse.json(message);
    } catch (error) {
        console.error("Failed to create message:", error);
        return NextResponse.json(
            { error: "Internal server error" },
            { status: 500 }
        );
    }
}
