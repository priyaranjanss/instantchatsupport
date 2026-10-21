import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/middleware";
import { jsonError, routeError } from "@/lib/api-route";
import { isSuperAdmin } from "@/lib/roles";
import { deleteUserAccount } from "@/lib/account-deletion";

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: userId } = await params;
    const currentUser = await requireSuperAdmin(request);
    const body = await request.json();

    if (body.role !== undefined) {
      return jsonError(
        "Account role cannot be changed. Each email is permanently either super-admin or admin from signup.",
        403
      );
    }

    if (body.plan !== undefined || body.status !== undefined) {
      return jsonError(
        "Plan and subscription status cannot be changed by super admins. Updates happen through billing.",
        403
      );
    }

    const target = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!target) {
      return jsonError("User not found", 404);
    }

    if (typeof body.isSuspended !== "boolean") {
      return jsonError("No updatable fields provided", 400);
    }

    if (currentUser.userId === userId) {
      return jsonError("Cannot suspend your own account", 400);
    }

    if (body.isSuspended && isSuperAdmin(target.role)) {
      return jsonError("Cannot suspend a super-admin account", 400);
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
  } catch (error) {
    return routeError("Error updating user:", error);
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
      return jsonError("Cannot delete your own account", 400);
    }

    const userToDelete = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true },
    });

    if (!userToDelete) {
      return jsonError("User not found", 404);
    }

    if (isSuperAdmin(userToDelete.role)) {
      const superAdminCount = await prisma.user.count({
        where: { role: "SUPER_ADMIN" },
      });

      if (superAdminCount === 1) {
        return jsonError("Cannot delete the last super-admin", 400);
      }
    }

    await deleteUserAccount(userId);

    return NextResponse.json({ success: true });
  } catch (error) {
    return routeError("Error deleting user:", error);
  }
}
