import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/middleware";
import { routeError } from "@/lib/api-route";

export async function GET(request: NextRequest) {
    try {
        const user = await requireAuth(request);
        const id = request.nextUrl.searchParams.get("id");
        if (id) {
            const ticket = await prisma.chatbotTicket.findFirst({
                where: { id, chatbot: { userId: user.userId } },
                select: { id: true, chatbotId: true },
            });
            if (!ticket) return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
            return NextResponse.json(ticket);
        }

        const tickets = await prisma.chatbotTicket.findMany({
            where: {
                chatbot: {
                    userId: user.userId
                }
            },
            include: {
                chatbot: {
                    select: {
                        name: true,
                        id: true
                    }
                },
                _count: {
                    select: { messages: true },
                },
            },
            orderBy: { createdAt: "desc" },
        });

        return NextResponse.json(tickets);
    } catch (error) {
        return routeError("Error fetching tickets:", error, "An error occurred");
    }
}
