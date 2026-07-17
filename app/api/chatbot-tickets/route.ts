import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/middleware";

export async function GET(request: NextRequest) {
    try {
        const user = await requireAuth(request);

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
    } catch (error: any) {
        console.error("Error fetching tickets:", error);
        return NextResponse.json(
            { error: error.message || "An error occurred" },
            { status: error.message === "Unauthorized" ? 401 : 500 }
        );
    }
}
