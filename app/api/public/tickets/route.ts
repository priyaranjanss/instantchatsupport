import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
    try {
        const body = await req.json();
        const { chatbotId, name, email, subject, description } = body;

        if (!chatbotId || !name || !email || !subject || !description) {
            return NextResponse.json(
                { error: "Missing required fields" },
                { status: 400 }
            );
        }

        // Verify chatbot exists
        const chatbot = await prisma.chatbot.findUnique({
            where: { id: chatbotId },
        });

        if (!chatbot) {
            return NextResponse.json(
                { error: "Chatbot not found" },
                { status: 404 }
            );
        }

        // Create ticket
        const ticket = await prisma.chatbotTicket.create({
            data: {
                chatbotId,
                name,
                email,
                subject,
                description,
                status: "OPEN",
                priority: "MEDIUM",
            },
        });

        return NextResponse.json(ticket);
    } catch (error) {
        console.error("Failed to create ticket:", error);
        return NextResponse.json(
            { error: "Internal server error" },
            { status: 500 }
        );
    }
}

export async function GET(req: Request) {
    try {
        const { searchParams } = new URL(req.url);
        const chatbotId = searchParams.get("chatbotId");

        if (!chatbotId) {
            return NextResponse.json(
                { error: "Chatbot ID required" },
                { status: 400 }
            );
        }

        const chatbot = await prisma.chatbot.findUnique({
            where: { id: chatbotId },
            select: { name: true, isActive: true },
        });

        if (!chatbot || !chatbot.isActive) {
            return NextResponse.json(
                { error: "Chatbot not found or inactive" },
                { status: 404 }
            );
        }

        return NextResponse.json(chatbot);
    } catch (error) {
        console.error("Failed to fetch chatbot info:", error);
        return NextResponse.json(
            { error: "Internal server error" },
            { status: 500 }
        );
    }
}
