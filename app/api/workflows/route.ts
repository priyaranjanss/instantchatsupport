import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/middleware";
import { jsonError, routeError } from "@/lib/api-route";

export async function GET(req: NextRequest) {
  try {
    const user = await requireAuth(req);
    const chatbotId = new URL(req.url).searchParams.get("chatbotId");

    const workflows = await prisma.workflow.findMany({
      where: {
        userId: user.userId,
        ...(chatbotId && { chatbotId }),
      },
      include: {
        chatbot: { select: { id: true, name: true } },
        _count: { select: { executions: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(workflows);
  } catch (error) {
    return routeError("Error fetching workflows:", error, "Failed to fetch workflows");
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth(req);
    const { name, description, chatbotId, nodes, edges, isActive } = await req.json();

    const chatbot = await prisma.chatbot.findFirst({
      where: { id: chatbotId, userId: user.userId },
    });

    if (!chatbot) {
      return jsonError("Chatbot not found or unauthorized", 404);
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
        chatbot: { select: { id: true, name: true } },
      },
    });

    return NextResponse.json(workflow, { status: 201 });
  } catch (error) {
    return routeError("Error creating workflow:", error, "Failed to create workflow");
  }
}
