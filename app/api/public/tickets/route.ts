import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { jsonError, routeError } from "@/lib/api-route";
import { createAccessSecret, hashAccessSecret } from "@/lib/access-secret";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { chatbotId, name, email, subject, description } = body;

    if (!chatbotId || !name || !email || !subject || !description) {
      return jsonError("Missing required fields", 400);
    }

    const chatbot = await prisma.chatbot.findUnique({
      where: { id: chatbotId },
      select: { id: true, isActive: true },
    });

    if (!chatbot || !chatbot.isActive) {
      return jsonError("Chatbot not found", 404);
    }

    const accessToken = createAccessSecret();
    const ticket = await prisma.chatbotTicket.create({
      data: {
        chatbotId,
        name,
        email: String(email).toLowerCase(),
        subject,
        description,
        status: "OPEN",
        priority: "MEDIUM",
        accessTokenHash: hashAccessSecret(accessToken),
      },
    });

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
