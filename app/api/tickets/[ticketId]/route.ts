import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/middleware";
import { jsonError, routeError } from "@/lib/api-route";
import { USER_SUMMARY, notifySuperAdmins, statusTimestamps } from "@/lib/platform-tickets.server";

type Params = { params: Promise<{ ticketId: string }> };

/** One of the customer's tickets with its public conversation. */
export async function GET(request: NextRequest, { params }: Params) {
  try {
    const user = await requireAuth(request);
    const { ticketId } = await params;

    const ticket = await prisma.ticket.findFirst({
      where: { id: ticketId, userId: user.userId },
      include: {
        assignedTo: USER_SUMMARY,
        messages: { where: { isInternal: false }, orderBy: { createdAt: "asc" } },
        _count: { select: { messages: { where: { isInternal: false } } } },
      },
    });
    if (!ticket) return jsonError("Ticket not found", 404);

    return NextResponse.json(ticket);
  } catch (error) {
    return routeError("Failed to fetch ticket:", error, "Failed to fetch ticket");
  }
}

/**
 * Customers can close their own ticket, or reopen a resolved/closed one.
 * Everything else (priority, assignment, other statuses) is the platform team's.
 */
export async function PATCH(request: NextRequest, { params }: Params) {
  try {
    const user = await requireAuth(request);
    const { ticketId } = await params;
    const body = await request.json().catch(() => ({}));

    const ticket = await prisma.ticket.findFirst({
      where: { id: ticketId, userId: user.userId },
      select: { id: true, status: true, title: true },
    });
    if (!ticket) return jsonError("Ticket not found", 404);

    const status = body.status;
    if (status === "CLOSED") {
      if (ticket.status === "CLOSED") return NextResponse.json({ ok: true });
    } else if (status === "OPEN") {
      if (ticket.status !== "CLOSED" && ticket.status !== "RESOLVED") {
        return jsonError("Only resolved or closed tickets can be reopened", 400);
      }
    } else {
      return jsonError("You can only close or reopen a ticket", 400);
    }

    const updated = await prisma.ticket.update({
      where: { id: ticket.id },
      data: statusTimestamps(status),
      include: { assignedTo: USER_SUMMARY },
    });

    await notifySuperAdmins(
      "TICKET_STATUS_CHANGE",
      status === "CLOSED" ? "Ticket closed by customer" : "Ticket reopened by customer",
      `${user.email} · ${ticket.title}`,
      ticket.id,
      user.userId
    );

    return NextResponse.json(updated);
  } catch (error) {
    return routeError("Failed to update ticket:", error, "Failed to update ticket");
  }
}
