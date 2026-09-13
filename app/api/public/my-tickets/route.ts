import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { jsonError, routeError } from "@/lib/api-route";
import { createAccessSecret, hashAccessSecret, secretsMatch } from "@/lib/access-secret";

export async function GET() {
  return jsonError("Use POST /api/public/my-tickets/lookup with ticket access tokens.", 405);
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { chatbotId, name, email, subject, description, priority } = body;

    if (!chatbotId || !name || !email || !subject || !description) {
      return jsonError("Missing required fields", 400);
    }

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
        email: email.toLowerCase(),
        subject,
        description,
        status: "OPEN",
        priority: priority || "MEDIUM",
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
