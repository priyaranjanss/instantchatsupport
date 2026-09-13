import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { jsonError, routeError } from "@/lib/api-route";
import { getTicketAccessToken, secretsMatch } from "@/lib/access-secret";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ ticketId: string }> }
) {
  try {
    const body = await request.json();
    const { ticketId } = await params;
    const access = getTicketAccessToken(request, body);
    const content = body.content;

    if (!access || !content) {
      return jsonError("Access token and content are required", 400);
    }

    const ticket = await prisma.chatbotTicket.findUnique({
      where: { id: ticketId },
    });

    if (!ticket || !secretsMatch(access, ticket.accessTokenHash)) {
      return jsonError("Ticket not found or access denied", 404);
    }

    const message = await prisma.chatbotTicketMessage.create({
      data: {
        ticketId,
        content,
        isSupport: false,
      },
    });

    return NextResponse.json(message);
  } catch (error) {
    return routeError("Error creating message:", error, "Failed to send message");
  }
}
