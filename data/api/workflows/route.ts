import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// GET /api/workflows - List workflows
export async function GET(req: NextRequest) {
    try {
        const token = req.headers.get("authorization")?.split(" ")[1];
        if (!token) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const user = await verifyToken(token);
        if (!user) {
            return NextResponse.json({ error: "Invalid token" }, { status: 401 });
        }

        const { searchParams } = new URL(req.url);
        const chatbotId = searchParams.get("chatbotId");

        const workflows = await prisma.workflow.findMany({
            where: {
                userId: user.userId,
                ...(chatbotId && { chatbotId }),
            },
            include: {
                chatbot: {
                    select: {
                        id: true,
                        name: true,
                    },
                },
                _count: {
                    select: {
                        executions: true,
                    },
                },
            },
            orderBy: {
                createdAt: "desc",
            },
        });

        return NextResponse.json(workflows);
    } catch (error: any) {
        console.error("Error fetching workflows:", error);
        return NextResponse.json(
            { error: "Failed to fetch workflows" },
            { status: 500 }
        );
    }
}

// POST /api/workflows - Create workflow
export async function POST(req: NextRequest) {
    try {
        const token = req.headers.get("authorization")?.split(" ")[1];
        if (!token) {
            return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
        }

        const user = await verifyToken(token);
        if (!user) {
            return NextResponse.json({ error: "Invalid token" }, { status: 401 });
        }

        const body = await req.json();
        const { name, description, chatbotId, nodes, edges, isActive } = body;

        // Validate chatbot ownership
        const chatbot = await prisma.chatbot.findFirst({
            where: {
                id: chatbotId,
                userId: user.userId,
            },
        });

        if (!chatbot) {
            return NextResponse.json(
                { error: "Chatbot not found or unauthorized" },
                { status: 404 }
            );
        }

        const workflow = await prisma.workflow.create({
            data: {
                userId: user.userId,
                chatbotId,
                name,
                description,
                nodes: nodes || [],
                edges: edges || [],
                isActive: isActive !== undefined ? isActive : true,
            },
            include: {
                chatbot: {
                    select: {
                        id: true,
                        name: true,
                    },
                },
            },
        });

        return NextResponse.json(workflow, { status: 201 });
    } catch (error: any) {
        console.error("Error creating workflow:", error);
        return NextResponse.json(
            { error: "Failed to create workflow" },
            { status: 500 }
        );
    }
}
