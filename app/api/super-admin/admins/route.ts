import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/middleware";
import { ensureLegacyRolesMigrated } from "@/lib/legacy-user-roles";
import { ROLES } from "@/lib/roles";

export async function GET(request: NextRequest) {
  try {
    await requireSuperAdmin(request);
    await ensureLegacyRolesMigrated();
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = Math.min(parseInt(searchParams.get("limit") || "20"), 100);
    const skip = (page - 1) * limit;
    const search = searchParams.get("search") || "";
    const roleParam = (searchParams.get("role") || "ADMIN").toUpperCase();

    const where: Record<string, unknown> = {};

    if (roleParam === "SUPER_ADMIN") {
      where.role = ROLES.SUPER_ADMIN;
    } else if (roleParam === "ALL") {
      // no role filter
    } else {
      where.role = ROLES.ADMIN;
    }

    if (search) {
      where.OR = [
        { email: { contains: search } },
        { name: { contains: search } },
      ];
    }

    const [total, users] = await Promise.all([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        select: {
          id: true,
          email: true,
          name: true,
          role: true,
          isSuspended: true,
          suspendedAt: true,
          createdAt: true,
          subscription: {
            select: {
              id: true,
              plan: true,
              status: true,
              currentPeriodStart: true,
              currentPeriodEnd: true,
              createdAt: true,
            },
          },
          _count: {
            select: {
              chatbots: true,
              conversations: true,
              leads: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
    ]);

    return NextResponse.json({
      users,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasNextPage: page * limit < total,
        hasPreviousPage: page > 1,
      },
    });
  } catch (error: any) {
    console.error("Error fetching users:", error);
    if (error.message === "Unauthorized" || error.message === "Forbidden") {
      return NextResponse.json(
        { error: error.message },
        { status: error.message === "Unauthorized" ? 401 : 403 }
      );
    }
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
