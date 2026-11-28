import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { jsonError, routeError } from "@/lib/api-route";
import { createAccessSecret, hashAccessSecret } from "@/lib/access-secret";
import { rateLimited } from "@/lib/rate-limit";
import { parsePublicTicket } from "@/lib/public-ticket";
import { VISITOR_TICKET_TITLE } from "@/lib/notification-titles";
import { sendVisitorTicketEmail } from "@/lib/email";

export async function POST(req: Request) {
  try {
    const limited = await rateLimited(req, "ticket:create", 5, 15 * 60_000);
    if (limited) return limited;

    const parsed = parsePublicTicket(await req.json().catch(() => null));
    if ("error" in parsed) {
      return jsonError(parsed.error, 400);
    }
    const { chatbotId, name, email, subject, description } = parsed.data;

    const chatbot = await prisma.chatbot.findUnique({
      where: { id: chatbotId },
      select: { id: true, isActive: true, name: true, userId: true },
    });

    if (!chatbot || !chatbot.isActive) {
      return jsonError("Chatbot not found", 404);
    }

    const accessToken = createAccessSecret();
    const ticket = await prisma.chatbotTicket.create({
      data: {
        chatbotId,
        name,
        email,
        subject,
        description,
        status: "OPEN",
        priority: "MEDIUM",
        accessTokenHash: hashAccessSecret(accessToken),
      },
    });

    // Bell notification for the chatbot owner (best effort, never blocks the visitor).
    await prisma.notification
      .create({
        data: {
          userId: chatbot.userId,
          type: "NEW_TICKET",
          title: VISITOR_TICKET_TITLE,
          message: `${name} opened a ticket on ${chatbot.name}: ${subject}`,
          ticketId: ticket.id,
        },
      })
      .catch((err) => console.error("Failed to create visitor ticket notification:", err));

    try {
      await sendVisitorTicketEmail(email, name, ticket.id, subject, chatbot.name, accessToken);
    } catch (emailError) {
      console.error(`Failed to send visitor ticket email for ticket ${ticket.id}:`, emailError);
    }

    return NextResponse.json({
      id: ticket.id,
      subject: ticket.subject,
      status: ticket.status,
      accessToken,
    });
  } catch (error) {
    return routeError("Failed to create ticket:", error);
  }
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const chatbotId = searchParams.get("chatbotId");

    if (!chatbotId) {
      return jsonError("Chatbot ID required", 400);
    }

    const chatbot = await prisma.chatbot.findUnique({
      where: { id: chatbotId },
      select: { name: true, isActive: true },
    });

    if (!chatbot || !chatbot.isActive) {
      return jsonError("Chatbot not found or inactive", 404);
    }

    return NextResponse.json(chatbot);
  } catch (error) {
    return routeError("Failed to fetch chatbot info:", error);
  }
}
