import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { jsonError, routeError } from "@/lib/api-route";
import { hashAccessSecret } from "@/lib/access-secret";

export async function POST(request: NextRequest) {
  try {
    const { tokens } = await request.json();
    if (!Array.isArray(tokens) || tokens.length === 0) {
      return jsonError("At least one access token is required", 400);
    }

    const hashes = tokens
      .filter((token: unknown) => typeof token === "string" && token.length > 10)
      .slice(0, 50)
      .map((token: string) => hashAccessSecret(token));

    if (hashes.length === 0) {
      return jsonError("At least one access token is required", 400);
    }

    const tickets = await prisma.chatbotTicket.findMany({
      where: { accessTokenHash: { in: hashes } },
      include: {
        chatbot: { select: { name: true, id: true } },
        _count: { select: { messages: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(
      tickets.map(({ accessTokenHash: _hash, ...ticket }) => ticket)
    );
  } catch (error) {
    return routeError("Error fetching customer tickets:", error, "An error occurred");
  }
}
