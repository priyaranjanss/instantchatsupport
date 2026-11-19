import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { jsonError, routeError } from "@/lib/api-route";
import { hashAccessSecret } from "@/lib/access-secret";
import { rateLimited } from "@/lib/rate-limit";
import { readJsonObject, INVALID_BODY_MESSAGE } from "@/lib/request-body";

export async function POST(request: NextRequest) {
  try {
    // Visitors look up their own few tickets; this stops anyone from guessing access codes in bulk.
    const limited = await rateLimited(request, "tickets:lookup", 20, 60_000);
    if (limited) return limited;

    const body = await readJsonObject(request);
    if (!body) return jsonError(INVALID_BODY_MESSAGE, 400);
    const { tokens } = body;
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
