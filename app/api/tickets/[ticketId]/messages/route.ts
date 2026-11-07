import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/middleware";
import { jsonError, routeError } from "@/lib/api-route";
import { MAX_BODY_LENGTH, cleanText, notifySuperAdmins, preview } from "@/lib/platform-tickets.server";

type Params = { params: Promise<{ ticketId: string }> };

/** Customer reply on their own ticket. */
export async function POST(request: NextRequest, { params }: Params) {
  try {
    const user = await requireAuth(request);
    const { ticketId } = await params;
    const body = await request.json().catch(() => ({}));

    const content = cleanText(body.content, MAX_BODY_LENGTH);
    if (!content) return jsonError("Message is required", 400);

    const ticket = await prisma.ticket.findFirst({
      where: { id: ticketId, userId: user.userId },
      select: { id: true, status: true, title: true },
    });
    if (!ticket) return jsonError("Ticket not found", 404);
    if (ticket.status === "CLOSED") return jsonError("This ticket is closed. Reopen it to reply.", 409);

    const account = await prisma.user.findUnique({
      where: { id: user.userId },
      select: { name: true, email: true },
    });

    const now = new Date();
    const [message] = await prisma.$transaction([
      prisma.ticketMessage.create({
        data: {
          ticketId: ticket.id,
          userId: user.userId,
          userName: account?.name ?? null,
          userEmail: account?.email ?? user.email,
          isAdmin: false,
          content,
        },
      }),
      prisma.ticket.update({
        where: { id: ticket.id },
        data: {
          lastMessageAt: now,
          // A customer reply puts the ball back in the platform team's court.
          ...(ticket.status === "WAITING_RESPONSE" || ticket.status === "RESOLVED"
            ? { status: "OPEN" as const, resolvedAt: null }
            : {}),
        },
      }),
    ]);

    await notifySuperAdmins(
      "TICKET_MESSAGE",
      `Customer replied: ${preview(ticket.title, 80)}`,
      `${user.email} · ${preview(content)}`,
      ticket.id,
      user.userId
    );

    return NextResponse.json(message, { status: 201 });
  } catch (error) {
    return routeError("Failed to send ticket message:", error, "Failed to send message");
  }
}
