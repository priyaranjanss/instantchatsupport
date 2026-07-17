import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleCors, handleOptions, handleCorsWithChatbot, handleOptionsWithChatbot } from "@/lib/cors";
import { validateWidgetRequestWithResponse } from "@/lib/widget-security";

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
    const body = await request.json();
    const { status, rating, feedback } = body;

    // Validate conversation exists
    const conversation = await prisma.conversation.findUnique({
      where: { id: id },
      include: { chatbot: true },
    });

    if (!conversation) {
      const response = NextResponse.json(
        { error: "Conversation not found" },
        { status: 404 }
      );
      return handleCors(response);
    }

    const chatbotId = conversation.chatbotId;

    // Widget security check
    const { response: securityResponse } = await validateWidgetRequestWithResponse(
      request,
      chatbotId
    );

    if (securityResponse) {
      return securityResponse; // Security error
    }

    // Widget users can only update status (CLOSED) and rating
    const updateData: any = {};

    // Status update - can only be set to CLOSED
    if (status === "CLOSED") {
      updateData.status = "CLOSED";
      updateData.isResolved = true;
    }

    // Rating update - between 1-5
    if (rating !== undefined) {
      if (rating >= 1 && rating <= 5 && Number.isInteger(rating)) {
        updateData.rating = rating;
      } else {
        const response = NextResponse.json(
          { error: "Rating must be between 1 and 5" },
          { status: 400 }
        );
        return handleCorsWithChatbot(response, request, chatbotId);
      }
    }

    // Feedback update
    if (feedback !== undefined) {
      updateData.feedback = feedback;
    }

    // At least one field must be updated
    if (Object.keys(updateData).length === 0) {
      const response = NextResponse.json(
        { error: "No valid fields to update" },
        { status: 400 }
      );
      return handleCorsWithChatbot(response, request, chatbotId);
    }

    const updatedConversation = await prisma.conversation.update({
      where: { id: id },
      data: updateData,
    });

    const response = NextResponse.json({
      success: true,
      conversation: updatedConversation,
    });
    return handleCorsWithChatbot(response, request, chatbotId);
  } catch (error) {
    console.error("Widget update conversation error:", error);
    const response = NextResponse.json(
      { error: "Failed to update conversation" },
      { status: 500 }
    );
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
