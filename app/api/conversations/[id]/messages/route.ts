import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleOptions, handleCors, handleCorsWithChatbot, handleOptionsWithChatbot } from "@/lib/cors";
import { bearerAuth, jsonError } from "@/lib/api-route";
import { validateWidgetRequestWithResponse } from "@/lib/widget-security";
import { getVisitorToken, secretsMatch } from "@/lib/access-secret";
import { getTokenFromRequest } from "@/lib/auth-cookie";
import { checkMessageLimit } from "@/lib/subscription";
import { rateLimited } from "@/lib/rate-limit";
import { canonicalUploadUrl, signUploadUrl } from "@/lib/upload-sign";

const MAX_CONTENT_LENGTH = 5000;

/** CORS-wraps a response with the conversation's chatbot origin, falling back to wildcard. */
async function corsForConversation(
  response: NextResponse,
  request: NextRequest,
  id: string
) {
  try {
    const conversation = await prisma.conversation.findUnique({
      where: { id: id },
      select: { chatbotId: true },
    });
    if (conversation) {
      return handleCorsWithChatbot(response, request, conversation.chatbotId);
    }
  } catch { }
  return handleCors(response);
}

/** Swaps the canonical file reference for a fresh signed URL before sending to clients. */
function withSignedFile<T extends { fileUrl: string | null }>(message: T) {
  return {
    ...message,
    fileUrl: message.fileUrl ? signUploadUrl(message.fileUrl) ?? message.fileUrl : message.fileUrl,
  };
}

// OPTIONS handler for CORS
export async function OPTIONS(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const conversation = await prisma.conversation.findUnique({
      where: { id: id },
      select: { chatbotId: true },
    });
    if (conversation) {
      return handleOptionsWithChatbot(request, conversation.chatbotId);
    }
    return handleOptions();
  } catch {
    return handleOptions();
  }
}

// Get messages for conversation
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    // Check if conversation exists
    const conversation = await prisma.conversation.findUnique({
      where: { id: id },
      include: { chatbot: true },
    });

    if (!conversation) {
      return corsForConversation(jsonError("Conversation not found", 404), request, id);
    }

    const chatbotId = conversation.chatbotId;

    // Check authorization - if a cookie session exists, treat as dashboard request
    const token = getTokenFromRequest(request);

    if (token) {
      // Admin/dashboard request - check user ownership
      const user = await bearerAuth(request);
      if (user instanceof NextResponse) {
        return handleCorsWithChatbot(user, request, chatbotId);
      }

      if (conversation.chatbot.userId !== user.userId) {
        return handleCorsWithChatbot(jsonError("Forbidden", 403), request, chatbotId);
      }
    } else {
      const { response: securityResponse } = await validateWidgetRequestWithResponse(
        request,
        chatbotId
      );

      if (securityResponse) {
        return securityResponse;
      }

      if (!conversation.chatbot.isActive) {
        return handleCorsWithChatbot(jsonError("Chatbot is not active", 403), request, chatbotId);
      }

      if (!secretsMatch(getVisitorToken(request), conversation.visitorTokenHash)) {
        return handleCorsWithChatbot(jsonError("Forbidden", 403), request, chatbotId);
      }
    }

    const messages = await prisma.message.findMany({
      where: { conversationId: id },
      orderBy: { createdAt: "asc" },
    });

    // Include conversation status in response for widget to detect closed conversations
    const response = NextResponse.json({
      messages: messages.map(withSignedFile),
      conversation: {
        id: conversation.id,
        status: conversation.status,
        rating: conversation.rating,
      }
    });
    return handleCorsWithChatbot(response, request, chatbotId);
  } catch (error) {
    console.error("Get messages error:", error);
    return corsForConversation(jsonError("Messages could not be loaded", 500), request, id);
  }
}

