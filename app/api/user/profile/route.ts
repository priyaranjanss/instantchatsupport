import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/middleware";
import { jsonError, routeError } from "@/lib/api-route";
import { comparePassword, generateToken, hashPassword, validatePassword } from "@/lib/auth";
import { isSuperAdmin, normalizeRole } from "@/lib/roles";
import { clearAuthCookie, jsonWithAuthCookie } from "@/lib/auth-cookie";
import { sendVerificationEmail } from "@/lib/email";
import { createAccessSecret, hashAccessSecret } from "@/lib/access-secret";

export async function GET(request: NextRequest) {
  try {
    const auth = await requireAuth(request);
    const user = await prisma.user.findUnique({
      where: { id: auth.userId },
      select: { id: true, email: true, name: true, role: true },
    });

    if (!user) {
      return jsonError("User not found", 404);
    }

    return NextResponse.json({
      name: user.name || "",
      email: user.email,
      role: normalizeRole(user.role),
    });
  } catch (error) {
    return routeError("Profile fetch error:", error, "Failed to fetch profile");
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const auth = await requireAuth(request);
    const body = await request.json();

    const user = await prisma.user.findUnique({ where: { id: auth.userId } });
    if (!user) {
      return jsonError("User not found", 404);
    }

    const data: {
      name?: string;
      password?: string;
      pendingEmail?: string;
      emailVerificationToken?: string;
      emailVerificationExpires?: Date;
      tokenVersion?: number;
    } = {};
    let pendingEmail: string | null = null;
    let rawVerificationToken: string | null = null;

    if (typeof body.name === "string") {
      const name = body.name.trim().slice(0, 100);
      if (!name) {
        return jsonError("Name is required", 400);
      }
      data.name = name;
    }

    if (body.email !== undefined) {
      const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
      if (!email) {
        return jsonError("Email is required", 400);
      }
      if (email !== user.email) {
        const existing = await prisma.user.findUnique({ where: { email } });
        if (existing) {
          return jsonError("Email is already in use", 409);
        }
        pendingEmail = email;
        rawVerificationToken = createAccessSecret();
        const verificationExpires = new Date();
        verificationExpires.setHours(verificationExpires.getHours() + 24);
        data.pendingEmail = email;
        data.emailVerificationToken = hashAccessSecret(rawVerificationToken);
        data.emailVerificationExpires = verificationExpires;
      }
    }

    if (body.newPassword) {
      const currentPassword = typeof body.currentPassword === "string" ? body.currentPassword : "";
      const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";
      if (!currentPassword || !newPassword) {
        return jsonError("Current and new password are required", 400);
      }
      const passwordError = validatePassword(newPassword);
      if (passwordError) {
        return jsonError(passwordError, 400);
      }
      const valid = await comparePassword(currentPassword, user.password);
      if (!valid) {
        return jsonError("Current password is incorrect", 400);
      }
      data.password = await hashPassword(newPassword);
      // Signs out every other session; this one gets a fresh token below.
      data.tokenVersion = (user.tokenVersion ?? 0) + 1;
    }

    if (Object.keys(data).length === 0) {
      return jsonError("No changes to save", 400);
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data,
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        pendingEmail: true,
        tokenVersion: true,
      },
    });

    if (pendingEmail && rawVerificationToken) {
      await sendVerificationEmail(pendingEmail, updated.name, rawVerificationToken);
    }

    const token = generateToken({
      userId: updated.id,
      email: updated.email,
      role: normalizeRole(updated.role),
      tv: updated.tokenVersion ?? 0,
    });

    return jsonWithAuthCookie({
      name: updated.name || "",
      email: updated.email,
      role: normalizeRole(updated.role),
      pendingEmail: updated.pendingEmail,
      message: pendingEmail
        ? `A verification email was sent to ${pendingEmail}. Your login email stays the same until you confirm it.`
        : undefined,
      token,
    });
  } catch (error) {
    return routeError("Profile update error:", error, "Failed to update profile");
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const auth = await requireAuth(request);
    const body = await request.json().catch(() => ({}));
    const user = await prisma.user.findUnique({
      where: { id: auth.userId },
      select: { role: true, email: true },
    });
    if (!user) {
      return jsonError("User not found", 404);
    }
    if (typeof body.confirm !== "string" || body.confirm.trim().toLowerCase() !== user.email.toLowerCase()) {
      return jsonError("Type your email address to confirm", 400);
    }

    if (isSuperAdmin(user.role)) {
      const superAdminCount = await prisma.user.count({ where: { role: "SUPER_ADMIN" } });
      if (superAdminCount <= 1) {
        return jsonError("Cannot delete the last super-admin account", 400);
      }
    }

    const deletionScheduledAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    await prisma.user.update({
      where: { id: auth.userId },
      data: { deletionScheduledAt },
    });

    return clearAuthCookie(
      NextResponse.json({
        success: true,
        deletionScheduledAt: deletionScheduledAt.toISOString(),
        message: "Account scheduled for deletion",
      })
    );
  } catch (error) {
    return routeError("Account deletion error:", error, "Failed to delete account");
  }
}
