import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/middleware";
import { handleOptions, handleCors, handleCorsWithChatbot, handleOptionsWithChatbot } from "@/lib/cors";
import { checkConversationLimit } from "@/lib/subscription";
import { triggerWorkflows } from "@/lib/workflow/workflow-engine";

// Force dynamic rendering to prevent Server Action errors
export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

// OPTIONS handler for CORS
export async function OPTIONS(request: NextRequest) {
  // Try to get chatbotId from query param or body for preflight
  let chatbotId = request.nextUrl.searchParams.get('chatbotId');

  // Try to get chatbotId from body (if present)
  if (!chatbotId) {
    try {
      const body = await request.clone().json().catch(() => ({}));
      chatbotId = body.chatbotId;
    } catch {
      // Continue if body cannot be read
    }
  }

  if (chatbotId) {
    return handleOptionsWithChatbot(request, chatbotId);
  }

  return handleOptions();
}

// Get conversations for user's chatbots
export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth(request);
    const { searchParams } = new URL(request.url);
    const chatbotId = searchParams.get("chatbotId");

    const where: any = {
      chatbot: {
        userId: user.userId,
      },
    };

    if (chatbotId) {
      where.chatbotId = chatbotId;
    }

    const conversations = await prisma.conversation.findMany({
      where,
      include: {
        chatbot: {
          select: {
            id: true,
            name: true,
            websiteUrl: true,
          },
        },
        messages: {
          orderBy: { createdAt: "asc" },
          take: 1,
        },
        _count: {
          select: { messages: true },
        },
      },
      orderBy: { updatedAt: "desc" },
    });

    return NextResponse.json(conversations);
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "An error occurred" },
      { status: error.message === "Unauthorized" ? 401 : 500 }
    );
  }
}

// Create new conversation (for widget)
export async function POST(request: NextRequest) {
  try {
    const { chatbotId, visitorName, visitorEmail, visitorIp } = await request.json();

    if (!chatbotId) {
      const response = NextResponse.json(
        { error: "Chatbot ID is required" },
        { status: 400 }
      );
      return handleCors(response, request); // Chatbot ID yok, wildcard CORS
    }

    // Widget security check
    const { validateWidgetRequestWithResponse } = await import("@/lib/widget-security");
    const { response: securityResponse, chatbot } = await validateWidgetRequestWithResponse(
      request,
      chatbotId
    );

    if (securityResponse) {
      return securityResponse; // Security error
    }

    if (!chatbot) {
      const response = NextResponse.json(
        { error: "Chatbot not found" },
        { status: 404 }
      );
      return handleCorsWithChatbot(response, request, chatbotId);
    }

    // Check conversation limit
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
      return handleCorsWithChatbot(response, request, chatbotId);
    }

    // Always create a new conversation
    // Users can have multiple support conversations
    const conversation = await prisma.conversation.create({
      data: {
        chatbotId,
        visitorName,
        visitorEmail,
        visitorIp,
      },
    });

    // Trigger workflow asynchronously
    triggerWorkflows("conversation.started", {
      conversationId: conversation.id,
      chatbotId: conversation.chatbotId,
      visitorName: conversation.visitorName,
      visitorEmail: conversation.visitorEmail,
    }).catch(console.error);


    const response = NextResponse.json(conversation);
    return handleCorsWithChatbot(response, request, chatbotId);
  } catch (error: any) {
    const { chatbotId } = await request.json().catch(() => ({ chatbotId: null }));
    const response = NextResponse.json(
      { error: error.message || "Conversation could not be created" },
      { status: 500 }
    );
    if (chatbotId) {
      return handleCorsWithChatbot(response, request, chatbotId);
    }
    return handleCors(response);
  }
}

