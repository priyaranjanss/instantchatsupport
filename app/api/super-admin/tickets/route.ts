import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/middleware";

// Get all tickets (admin only)
export async function GET(request: NextRequest) {
  try {
    await requireSuperAdmin(request);
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const category = searchParams.get("category");
    const priority = searchParams.get("priority");
    const assignedToId = searchParams.get("assignedToId");
    const search = searchParams.get("search");

    const where: any = {};

    if (status) {
      where.status = status;
    }

    if (category) {
      where.category = category;
    }

    if (priority) {
      where.priority = priority;
    }

    if (assignedToId) {
      where.assignedToId = assignedToId === "unassigned" ? null : assignedToId;
    }

    if (search) {
      where.OR = [
        { title: { contains: search } },
        { description: { contains: search } },
      ];
    }

    const tickets = await prisma.ticket.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        assignedTo: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        messages: {
          take: 1,
          orderBy: { createdAt: "desc" },
        },
        _count: {
          select: {
            messages: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    // Statistics
    const stats = {
      total: await prisma.ticket.count(),
      open: await prisma.ticket.count({ where: { status: "OPEN" } }),
      inProgress: await prisma.ticket.count({ where: { status: "IN_PROGRESS" } }),
      waitingResponse: await prisma.ticket.count({ where: { status: "WAITING_RESPONSE" } }),
      resolved: await prisma.ticket.count({ where: { status: "RESOLVED" } }),
      closed: await prisma.ticket.count({ where: { status: "CLOSED" } }),
      unassigned: await prisma.ticket.count({ where: { assignedToId: null, status: { not: "CLOSED" } } }),
    };

    return NextResponse.json({ tickets, stats });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to fetch tickets" },
      { status: error.message === "Unauthorized" || error.message === "Forbidden" ? 403 : 500 }
    );
  }
}




