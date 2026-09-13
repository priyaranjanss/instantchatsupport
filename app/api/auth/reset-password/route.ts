import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth";
import { apiErrorResponse } from "@/lib/api-errors";
import { jsonError } from "@/lib/api-route";
import { findUserByPasswordResetToken } from "@/lib/user-lookup";

export async function GET(request: NextRequest) {
  try {
    const token = request.nextUrl.searchParams.get("token");

    if (!token) {
      return jsonError("Reset token is required", 400);
    }

    const user = await findUserByPasswordResetToken(token);

    if (!user) {
      return jsonError("This password reset link is invalid or has already been used.", 400);
    }

    if (user.passwordResetExpires && user.passwordResetExpires < new Date()) {
      return jsonError("This password reset link has expired. Please request a new link.", 400);
    }

    return NextResponse.json({
      valid: true,
      email: user.email,
    });
  } catch (error) {
    return apiErrorResponse(error, "Failed to validate reset token");
  }
}

export async function POST(request: NextRequest) {
  try {
    const { token, password } = await request.json();

    if (!token || !password) {
      return jsonError("Token and password are required", 400);
    }

    if (password.length < 8) {
      return jsonError("Password must be at least 8 characters", 400);
    }

    const user = await findUserByPasswordResetToken(token);

    if (!user) {
      return jsonError("This password reset link is invalid or has already been used.", 400);
    }

    if (user.passwordResetExpires && user.passwordResetExpires < new Date()) {
      return jsonError("This password reset link has expired. Please request a new link.", 400);
    }

    const hashedPassword = await hashPassword(password);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        password: hashedPassword,
        passwordResetToken: null,
        passwordResetExpires: null,
        lockedUntil: null, // Clear lock status
      },
    });

    // Clearing recorded attempts also releases the login rate limit.
    await prisma.loginAttempt.deleteMany({ where: { email: user.email } });

    return NextResponse.json({
      success: true,
      message: "Password has been reset successfully. You can now login with your new password.",
    });
  } catch (error) {
    return apiErrorResponse(error, "Password reset failed");
  }
}
