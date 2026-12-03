import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleOptions, handleCors, handleCorsWithChatbot, handleOptionsWithChatbot } from "@/lib/cors";
import { validateWidgetRequestWithResponse } from "@/lib/widget-security";
import { jsonError } from "@/lib/api-route";
import { getVisitorToken, secretsMatch } from "@/lib/access-secret";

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

// POST - Update lastSeenAt (heartbeat from widget)
export async function POST(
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

    // Presence only. Keep updatedAt so a live visitor does not pin the inbox row at "Just now".
    await prisma.conversation.update({
      where: { id: id },
      data: { lastSeenAt: new Date(), updatedAt: conversation.updatedAt },
    });

    const response = NextResponse.json({ success: true });
    return handleCorsWithChatbot(response, request, chatbotId);
  } catch (error) {
    console.error("Heartbeat error:", error);
    const response = jsonError("Failed to update heartbeat", 500);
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
