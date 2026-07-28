import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/middleware";
import { jsonError, routeError } from "@/lib/api-route";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: userId } = await params;
    await requireSuperAdmin(request);

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        subscription: true,
        chatbots: {
          select: { id: true, name: true, isActive: true, createdAt: true },
        },
        conversations: {
          select: {
            id: true,
            status: true,
            createdAt: true,
            _count: { select: { messages: true } },
          },
          orderBy: { createdAt: "desc" },
          take: 10,
        },
        leads: {
          select: { id: true, status: true, createdAt: true },
          orderBy: { createdAt: "desc" },
          take: 10,
        },
        _count: { select: { chatbots: true, conversations: true, leads: true } },
      },
    });

    if (!user) {
      return jsonError("User not found", 404);
    }

    return NextResponse.json(user);
  } catch (error) {
    return routeError("Error fetching user details:", error);
  }
}
