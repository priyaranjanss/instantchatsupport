import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { bearerAuth, jsonError, routeError } from "@/lib/api-route";
import { getVisitorToken, hasConversationCredential, secretsMatch } from "@/lib/access-secret";
import { getTokenFromRequest } from "@/lib/auth-cookie";
import { validateWidgetRequestWithResponse } from "@/lib/widget-security";
import { handleCorsWithChatbot } from "@/lib/cors";
import { getAppUrl } from "@/lib/app-url";
import { signUploadUrl } from "@/lib/upload-sign";

/**
 * Authenticates the caller and loads the conversation with its chatbot,
 * returning the response to hand back when auth or ownership fails.
 */
async function loadOwnedConversation(request: NextRequest, id: string) {
  const user = await bearerAuth(request);
  if (user instanceof NextResponse) return user;

  const conversation = await prisma.conversation.findUnique({
    where: { id },
    include: { chatbot: true },
  });
  if (!conversation) return jsonError("Conversation not found", 404);
  if (conversation.chatbot.userId !== user.userId) return jsonError("Forbidden", 403);

  return { conversation, userId: user.userId };
}

// GET single conversation
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    if (!hasConversationCredential(request)) return jsonError("Unauthorized", 401);

    const conversation = await prisma.conversation.findUnique({
      where: { id },
      include: {
        chatbot: true,
        messages: { orderBy: { createdAt: "asc" } },
        _count: { select: { messages: true } },
      },
    });

    if (!conversation) return jsonError("Conversation not found", 404);

    const hasSession = !!getTokenFromRequest(request);
    if (hasSession) {
      const user = await bearerAuth(request);
      if (user instanceof NextResponse) return user;
      if (conversation.chatbot.userId !== user.userId) return jsonError("Forbidden", 403);
    } else {
      const { response: securityResponse } = await validateWidgetRequestWithResponse(
        request,
        conversation.chatbotId
      );
      if (securityResponse) return securityResponse;
      if (!secretsMatch(getVisitorToken(request), conversation.visitorTokenHash)) {
        return handleCorsWithChatbot(jsonError("Forbidden", 403), request, conversation.chatbotId);
      }
    }

    const { visitorTokenHash: _hash, ...safeConversation } = conversation;
    return NextResponse.json({
      ...safeConversation,
      messages: safeConversation.messages.map((m) =>
        m.fileUrl ? { ...m, fileUrl: signUploadUrl(m.fileUrl) ?? m.fileUrl } : m
      ),
      chatbot: {
        id: conversation.chatbot.id,
        name: conversation.chatbot.name,
        websiteUrl: conversation.chatbot.websiteUrl,
        userId: conversation.chatbot.userId,
        isActive: conversation.chatbot.isActive,
      },
    });
  } catch (error) {
    return routeError("Get conversation error:", error, "Failed to get conversation");
  }
}

// PATCH - Update conversation (toggle AI, etc)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const owned = await loadOwnedConversation(request, id);
    if (owned instanceof NextResponse) return owned;
    const { conversation, userId } = owned;

    const body = await request.json();
    const takeOver = body.takeOver === true;

    const nextStatus = takeOver
      ? "IN_PROGRESS"
      : body.status !== undefined
        ? body.status
        : conversation.status;
    const nextResolved =
      body.isResolved !== undefined
        ? body.isResolved
        : nextStatus === "RESOLVED" || nextStatus === "CLOSED"
          ? true
          : nextStatus === "OPEN" || nextStatus === "IN_PROGRESS" || nextStatus === "WAITING_FOR_HUMAN"
            ? false
            : conversation.isResolved;

    const updatedConversation = await prisma.conversation.update({
      where: { id },
      data: {
        aiEnabled: takeOver ? false : body.aiEnabled !== undefined ? body.aiEnabled : conversation.aiEnabled,
        isResolved: nextResolved,
        status: nextStatus,
        priority: body.priority !== undefined ? body.priority : conversation.priority,
        notes: body.notes !== undefined ? body.notes : conversation.notes,
        rating: body.rating !== undefined ? body.rating : conversation.rating,
        feedback: body.feedback !== undefined ? body.feedback : conversation.feedback,
        tags: body.tags !== undefined ? body.tags : conversation.tags,
        // Opening a chat only sends agentReadAt. An owner is set by Take over.
        ...(takeOver ? { assignedAgentId: userId } : {}),
        ...(body.assignedAgentId === null && !takeOver ? { assignedAgentId: null } : {}),
        ...(typeof body.agentReadAt === "string" && !Number.isNaN(Date.parse(body.agentReadAt))
          ? { agentReadAt: new Date(body.agentReadAt), updatedAt: conversation.updatedAt }
          : {}),
      },
      include: {
        chatbot: true,
        _count: { select: { messages: true } },
      },
    });

    // Auto-analyze for lead when conversation is closed or resolved
    const newStatus = body.status || conversation.status;
    const wasntClosed = conversation.status !== "CLOSED" && conversation.status !== "RESOLVED";
    const isNowClosed = newStatus === "CLOSED" || newStatus === "RESOLVED";

    if (wasntClosed && isNowClosed) {
      // Trigger lead analysis in background (don't wait for it)
      fetch(`${getAppUrl()}/api/conversations/${id}/analyze-lead`, {
        method: 'POST',
        headers: {
          'Cookie': request.headers.get('cookie') || '',
          'Content-Type': 'application/json',
        },
      }).catch(err => {
        console.error('Background lead analysis failed:', err);
      });
    }

    return NextResponse.json(updatedConversation);
  } catch (error) {
    return routeError("Update conversation error:", error, "Failed to update conversation");
  }
}

// DELETE conversation
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const owned = await loadOwnedConversation(request, id);
    if (owned instanceof NextResponse) return owned;

    await prisma.message.deleteMany({ where: { conversationId: id } });
    await prisma.conversation.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    return routeError("Delete conversation error:", error, "Failed to delete conversation");
  }
}
