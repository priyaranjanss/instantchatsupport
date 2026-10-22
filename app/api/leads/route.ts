import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkLeadLimit } from "@/lib/subscription";
import { bearerAuth, jsonError, routeError } from "@/lib/api-route";

const CHATBOT_SUMMARY = {
  select: { id: true, name: true, websiteUrl: true },
} as const;

// Get all leads for the authenticated user
export async function GET(request: NextRequest) {
  try {
    const user = await bearerAuth(request);
    if (user instanceof NextResponse) return user;

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const chatbotId = searchParams.get("chatbotId");
    const source = searchParams.get("source");
    const search = searchParams.get("search");

    const where: any = {
      userId: user.userId,
      ...(status && { status }),
      ...(chatbotId && { chatbotId }),
      ...(source && { source }),
      ...(search && {
        OR: [
          { name: { contains: search } },
          { email: { contains: search } },
          { company: { contains: search } },
          { phone: { contains: search } },
        ],
      }),
    };

    const leads = await prisma.lead.findMany({
      where,
      include: {
        chatbot: CHATBOT_SUMMARY,
        conversation: { select: { id: true, status: true, createdAt: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(leads);
  } catch (error) {
    return routeError("Get leads error:", error, "Failed to fetch leads");
  }
}

// Create a new lead
export async function POST(request: NextRequest) {
  try {
    const user = await bearerAuth(request);
    if (user instanceof NextResponse) return user;

    const body = await request.json();
    const { chatbotId, name } = body;

    if (!chatbotId || !name) {
      return jsonError("Chatbot ID and name are required", 400);
    }

    // Verify chatbot belongs to user
    const chatbot = await prisma.chatbot.findFirst({
      where: { id: chatbotId, userId: user.userId },
    });

    if (!chatbot) {
      return jsonError("Chatbot not found or unauthorized", 404);
    }

    const limitCheck = await checkLeadLimit(user.userId);

    if (!limitCheck.canCreate) {
      return NextResponse.json(
        {
          error: limitCheck.error || "You have reached your monthly lead limit",
          limitInfo: {
            currentCount: limitCheck.currentCount,
            maxAllowed: limitCheck.maxAllowed,
            plan: limitCheck.plan,
            resetDate: limitCheck.resetDate,
          },
        },
        { status: 403 }
      );
    }

    let conversationId: string | undefined;
    if (body.conversationId != null) {
      const conversation =
        typeof body.conversationId === "string"
          ? await prisma.conversation.findFirst({
              where: { id: body.conversationId, chatbotId },
              select: { id: true },
            })
          : null;
      if (!conversation) {
        return jsonError("Conversation not found for this chatbot", 404);
      }
      conversationId = conversation.id;
    }

    const lead = await prisma.lead.create({
      data: {
        userId: user.userId,
        chatbotId,
        conversationId,
        name,
        email: body.email,
        phone: body.phone,
        company: body.company,
        position: body.position,
        status: body.status || "NEW",
        source: body.source || "CHATBOT",
        value: body.value,
        probability: body.probability,
        notes: body.notes,
        keyInformation: body.keyInformation,
        interests: body.interests || [],
        tags: body.tags || [],
        lastContactedAt: body.lastContactedAt
          ? new Date(body.lastContactedAt)
          : null,
        expectedCloseDate: body.expectedCloseDate
          ? new Date(body.expectedCloseDate)
          : null,
      },
      include: { chatbot: CHATBOT_SUMMARY },
    });

    try {
      const { triggerWorkflows } = await import("@/lib/workflow/workflow-engine");
      await triggerWorkflows("lead.created", {
        chatbotId,
        userId: user.userId,
        lead,
      });
    } catch (error) {
      console.error("Error triggering workflows:", error);
    }

    return NextResponse.json(lead);
  } catch (error) {
    return routeError("Create lead error:", error, "Failed to create lead");
  }
}
