import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/middleware";
import { jsonError, routeError } from "@/lib/api-route";
import { analyzeConversationForLead } from "@/lib/lead-analysis";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth(request);
    const { id } = await params;

    const conversation = await prisma.conversation.findUnique({
      where: { id },
      include: { chatbot: { select: { userId: true } } },
    });

    if (!conversation || conversation.chatbot.userId !== user.userId) {
      return jsonError("Conversation not found", 404);
    }

    const result = await analyzeConversationForLead(id);
    return NextResponse.json(result);
  } catch (error) {
    return routeError("Lead analysis error:", error, "Failed to analyze lead");
  }
}
