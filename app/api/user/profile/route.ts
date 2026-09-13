import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/middleware";
import { jsonError, routeError } from "@/lib/api-route";
import { comparePassword, generateToken, hashPassword } from "@/lib/auth";
import { normalizeRole } from "@/lib/roles";
import { jsonWithAuthCookie } from "@/lib/auth-cookie";
import { sendVerificationEmail } from "@/lib/email";
import crypto from "crypto";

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
    } = {};
    let pendingEmail: string | null = null;

    if (typeof body.name === "string") {
      const name = body.name.trim();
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
        const verificationToken = crypto.randomBytes(32).toString("hex");
        const verificationExpires = new Date();
        verificationExpires.setHours(verificationExpires.getHours() + 24);
        data.pendingEmail = email;
        data.emailVerificationToken = verificationToken;
        data.emailVerificationExpires = verificationExpires;
      }
    }

    if (body.newPassword) {
      const currentPassword = typeof body.currentPassword === "string" ? body.currentPassword : "";
      const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";
      if (!currentPassword || !newPassword) {
        return jsonError("Current and new password are required", 400);
      }
      if (newPassword.length < 8) {
        return jsonError("New password must be at least 8 characters", 400);
      }
      const valid = await comparePassword(currentPassword, user.password);
      if (!valid) {
        return jsonError("Current password is incorrect", 400);
      }
      data.password = await hashPassword(newPassword);
    }

    if (Object.keys(data).length === 0) {
      return jsonError("No changes to save", 400);
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data,
      select: { id: true, email: true, name: true, role: true, pendingEmail: true },
    });

    if (pendingEmail && data.emailVerificationToken) {
      await sendVerificationEmail(pendingEmail, updated.name, data.emailVerificationToken);
    }

    const token = generateToken({
      userId: updated.id,
      email: updated.email,
      role: normalizeRole(updated.role),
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
    const user = await prisma.user.findUnique({ where: { id: auth.userId } });
    if (!user) {
      return jsonError("User not found", 404);
    }

    const userId = auth.userId;
    await prisma.$transaction([
      prisma.subscription.deleteMany({ where: { userId } }),
      prisma.chatbot.deleteMany({ where: { userId } }),
      prisma.conversation.deleteMany({ where: { assignedAgentId: userId } }),
      prisma.lead.deleteMany({ where: { userId } }),
      prisma.loginAttempt.deleteMany({ where: { userId } }),
      prisma.notification.deleteMany({ where: { userId } }),
      prisma.paymentSession.deleteMany({ where: { userId } }),
      prisma.ticket.deleteMany({ where: { userId } }),
      prisma.workflow.deleteMany({ where: { userId } }),
      prisma.user.delete({ where: { id: userId } }),
    ]);

    return NextResponse.json({ success: true, message: "Account deleted successfully" });
  } catch (error) {
    return routeError("Account deletion error:", error, "Failed to delete account");
  }
}
