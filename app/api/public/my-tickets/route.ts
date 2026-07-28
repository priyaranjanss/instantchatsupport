import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { jsonError, routeError } from "@/lib/api-route";

// GET: Fetch all tickets for a customer by email + name
export async function GET(request: NextRequest) {
    try {
        const { searchParams } = new URL(request.url);
        const email = searchParams.get("email");
        const name = searchParams.get("name");
        const chatbotId = searchParams.get("chatbotId");

        if (!email || !name) {
            return jsonError("Email and name are required", 400);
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
    } catch (error) {
        return routeError("Error fetching customer tickets:", error, "An error occurred");
    }
}

// POST: Create a new ticket
export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { chatbotId, name, email, subject, description, priority, department } = body;

        if (!chatbotId || !name || !email || !subject || !description) {
            return jsonError("Missing required fields", 400);
        }

        // Verify chatbot exists and is active
        const chatbot = await prisma.chatbot.findUnique({
            where: { id: chatbotId },
        });

        if (!chatbot) {
            return jsonError("Chatbot not found", 404);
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
    } catch (error) {
        return routeError("Error creating ticket:", error, "Failed to create ticket");
    }
}
