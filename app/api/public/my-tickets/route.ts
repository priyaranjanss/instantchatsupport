import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET: Fetch all tickets for a customer by email + name
export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);
        const email = searchParams.get("email");
        const name = searchParams.get("name");
        const chatbotId = searchParams.get("chatbotId");

        if (!email || !name) {
            return NextResponse.json(
                { error: "Email and name are required" },
                { status: 400 }
            );
        }

        const whereClause: any = {
            email: email.toLowerCase(),
            name,
        };

        if (chatbotId) {
            whereClause.chatbotId = chatbotId;
        }

        const tickets = await prisma.chatbotTicket.findMany({
            where: whereClause,
            include: {
                chatbot: {
                    select: {
                        name: true,
                        id: true,
                    },
                },
                _count: {
                    select: { messages: true },
                },
            },
            orderBy: { createdAt: "desc" },
        });

        return NextResponse.json(tickets);
    } catch (error: any) {
        console.error("Error fetching customer tickets:", error);
        return NextResponse.json(
            { error: error.message || "An error occurred" },
            { status: 500 }
        );
    }
}

// POST: Create a new ticket
export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { chatbotId, name, email, subject, description, priority, department } = body;

        if (!chatbotId || !name || !email || !subject || !description) {
            return NextResponse.json(
                { error: "Missing required fields" },
                { status: 400 }
            );
        }

        // Verify chatbot exists and is active
        const chatbot = await prisma.chatbot.findUnique({
            where: { id: chatbotId },
        });

        if (!chatbot) {
            return NextResponse.json(
                { error: "Chatbot not found" },
                { status: 404 }
            );
        }

        const ticket = await prisma.chatbotTicket.create({
            data: {
                chatbotId,
                name,
                email: email.toLowerCase(),
                subject,
                description,
                status: "OPEN",
                priority: priority || "MEDIUM",
                // department: department || null, // Temporarily disabled due to Prisma cache issue
            },
            include: {
                chatbot: {
                    select: {
                        name: true,
                    },
                },
            },
        });

        return NextResponse.json(ticket);
    } catch (error: any) {
        console.error("Error creating ticket:", error);
        return NextResponse.json(
            { error: error.message || "Failed to create ticket" },
            { status: 500 }
        );
    }
}
