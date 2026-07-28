import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { bearerAuth, jsonError, routeError } from "@/lib/api-route";

/**
 * Authenticates the caller and loads the conversation with its chatbot,
 * returning the response to hand back when auth or ownership fails.
 */
async function loadOwnedConversation(request: NextRequest, id: string) {
  const user = bearerAuth(request);
  if (user instanceof NextResponse) return user;

  const conversation = await prisma.conversation.findUnique({
    where: { id },
    include: { chatbot: true },
  });
  if (!conversation) return jsonError("Conversation not found", 404);
  if (conversation.chatbot.userId !== user.userId) return jsonError("Forbidden", 403);

  return conversation;
}

// GET single conversation
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = bearerAuth(request);
    if (user instanceof NextResponse) return user;

    const conversation = await prisma.conversation.findUnique({
      where: { id },
      include: {
        chatbot: true,
        messages: { orderBy: { createdAt: "asc" } },
        _count: { select: { messages: true } },
      },
    });

    if (!conversation) return jsonError("Conversation not found", 404);
    if (conversation.chatbot.userId !== user.userId) return jsonError("Forbidden", 403);

    return NextResponse.json(conversation);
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
    const conversation = await loadOwnedConversation(request, id);
    if (conversation instanceof NextResponse) return conversation;

    const body = await request.json();

    const updatedConversation = await prisma.conversation.update({
      where: { id },
      data: {
        aiEnabled: body.aiEnabled !== undefined ? body.aiEnabled : conversation.aiEnabled,
        isResolved: body.isResolved !== undefined ? body.isResolved : conversation.isResolved,
        status: body.status !== undefined ? body.status : conversation.status,
        priority: body.priority !== undefined ? body.priority : conversation.priority,
        notes: body.notes !== undefined ? body.notes : conversation.notes,
        rating: body.rating !== undefined ? body.rating : conversation.rating,
        feedback: body.feedback !== undefined ? body.feedback : conversation.feedback,
        tags: body.tags !== undefined ? body.tags : conversation.tags,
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
      fetch(`${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/api/conversations/${id}/analyze-lead`, {
        method: 'POST',
        headers: {
          'Authorization': request.headers.get('authorization') || '',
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
    const conversation = await loadOwnedConversation(request, id);
    if (conversation instanceof NextResponse) return conversation;

    await prisma.message.deleteMany({ where: { conversationId: id } });
    await prisma.conversation.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    return routeError("Delete conversation error:", error, "Failed to delete conversation");
  }
}
