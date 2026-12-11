import { after, NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleOptions, handleCors, handleCorsWithChatbot, handleCorsWithKnownChatbot, handleOptionsWithChatbot } from "@/lib/cors";
import { bearerAuth, jsonError } from "@/lib/api-route";
import { validateWidgetRequestWithResponse } from "@/lib/widget-security";
import { getVisitorToken, hasConversationCredential, secretsMatch } from "@/lib/access-secret";
import { getTokenFromRequest } from "@/lib/auth-cookie";
import { checkConversationLimit, checkMessageLimit } from "@/lib/subscription";
import { alertIfThresholdCrossed } from "@/lib/usage-alerts";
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
    if (!hasConversationCredential(request)) {
      return jsonError("Unauthorized", 401);
    }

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
    let isDashboard = false;

    if (token) {
      // Admin/dashboard request - check user ownership
      const user = await bearerAuth(request);
      if (user instanceof NextResponse) {
        return handleCorsWithKnownChatbot(user, request, conversation.chatbot);
      }

      if (conversation.chatbot.userId !== user.userId) {
        return handleCorsWithKnownChatbot(jsonError("Forbidden", 403), request, conversation.chatbot);
      }
      isDashboard = true;
    } else {
      const { response: securityResponse } = await validateWidgetRequestWithResponse(
        request,
        chatbotId,
        conversation.chatbot
      );

      if (securityResponse) {
        return securityResponse;
      }

      if (!conversation.chatbot.isActive) {
        return handleCorsWithKnownChatbot(jsonError("Chatbot is not active", 403), request, conversation.chatbot);
      }

      if (!secretsMatch(getVisitorToken(request), conversation.visitorTokenHash)) {
        return handleCorsWithKnownChatbot(jsonError("Forbidden", 403), request, conversation.chatbot);
      }
    }

    // Cursor mode: the widget polls for messages newer than the last one it
    // applied, so a tick costs an id list instead of the whole transcript.
    // Dashboard callers keep the full-list response (no params).
    const afterParam = request.nextUrl.searchParams.get("after");
    const limitParam = request.nextUrl.searchParams.get("limit");
    const cursorMode = Boolean(afterParam) || Boolean(limitParam);

    let after: Date | null = null;
    if (afterParam) {
      after = new Date(afterParam);
      if (Number.isNaN(after.getTime())) {
        return corsForConversation(jsonError("Invalid cursor", 400), request, id);
      }
    }

    const take = Math.min(Math.max(parseInt(limitParam ?? "50", 10) || 50, 1), 200);
    const CURSOR_PAGE = 200;

    let messages;
    let hasMore = false;
    if (after) {
      // gte, not gt: two messages can share a millisecond, and the widget
      // dedupes by id, so re-sending the boundary message is cheaper than
      // skipping one forever.
      const page = await prisma.message.findMany({
        where: { conversationId: id, createdAt: { gte: after } },
        orderBy: { createdAt: "asc" },
        take: CURSOR_PAGE + 1,
      });
      hasMore = page.length > CURSOR_PAGE;
      messages = hasMore ? page.slice(0, CURSOR_PAGE) : page;
    } else if (cursorMode && !isDashboard) {
      // Tail load: newest `take` messages, returned oldest-first
      const tail = await prisma.message.findMany({
        where: { conversationId: id },
        orderBy: { createdAt: "desc" },
        take: take + 1,
      });
      hasMore = tail.length > take;
      messages = tail.slice(0, take).reverse();
    } else {
      messages = await prisma.message.findMany({
        where: { conversationId: id },
        orderBy: { createdAt: "asc" },
      });
    }

    const last = messages[messages.length - 1];

    // Include conversation status in response for widget to detect closed conversations
    const response = NextResponse.json({
      messages: messages.map(withSignedFile),
      conversation: {
        id: conversation.id,
        status: conversation.status,
        rating: conversation.rating,
        aiEnabled: conversation.aiEnabled,
        // A person has picked the chat up: the widget hides "Talk to a person".
        humanJoined: Boolean(conversation.assignedAgentId),
      },
      ...(cursorMode
        ? {
            nextCursor: last
              ? last.createdAt.toISOString()
              : after
                ? after.toISOString()
                : null,
            hasMore,
          }
        : {}),
    });
    return handleCorsWithKnownChatbot(response, request, conversation.chatbot);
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

    // The throttle and the conversation lookup are independent, and this is the
    // hottest write in the product, so they share one round trip window.
    const [limited, conversation] = await Promise.all([
      rateLimited(request, `msg:${id}`, 30, 60_000),
      prisma.conversation.findUnique({
        where: { id: id },
        include: { chatbot: true },
      }),
    ]);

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

    if (!conversation) {
      return corsForConversation(jsonError("Conversation not found", 404), request, id);
    }

    const chatbotId = conversation.chatbotId;
    let agentUserId: string | null = null;

    if (sender === "AGENT") {
      // Authentication required for AGENT messages
      if (!getTokenFromRequest(request)) {
        return handleCorsWithKnownChatbot(
          jsonError("Unauthorized - Agent messages require authentication", 401),
          request,
          conversation.chatbot
        );
      }

      const user = await bearerAuth(request);
      if (user instanceof NextResponse) {
        return handleCorsWithKnownChatbot(user, request, conversation.chatbot);
      }

      if (conversation.chatbot.userId !== user.userId) {
        return handleCorsWithKnownChatbot(jsonError("Forbidden", 403), request, conversation.chatbot);
      }
      agentUserId = user.userId;
    } else {
      const { response: securityResponse } = await validateWidgetRequestWithResponse(
        request,
        chatbotId,
        conversation.chatbot
      );

      if (securityResponse) {
        return securityResponse;
      }

      if (!secretsMatch(getVisitorToken(request), conversation.visitorTokenHash)) {
        return handleCorsWithKnownChatbot(jsonError("Forbidden", 403), request, conversation.chatbot);
      }

      if (sender === "BOT") {
        return handleCorsWithKnownChatbot(
          jsonError("Bot messages cannot be created from the widget", 403),
          request,
          conversation.chatbot
        );
      }
    }

    if (!sender) {
      return handleCorsWithKnownChatbot(jsonError("Sender is required", 400), request, conversation.chatbot);
    }

    // Content is optional if file is provided
    if (!content && !fileUrl) {
      return handleCorsWithKnownChatbot(
        jsonError("Message content or file is required", 400),
        request,
        conversation.chatbot
      );
    }

    // Validate sender
    const validSenders = ["USER", "BOT", "AGENT"];
    if (!validSenders.includes(sender)) {
      return handleCorsWithKnownChatbot(jsonError("Invalid sender type", 400), request, conversation.chatbot);
    }

    // Prevent duplicate messages (double-submits, retries, save/poll races):
    // an identical message from the same sender within the last 10 seconds
    // returns the existing record instead of creating a new one
    const [existingMessage, messageLimit] = await Promise.all([
      prisma.message.findFirst({
        where: {
          conversationId: id,
          sender,
          content,
          createdAt: { gte: new Date(Date.now() - 10000) },
          ...(fileUrl ? { fileUrl } : {}),
        },
        orderBy: { createdAt: "desc" },
      }),
      checkMessageLimit(id, conversation.chatbot.userId, conversation),
    ]);

    if (existingMessage) {
      console.log("Duplicate message prevented, returning existing:", existingMessage.id);
      const response = NextResponse.json(withSignedFile(existingMessage));
      return handleCorsWithKnownChatbot(response, request, conversation.chatbot);
    }

    // The plan's messages-per-chat cap never blocks the owner's own replies, and it
    // never silences a visitor: their message is kept, and the AI chat route hands
    // the chat to a person and tells the visitor so (lib/handoff.ts).
    // Only a chat far past the cap (twice it) is refused, to stop a flood.
    const isVisitor = sender === "USER";
    const overMessageLimit = isVisitor && !messageLimit.canSend;
    if (
      overMessageLimit &&
      (messageLimit.maxAllowed <= 0 || messageLimit.currentCount >= messageLimit.maxAllowed * 2)
    ) {
      return handleCorsWithKnownChatbot(
        jsonError("This chat is waiting for a person. Please wait for a reply.", 429),
        request,
        conversation.chatbot
      );
    }

    const [message] = await Promise.all([
      prisma.message.create({
        data: {
          conversationId: id,
          content,
          sender,
          fileUrl,
          fileName,
          fileType,
          fileSize,
        },
      }),
      // Keep the conversation's updatedAt in step with its transcript
      prisma.conversation.update({
        where: { id: id },
        data: { updatedAt: new Date() },
      }),
    ]);

    if (sender === "AGENT" && (conversation.handoffAt || !conversation.assignedAgentId)) {
      // A person answered: stop ringing their phone for this chat, and mark the
      // chat as theirs so the visitor sees that a person has joined.
      await prisma.conversation
        .update({
          where: { id },
          data: {
            handoffAt: null,
            ...(!conversation.assignedAgentId && agentUserId ? { assignedAgentId: agentUserId } : {}),
          },
        })
        .catch(() => null);
    }

    if (isVisitor) {
      if (!conversation.firstVisitorMessageAt) {
        // First visitor message: from now on this chat counts toward the monthly limit.
        const marked = await prisma.conversation
          .updateMany({
            where: { id, firstVisitorMessageAt: null },
            data: { firstVisitorMessageAt: message.createdAt },
          })
          .catch(() => ({ count: 0 }));
        if (marked.count === 1) {
          const ownerId = conversation.chatbot.userId;
          after(async () => {
            const usage = await checkConversationLimit(ownerId).catch(() => null);
            if (usage && usage.maxAllowed > 0) {
              await alertIfThresholdCrossed(ownerId, "conversations", usage.currentCount - 1, usage.currentCount, usage.maxAllowed);
            }
          });
        }
      }
    }

    const response = NextResponse.json(withSignedFile(message));
    return handleCorsWithKnownChatbot(response, request, conversation.chatbot);
  } catch (error) {
    console.error("Send message error:", error);
    return corsForConversation(jsonError("Failed to send message", 500), request, id);
  }
}
