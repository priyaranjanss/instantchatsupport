import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { jsonError, routeError } from "@/lib/api-route";
import { getTicketAccessToken, secretsMatch } from "@/lib/access-secret";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ ticketId: string }> }
) {
  try {
    const { ticketId } = await params;
    const access = getTicketAccessToken(request);

    if (!access) {
      return jsonError("Ticket access token is required", 400);
    }

    const ticket = await prisma.chatbotTicket.findUnique({
      where: { id: ticketId },
      include: {
        chatbot: { select: { name: true, id: true } },
        messages: { orderBy: { createdAt: "asc" } },
      },
    });

    if (!ticket || !secretsMatch(access, ticket.accessTokenHash)) {
      return jsonError("Ticket not found or access denied", 404);
    }

    const { accessTokenHash: _hash, ...safe } = ticket;
    return NextResponse.json(safe);
  } catch (error) {
    return routeError("Error fetching ticket:", error, "An error occurred");
  }
}
