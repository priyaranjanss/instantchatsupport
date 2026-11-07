import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/middleware";
import { jsonError, routeError } from "@/lib/api-route";
import { sendPlatformTicketReplyEmail } from "@/lib/email";
import { MAX_BODY_LENGTH, cleanText, notifyUser, preview } from "@/lib/platform-tickets.server";

type Params = { params: Promise<{ ticketId: string }> };

/**
 * Support desk reply. `isInternal: true` stores a note only administrators see;
 * otherwise the customer is notified in-app and by email.
 */
export async function POST(request: NextRequest, { params }: Params) {
  try {
    const admin = await requireSuperAdmin(request);
    const { ticketId } = await params;
    const body = await request.json().catch(() => ({}));

    const content = cleanText(body.content, MAX_BODY_LENGTH);
    if (!content) return jsonError("Message is required", 400);
    const isInternal = body.isInternal === true;

    const ticket = await prisma.ticket.findUnique({
      where: { id: ticketId },
      select: {
        id: true,
        title: true,
        status: true,
        firstResponseAt: true,
        assignedToId: true,
        user: { select: { id: true, name: true, email: true } },
      },
    });
    if (!ticket) return jsonError("Ticket not found", 404);

    const account = await prisma.user.findUnique({
      where: { id: admin.userId },
      select: { name: true, email: true },
    });

    const now = new Date();
    const [message] = await prisma.$transaction([
      prisma.ticketMessage.create({
        data: {
          ticketId: ticket.id,
          userId: admin.userId,
          userName: account?.name ?? null,
          userEmail: account?.email ?? admin.email,
          isAdmin: true,
          isInternal,
          content,
        },
      }),
      prisma.ticket.update({
        where: { id: ticket.id },
        data: isInternal
          ? {}
          : {
              lastMessageAt: now,
              firstResponseAt: ticket.firstResponseAt ?? now,
              // Replying hands the ticket back to the customer and claims it if nobody has.
              ...(ticket.status === "OPEN" || ticket.status === "IN_PROGRESS" || ticket.status === "CLOSED"
                ? { status: "WAITING_RESPONSE" as const, closedAt: null }
                : {}),
              ...(ticket.assignedToId ? {} : { assignedTo: { connect: { id: admin.userId } } }),
            },
      }),
    ]);

    if (!isInternal) {
      await notifyUser(
        ticket.user.id,
        "TICKET_MESSAGE",
        `Support replied: ${preview(ticket.title, 80)}`,
        preview(content),
        ticket.id
      );
      try {
        await sendPlatformTicketReplyEmail(ticket.user.email, ticket.user.name, ticket.id, ticket.title, content);
      } catch (emailError) {
        console.error("Failed to email ticket reply:", emailError);
      }
    }

    return NextResponse.json(message, { status: 201 });
  } catch (error) {
    return routeError("Failed to send ticket reply:", error, "Failed to send reply");
  }
}
