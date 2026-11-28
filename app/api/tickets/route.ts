import { NextRequest, NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/middleware";
import { jsonError, routeError } from "@/lib/api-route";
import {
  MAX_BODY_LENGTH,
  MAX_TITLE_LENGTH,
  TICKET_CATEGORIES,
  TICKET_PRIORITIES,
  TICKET_STATUSES,
  USER_SUMMARY,
  cleanText,
  notifySuperAdmins,
  notifyUser,
  pickEnum,
  preview,
} from "@/lib/platform-tickets.server";

/** The signed-in customer's own support tickets. */
export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth(request);
    const { searchParams } = new URL(request.url);
    const status = pickEnum(TICKET_STATUSES, searchParams.get("status"));
    const search = searchParams.get("search")?.trim();

    const where: Prisma.TicketWhereInput = { userId: user.userId };
    if (status) where.status = status;
    if (search) {
      where.OR = [
        { title: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
      ];
    }

    const tickets = await prisma.ticket.findMany({
      where,
      include: {
        assignedTo: USER_SUMMARY,
        _count: { select: { messages: { where: { isInternal: false } } } },
      },
      orderBy: { updatedAt: "desc" },
      take: 200,
    });

    return NextResponse.json(tickets.map((ticket) => ({ ...ticket, messages: [] })));
  } catch (error) {
    return routeError("Failed to fetch tickets:", error, "Failed to fetch tickets");
  }
}

/** Open a new ticket with the platform team. */
export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth(request);
    const body = await request.json().catch(() => ({}));

    const title = cleanText(body.title, MAX_TITLE_LENGTH);
    const description = cleanText(body.description, MAX_BODY_LENGTH);
    if (!title || !description) return jsonError("Title and description are required", 400);

    const ticket = await prisma.ticket.create({
      data: {
        userId: user.userId,
        title,
        description,
        category: pickEnum(TICKET_CATEGORIES, body.category) ?? "GENERAL",
        priority: pickEnum(TICKET_PRIORITIES, body.priority) ?? "MEDIUM",
        lastMessageAt: new Date(),
      },
      include: { assignedTo: USER_SUMMARY, _count: { select: { messages: true } } },
    });

    await notifySuperAdmins(
      "NEW_TICKET",
      `New ticket: ${preview(title, 80)}`,
      `${user.email} · ${preview(description)}`,
      ticket.id,
      user.userId
    );
    await notifyUser(
      user.userId,
      "NEW_TICKET",
      `Ticket opened: ${preview(title, 80)}`,
      "We'll reply here and in your notifications.",
      ticket.id
    );

    return NextResponse.json({ ...ticket, messages: [] }, { status: 201 });
  } catch (error) {
    return routeError("Failed to create ticket:", error, "Failed to create ticket");
  }
}
