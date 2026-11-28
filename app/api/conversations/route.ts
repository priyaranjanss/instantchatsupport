import { NextRequest, NextResponse, after } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/middleware";
import { handleOptions, handleCors, handleCorsWithChatbot, handleCorsWithKnownChatbot, handleOptionsWithChatbot } from "@/lib/cors";
import { checkConversationLimit, checkLeadLimit } from "@/lib/subscription";
import { triggerWorkflows } from "@/lib/workflow/workflow-engine";
import { jsonError, routeError } from "@/lib/api-route";
import { createAccessSecret, hashAccessSecret } from "@/lib/access-secret";
import { clientIp, rateLimited } from "@/lib/rate-limit";
import { validateWidgetRequestWithResponse } from "@/lib/widget-security";
import { listInbox } from "@/lib/inbox-query.server";

const optionalText = (value: unknown, max: number) =>
  typeof value === "string" && value.trim() ? value.trim().slice(0, max) : null;

// Force dynamic rendering to prevent Server Action errors
export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function OPTIONS(request: NextRequest) {
  // Preflight has no auth, so the allowed origin has to come from the chatbot
  // referenced in the query string or the body.
  let chatbotId = request.nextUrl.searchParams.get('chatbotId');
  if (!chatbotId) {
    const body = await request.clone().json().catch(() => ({}));
    chatbotId = body?.chatbotId ?? null;
  }
  return chatbotId ? handleOptionsWithChatbot(request, chatbotId) : handleOptions();
}

// Get conversations for user's chatbots
export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth(request);
    const searchParams = new URL(request.url).searchParams;

    // Paged inbox listing (filters, search and counts run in the database).
    if (searchParams.get("view") === "inbox") {
      return NextResponse.json(await listInbox(user.userId, searchParams));
    }

    // Home widgets: counts and a short recent list, not every conversation and its messages.
    if (searchParams.get("view") === "home") {
      const owned = { chatbot: { userId: user.userId } };
      const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      const trendSince = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);
      const [open, total, week, resolved, recent, trend] = await Promise.all([
        prisma.conversation.count({ where: { ...owned, status: { in: ["OPEN", "IN_PROGRESS", "WAITING_FOR_HUMAN"] } } }),
        prisma.conversation.count({ where: owned }),
        prisma.conversation.count({ where: { ...owned, createdAt: { gte: weekAgo } } }),
        prisma.conversation.count({ where: { ...owned, status: { in: ["RESOLVED", "CLOSED"] } } }),
        prisma.conversation.findMany({
          where: owned,
          orderBy: { updatedAt: "desc" },
          take: 5,
          select: {
            id: true,
            visitorName: true,
            visitorEmail: true,
            status: true,
            isResolved: true,
            createdAt: true,
            updatedAt: true,
            chatbot: { select: { id: true, name: true } },
          },
        }),
        prisma.conversation.findMany({
          where: { ...owned, createdAt: { gte: trendSince } },
          select: { createdAt: true },
        }),
      ]);
      return NextResponse.json({ open, total, week, resolved, recent, trend });
    }

    const chatbotId = searchParams.get("chatbotId");

    const where: any = { chatbot: { userId: user.userId } };
    if (chatbotId) {
      where.chatbotId = chatbotId;
    }

    const conversations = await prisma.conversation.findMany({
      where,
      include: {
        chatbot: { select: { id: true, name: true, websiteUrl: true } },
        messages: { orderBy: { createdAt: "asc" }, take: 1 },
        _count: { select: { messages: true } },
      },
      orderBy: { updatedAt: "desc" },
    });

    return NextResponse.json(conversations);
  } catch (error) {
    return routeError("Get conversations error:", error, "An error occurred");
  }
}

