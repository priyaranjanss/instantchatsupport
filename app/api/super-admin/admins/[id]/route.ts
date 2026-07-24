import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/middleware";
import { isSuperAdmin, ROLES } from "@/lib/roles";

const PLANS = new Set(["FREE", "STARTER", "PROFESSIONAL", "ENTERPRISE"]);
const STATUSES = new Set(["TRIALING", "ACTIVE", "PAST_DUE", "CANCELED"]);

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: userId } = await params;
    const currentUser = await requireSuperAdmin(request);
    const body = await request.json();

    if (body.role !== undefined) {
      return NextResponse.json(
        {
          error:
            "Account role cannot be changed. Each email is permanently either super-admin or admin from signup.",
        },
        { status: 403 }
      );
    }

    const target = await prisma.user.findUnique({
      where: { id: userId },
      include: { subscription: true },
    });

    if (!target) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    if (typeof body.isSuspended === "boolean") {
      if (currentUser.userId === userId) {
        return NextResponse.json(
          { error: "Cannot suspend your own account" },
          { status: 400 }
        );
      }

      if (body.isSuspended && isSuperAdmin(target.role)) {
        return NextResponse.json(
          { error: "Cannot suspend a super-admin account" },
          { status: 400 }
        );
      }

      const user = await prisma.user.update({
        where: { id: userId },
        data: {
          isSuspended: body.isSuspended,
          suspendedAt: body.isSuspended ? new Date() : null,
          suspensionReason: body.isSuspended
            ? body.suspensionReason?.trim() || null
            : null,
        },
        select: {
          id: true,
          email: true,
          isSuspended: true,
          suspendedAt: true,
          suspensionReason: true,
        },
      });

      return NextResponse.json({ user });
    }

    if (body.plan !== undefined || body.status !== undefined) {
      if (target.role !== ROLES.ADMIN) {
        return NextResponse.json(
          { error: "Super Admins do not have subscription plans" },
          { status: 400 }
        );
      }

      if (body.plan !== undefined && !PLANS.has(body.plan)) {
        return NextResponse.json({ error: "Invalid plan" }, { status: 400 });
      }
      if (body.status !== undefined && !STATUSES.has(body.status)) {
        return NextResponse.json({ error: "Invalid status" }, { status: 400 });
      }

      const subscription = await prisma.subscription.upsert({
        where: { userId },
        create: {
          userId,
          plan: body.plan || "FREE",
          status: body.status || "ACTIVE",
        },
        update: {
          ...(body.plan ? { plan: body.plan } : {}),
          ...(body.status ? { status: body.status } : {}),
        },
      });

      return NextResponse.json({ subscription });
    }

    return NextResponse.json(
      { error: "No updatable fields provided" },
      { status: 400 }
    );
  } catch (error: any) {
    console.error("Error updating user:", error);
    if (
      error.message === "Unauthorized" ||
      error.message === "Forbidden" ||
      error.message === "Account suspended"
    ) {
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

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: userId } = await params;
    const user = await requireSuperAdmin(request);

    if (user.userId === userId) {
      return NextResponse.json(
        { error: "Cannot delete your own account" },
        { status: 400 }
      );
    }

    const userToDelete = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (userToDelete && isSuperAdmin(userToDelete.role)) {
      const superAdminCount = await prisma.user.count({
        where: { role: "SUPER_ADMIN" },
      });

      if (superAdminCount === 1) {
        return NextResponse.json(
          { error: "Cannot delete the last super-admin" },
          { status: 400 }
        );
      }
    }

    await prisma.user.delete({
      where: { id: userId },
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Error deleting user:", error);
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
