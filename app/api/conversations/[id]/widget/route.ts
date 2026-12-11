import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleCors, handleOptions, handleCorsWithChatbot, handleOptionsWithChatbot } from "@/lib/cors";
import { validateWidgetRequestWithResponse } from "@/lib/widget-security";
import { jsonError } from "@/lib/api-route";
import { getVisitorToken, secretsMatch } from "@/lib/access-secret";
import { handOffToHuman } from "@/lib/handoff";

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

// PATCH - Update conversation from widget (public, for users)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const body = await request.json().catch(() => ({}));
    const { status, rating, feedback } = body;

    // Validate conversation exists
    const conversation = await prisma.conversation.findUnique({
      where: { id: id },
      include: { chatbot: true },
    });

    if (!conversation) {
      return handleCors(jsonError("Conversation not found", 404));
    }

    const chatbotId = conversation.chatbotId;

    // Widget security check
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

    // "Talk to a person": hand the chat to the team straight away, whatever the AI is doing.
    if (body?.handoff === true) {
      if (conversation.status === "CLOSED" || conversation.status === "RESOLVED") {
        return handleCorsWithChatbot(jsonError("This conversation has ended", 409), request, chatbotId);
      }
      const lastVisitorMessage = await prisma.message.findFirst({
        where: { conversationId: id, sender: "USER" },
        orderBy: { createdAt: "desc" },
        select: { content: true },
      });
      const started = await handOffToHuman(id, "requested", lastVisitorMessage?.content ?? null);
      if (started) {
        await prisma.message.create({
          data: {
            conversationId: id,
            sender: "BOT",
            billable: false,
            content:
              "I've asked a person from our team to join. They'll reply here, and you can keep typing in the meantime.",
          },
        });
      }
      return handleCorsWithChatbot(
        NextResponse.json({ success: true, alreadyWaiting: !started }),
        request,
        chatbotId
      );
    }

    // Visitors can end their conversation, reopen an ended one, and rate it.
    const updateData: any = {};

    if (status === "CLOSED") {
      updateData.status = "CLOSED";
      updateData.isResolved = true;
    } else if (status === "OPEN") {
      // Continue an ended conversation (closed by the visitor or resolved by the team / AI).
      if (conversation.status !== "CLOSED" && conversation.status !== "RESOLVED") {
        return handleCorsWithChatbot(jsonError("Conversation is already open", 409), request, chatbotId);
      }
      updateData.status = "OPEN";
      updateData.isResolved = false;
    }

    // Rating update - between 1-5
    if (rating !== undefined) {
      if (rating >= 1 && rating <= 5 && Number.isInteger(rating)) {
        updateData.rating = rating;
      } else {
        return handleCorsWithChatbot(
          jsonError("Rating must be between 1 and 5", 400),
          request,
          chatbotId
        );
      }
    }

    if (feedback !== undefined) {
      if (typeof feedback !== "string") {
        return handleCorsWithChatbot(jsonError("Invalid feedback", 400), request, chatbotId);
      }
      updateData.feedback = feedback.slice(0, 2000);
    }

    // At least one field must be updated
    if (Object.keys(updateData).length === 0) {
      return handleCorsWithChatbot(jsonError("No valid fields to update", 400), request, chatbotId);
    }

    const updatedConversation = await prisma.conversation.update({
      where: { id: id },
      data: updateData,
      select: { id: true, status: true, isResolved: true, rating: true, feedback: true },
    });

    const response = NextResponse.json({
      success: true,
      conversation: updatedConversation,
    });
    return handleCorsWithChatbot(response, request, chatbotId);
  } catch (error) {
    console.error("Widget update conversation error:", error);
    const response = jsonError("Failed to update conversation", 500);
    try {
      const conversation = await prisma.conversation.findUnique({
        where: { id: id },
        select: { chatbotId: true },
      });
      if (conversation) {
        return handleCorsWithChatbot(response, request, conversation.chatbotId);
      }
    } catch {}
    return handleCors(response);
  }
}