// Send message
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const body = await request.json().catch(() => ({}));
    const { sender, preview } = body;
    const content = typeof body.content === "string" ? body.content : "";
    // Accept plain or signed upload URLs, persist only the canonical /uploads/<file> form
    const rawFileUrl =
      typeof body.fileUrl === "string" && body.fileUrl ? body.fileUrl : null;
    const fileUrl = rawFileUrl ? canonicalUploadUrl(rawFileUrl) : null;
    const fileName =
      typeof body.fileName === "string" ? body.fileName.slice(0, 255) : null;
    const fileType =
      typeof body.fileType === "string" ? body.fileType.slice(0, 100) : null;
    const fileSize =
      typeof body.fileSize === "number" && Number.isFinite(body.fileSize)
        ? Math.max(0, Math.floor(body.fileSize))
        : null;

    if (preview === true || id.startsWith("preview-")) {
      return corsForConversation(
        NextResponse.json({
          id: `preview-msg-${Date.now()}`,
          conversationId: id,
          content: content.slice(0, MAX_CONTENT_LENGTH),
          sender: sender === "AGENT" ? "AGENT" : "USER",
          fileUrl: null,
          fileName: null,
          preview: true,
          createdAt: new Date().toISOString(),
        }),
        request,
        id
      );
    }

    const limited = await rateLimited(request, `msg:${id}`, 30, 60_000);
    if (limited) return corsForConversation(limited, request, id);

    if (content.length > MAX_CONTENT_LENGTH) {
      return corsForConversation(
        jsonError(`Message must be at most ${MAX_CONTENT_LENGTH} characters`, 400),
        request,
        id
      );
    }

    if (rawFileUrl && !fileUrl) {
      return corsForConversation(jsonError("Invalid file URL", 400), request, id);
    }

    // Check authentication for AGENT messages (admin messages require auth)
    // Get conversation
    const conversation = await prisma.conversation.findUnique({
      where: { id: id },
      include: { chatbot: true },
    });

    if (!conversation) {
      return corsForConversation(jsonError("Conversation not found", 404), request, id);
    }

    const chatbotId = conversation.chatbotId;

    if (sender === "AGENT") {
      // Authentication required for AGENT messages
      if (!getTokenFromRequest(request)) {
        return handleCorsWithChatbot(
          jsonError("Unauthorized - Agent messages require authentication", 401),
          request,
          chatbotId
        );
      }

      const user = await bearerAuth(request);
      if (user instanceof NextResponse) {
        return handleCorsWithChatbot(user, request, chatbotId);
      }

      if (conversation.chatbot.userId !== user.userId) {
        return handleCorsWithChatbot(jsonError("Forbidden", 403), request, chatbotId);
      }
    } else {
      const { response: securityResponse } = await validateWidgetRequestWithResponse(
        request,
        chatbotId
      );

      if (securityResponse) {
        return securityResponse;
      }

      if (!secretsMatch(getVisitorToken(request), conversation.visitorTokenHash)) {
        return handleCorsWithChatbot(jsonError("Forbidden", 403), request, chatbotId);
      }

      if (sender === "BOT") {
        return handleCorsWithChatbot(
          jsonError("Bot messages cannot be created from the widget", 403),
          request,
          chatbotId
        );
      }
    }

    if (!sender) {
      return handleCorsWithChatbot(jsonError("Sender is required", 400), request, chatbotId);
    }

    // Content is optional if file is provided
    if (!content && !fileUrl) {
      return handleCorsWithChatbot(
        jsonError("Message content or file is required", 400),
        request,
        chatbotId
      );
    }

    // Validate sender
    const validSenders = ["USER", "BOT", "AGENT"];
    if (!validSenders.includes(sender)) {
      return handleCorsWithChatbot(jsonError("Invalid sender type", 400), request, chatbotId);
    }

    // Prevent duplicate messages (double-submits, retries, save/poll races):
    // an identical message from the same sender within the last 10 seconds
    // returns the existing record instead of creating a new one
    const existingMessage = await prisma.message.findFirst({
      where: {
        conversationId: id,
        sender,
        content,
        createdAt: { gte: new Date(Date.now() - 10000) },
        ...(fileUrl ? { fileUrl } : {}),
      },
      orderBy: { createdAt: "desc" },
    });

    if (existingMessage) {
      console.log("Duplicate message prevented, returning existing:", existingMessage.id);
      const response = NextResponse.json(withSignedFile(existingMessage));
      return handleCorsWithChatbot(response, request, id);
    }

    const messageLimit = await checkMessageLimit(id, conversation.chatbot.userId);
    if (!messageLimit.canSend) {
      return handleCorsWithChatbot(
        jsonError(messageLimit.error || "Message limit reached for this conversation", 403),
        request,
        id
      );
    }

    const message = await prisma.message.create({
      data: {
        conversationId: id,
        content,
        sender,
        fileUrl,
        fileName,
        fileType,
        fileSize,
      },
    });

    // Update conversation's updatedAt
    await prisma.conversation.update({
      where: { id: id },
      data: { updatedAt: new Date() },
    });

    const response = NextResponse.json(withSignedFile(message));
    return handleCorsWithChatbot(response, request, chatbotId);
  } catch (error) {
    console.error("Send message error:", error);
    return corsForConversation(jsonError("Failed to send message", 500), request, id);
  }
}
