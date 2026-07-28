import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { jsonError, routeError } from "@/lib/api-route";

export async function POST(
    request: NextRequest,
    { params }: { params: Promise<{ ticketId: string }> }
) {
    try {
        const body = await request.json();
        const { email, name, content } = body;
        const { ticketId } = await params;

        if (!email || !name || !content) {
            return jsonError("Email, name, and content are required", 400);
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
            return jsonError("Ticket not found or access denied", 404);
        }

        const message = await prisma.chatbotTicketMessage.create({
            data: {
                ticketId,
                content,
                isSupport: false, // Customer message
            },
        });

        return NextResponse.json(message);
    } catch (error) {
        return routeError("Error creating message:", error, "Failed to send message");
    }
}
