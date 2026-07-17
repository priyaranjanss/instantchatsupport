import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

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
            return NextResponse.json(
                { error: "Email and name are required" },
                { status: 400 }
            );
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
            return NextResponse.json(
                { error: "Ticket not found or access denied" },
                { status: 404 }
            );
        }

        return NextResponse.json(ticket);
    } catch (error: any) {
        console.error("Error fetching ticket:", error);
        return NextResponse.json(
            { error: error.message || "An error occurred" },
            { status: 500 }
        );
    }
}
