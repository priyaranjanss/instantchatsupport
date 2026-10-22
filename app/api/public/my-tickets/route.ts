import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { jsonError, routeError } from "@/lib/api-route";
import { createAccessSecret, hashAccessSecret } from "@/lib/access-secret";
import { rateLimited } from "@/lib/rate-limit";
import { parsePublicTicket } from "@/lib/public-ticket";

export async function GET() {
  return jsonError("Use POST /api/public/my-tickets/lookup with ticket access tokens.", 405);
}

export async function POST(request: NextRequest) {
  try {
    const limited = await rateLimited(request, "ticket:create", 5, 15 * 60_000);
    if (limited) return limited;

    const parsed = parsePublicTicket(await request.json().catch(() => null));
    if ("error" in parsed) {
      return jsonError(parsed.error, 400);
    }
    const { chatbotId, name, email, subject, description, priority } = parsed.data;

    const chatbot = await prisma.chatbot.findUnique({
      where: { id: chatbotId },
      select: { id: true, name: true, isActive: true },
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
        priority,
        accessTokenHash: hashAccessSecret(accessToken),
      },
      include: {
        chatbot: { select: { name: true, id: true } },
      },
    });

    return NextResponse.json({
      ...ticket,
      accessToken,
      accessTokenHash: undefined,
    });
  } catch (error) {
    return routeError("Error creating ticket:", error, "Failed to create ticket");
  }
}
