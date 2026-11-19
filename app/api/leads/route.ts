import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkLeadLimit } from "@/lib/subscription";
import { bearerAuth, jsonError, routeError } from "@/lib/api-route";
import { readJsonObject, INVALID_BODY_MESSAGE } from "@/lib/request-body";
import { parseLeadInput } from "@/lib/lead-input";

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

    const body = await readJsonObject(request);
    if (!body) return jsonError(INVALID_BODY_MESSAGE, 400);
    const { chatbotId } = body;

    if (typeof chatbotId !== "string" || !chatbotId) {
      return jsonError("Chatbot ID and name are required", 400);
    }

    const parsed = parseLeadInput(body, false);
    if (parsed.error !== undefined) return jsonError(parsed.error, 400);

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
        ...(parsed.data as { name: string }),
        status: (parsed.data.status as "NEW") ?? "NEW",
        source: (parsed.data.source as "CHATBOT") ?? "CHATBOT",
        interests: (parsed.data.interests as string[]) ?? [],
        tags: (parsed.data.tags as string[]) ?? [],
        lastContactedAt: (parsed.data.lastContactedAt as Date) ?? null,
        expectedCloseDate: (parsed.data.expectedCloseDate as Date) ?? null,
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
