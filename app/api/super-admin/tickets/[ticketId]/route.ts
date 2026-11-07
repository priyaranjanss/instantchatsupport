import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/middleware";
import { jsonError, routeError } from "@/lib/api-route";
import { ROLES } from "@/lib/roles";
import {
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  STATUS_LABELS,
  USER_SUMMARY,
  notifyUser,
  pickEnum,
  statusTimestamps,
} from "@/lib/platform-tickets.server";

type Params = { params: Promise<{ ticketId: string }> };

const DETAIL_INCLUDE = {
  user: USER_SUMMARY,
  assignedTo: USER_SUMMARY,
  messages: { orderBy: { createdAt: "asc" } },
  _count: { select: { messages: true } },
} satisfies Prisma.TicketInclude;

/** Full ticket for the support desk, including internal notes. */
export async function GET(request: NextRequest, { params }: Params) {
  try {
    await requireSuperAdmin(request);
    const { ticketId } = await params;
    const ticket = await prisma.ticket.findUnique({ where: { id: ticketId }, include: DETAIL_INCLUDE });
    if (!ticket) return jsonError("Ticket not found", 404);
    return NextResponse.json(ticket);
  } catch (error) {
    return routeError("Failed to fetch ticket:", error, "Failed to fetch ticket");
  }
}

/** Change status, priority or assignee. */
export async function PATCH(request: NextRequest, { params }: Params) {
  try {
    await requireSuperAdmin(request);
    const { ticketId } = await params;
    const body = await request.json().catch(() => ({}));

    const ticket = await prisma.ticket.findUnique({
      where: { id: ticketId },
      select: { id: true, userId: true, title: true, status: true },
    });
    if (!ticket) return jsonError("Ticket not found", 404);

    let data: Prisma.TicketUpdateInput = {};

    if (body.status !== undefined) {
      const status = pickEnum(TICKET_STATUSES, body.status);
      if (!status) return jsonError("Invalid status", 400);
      if (status !== ticket.status) data = { ...data, ...statusTimestamps(status) };
    }

    if (body.priority !== undefined) {
      const priority = pickEnum(TICKET_PRIORITIES, body.priority);
      if (!priority) return jsonError("Invalid priority", 400);
      data.priority = priority;
    }

    if (body.assignedToId !== undefined) {
      if (body.assignedToId === null || body.assignedToId === "") {
        data.assignedTo = { disconnect: true };
      } else {
        const assignee = await prisma.user.findFirst({
          where: { id: String(body.assignedToId), role: ROLES.SUPER_ADMIN },
          select: { id: true },
        });
        if (!assignee) return jsonError("Tickets can only be assigned to administrators", 400);
        data.assignedTo = { connect: { id: assignee.id } };
      }
    }

    if (Object.keys(data).length === 0) {
      const unchanged = await prisma.ticket.findUnique({ where: { id: ticket.id }, include: DETAIL_INCLUDE });
      return NextResponse.json(unchanged);
    }

    const updated = await prisma.ticket.update({ where: { id: ticket.id }, data, include: DETAIL_INCLUDE });

    if (updated.status !== ticket.status) {
      await notifyUser(
        ticket.userId,
        "TICKET_STATUS_CHANGE",
        `Ticket status: ${STATUS_LABELS[updated.status]}`,
        ticket.title,
        ticket.id
      );
    }

    return NextResponse.json(updated);
  } catch (error) {
    return routeError("Failed to update ticket:", error, "Failed to update ticket");
  }
}