// Create new conversation (for widget) - public, no session required
export async function POST(request: NextRequest) {
  let chatbotId: string | null = null;
  try {
    const body = await request.json().catch(() => ({}));
    chatbotId = typeof body.chatbotId === "string" && body.chatbotId ? body.chatbotId : null;
    const preview = body.preview;
    const visitorName = optionalText(body.visitorName, 100);
    const visitorEmail = optionalText(body.visitorEmail, 254);
    const visitorIp = clientIp(request);

    if (!chatbotId) {
      // No chatbot to resolve an origin from, so fall back to wildcard CORS
      return handleCors(jsonError("Chatbot ID is required", 400), request);
    }

    if (preview === true) {
      return handleCorsWithChatbot(
        NextResponse.json({
          id: `preview-${Date.now()}`,
          chatbotId,
          visitorName: visitorName || null,
          visitorEmail: visitorEmail || null,
          preview: true,
        }),
        request,
        chatbotId
      );
    }

    // Neither check needs the other, and each is a round trip to the database.
    const [limited, security] = await Promise.all([
      rateLimited(request, "conversation:create", 20, 60 * 60_000),
      validateWidgetRequestWithResponse(request, chatbotId),
    ]);
    const { response: securityResponse, chatbot } = security;

    if (limited) {
      return chatbot
        ? handleCorsWithKnownChatbot(limited, request, chatbot)
        : handleCorsWithChatbot(limited, request, chatbotId);
    }
    if (securityResponse) {
      return securityResponse; // Security error
    }

    if (!chatbot) {
      return handleCorsWithChatbot(jsonError("Chatbot not found", 404), request, chatbotId);
    }

    const limitCheck = await checkConversationLimit(chatbot.userId);

    if (!limitCheck.canCreate) {
      const response = NextResponse.json(
        {
          error: limitCheck.error || "You have reached your monthly conversation limit",
          limitInfo: {
            currentCount: limitCheck.currentCount,
            maxAllowed: limitCheck.maxAllowed,
            plan: limitCheck.plan,
            resetDate: limitCheck.resetDate,
          }
        },
        { status: 403 }
      );
      return handleCorsWithKnownChatbot(response, request, chatbot);
    }

    // Always create a new conversation
    // Users can have multiple support conversations
    const visitorToken = createAccessSecret();
    // The greeting is stored as the first bot message so it survives a refresh and shows in
    // history and the inbox. Built exactly as the widget builds it, so the widget's local
    // bubble is matched to this row instead of appearing twice.
    const greeting = chatbot.welcomeMessage?.trim() || "Hello! How can I help you?";
    const welcomeText = visitorName ? `Hello ${visitorName}! ${greeting}` : greeting;
    const conversation = await prisma.conversation.create({
      data: {
        chatbotId,
        visitorName,
        visitorEmail,
        visitorIp,
        visitorTokenHash: hashAccessSecret(visitorToken),
        messages: { create: { content: welcomeText, sender: "BOT" } },
      },
    });

    // Everything below is bookkeeping for the chatbot owner. It must not sit on
    // the visitor's critical path, so it runs after the response is sent.
    after(async () => {
      triggerWorkflows("conversation.started", {
        conversationId: conversation.id,
        chatbotId: conversation.chatbotId,
        visitorName: conversation.visitorName,
        visitorEmail: conversation.visitorEmail,
      }).catch(console.error);

      if (!visitorName) return;

      try {
        const leadLimit = await checkLeadLimit(chatbot.userId);
        if (!leadLimit.canCreate) return;

        const lead = await prisma.lead.create({
          data: {
            userId: chatbot.userId,
            chatbotId: conversation.chatbotId,
            conversationId: conversation.id,
            name: visitorName,
            email: visitorEmail || null,
            status: "NEW",
            source: "CHATBOT",
            tags: ["widget", "pre-chat"],
          },
        });

        await prisma.notification.create({
          data: {
            userId: chatbot.userId,
            type: "NEW_LEAD",
            title: "New Lead Captured",
            message: `${lead.name} started a conversation on ${chatbot.name}`,
            leadId: lead.id,
            conversationId: conversation.id,
          },
        }).catch((err) => {
          console.error("Failed to create lead notification:", err);
        });

        triggerWorkflows("lead.created", {
          chatbotId,
          userId: chatbot.userId,
          lead,
        }).catch(console.error);
      } catch (leadError) {
        console.error("Failed to capture widget lead:", leadError);
      }
    });

    const { visitorTokenHash: _hash, ...safeConversation } = conversation;
    return handleCorsWithKnownChatbot(
      NextResponse.json({
        ...safeConversation,
        visitorToken,
        welcomeMessage: chatbot.welcomeMessage ?? null,
        // Exact text of the stored greeting (already personalised).
        welcomeText,
      }),
      request,
      chatbot
    );
  } catch (error) {
    console.error("Create conversation error:", error);
    const response = jsonError("Conversation could not be created", 500);
    if (chatbotId) {
      return handleCorsWithChatbot(response, request, chatbotId);
    }
    return handleCors(response);
  }
}
