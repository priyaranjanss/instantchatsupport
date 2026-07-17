import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(
    request: NextRequest,
    { params }: { params: Promise<{ ticketId: string }> }
) {
    try {
        const body = await request.json();
        const { email, name, content } = body;
        const { ticketId } = await params;

        if (!email || !name || !content) {
            return NextResponse.json(
                { error: "Email, name, and content are required" },
                { status: 400 }
            );
        }

        // Verify ticket ownership
        const ticket = await prisma.chatbotTicket.findFirst({
            where: {
                id: ticketId,
                email: email.toLowerCase(),
                name,
            },
        });

        if (!ticket) {
            return NextResponse.json(
                { error: "Ticket not found or access denied" },
                { status: 404 }
            );
        }

        const message = await prisma.chatbotTicketMessage.create({
            data: {
                ticketId,
                content,
                isSupport: false, // Customer message
            },
        });

        return NextResponse.json(message);
    } catch (error: any) {
        console.error("Error creating message:", error);
        return NextResponse.json(
            { error: error.message || "Failed to send message" },
            { status: 500 }
        );
    }
}
