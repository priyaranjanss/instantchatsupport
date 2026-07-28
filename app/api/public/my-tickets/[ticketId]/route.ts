import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { jsonError, routeError } from "@/lib/api-route";

export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ ticketId: string }> }
) {
    try {
        const { searchParams } = new URL(request.url);
        const email = searchParams.get("email");
        const name = searchParams.get("name");
        const { ticketId } = await params;

        if (!email || !name) {
            return jsonError("Email and name are required", 400);
        }

        const ticket = await prisma.chatbotTicket.findFirst({
            where: {
                id: ticketId,
                email: email.toLowerCase(),
                name,
            },
            include: {
                chatbot: {
                    select: {
                        name: true,
                        id: true,
                    },
                },
                messages: {
                    orderBy: { createdAt: "asc" },
                },
            },
        });

        if (!ticket) {
            return jsonError("Ticket not found or access denied", 404);
        }

        return NextResponse.json(ticket);
    } catch (error) {
        return routeError("Error fetching ticket:", error, "An error occurred");
    }
}
