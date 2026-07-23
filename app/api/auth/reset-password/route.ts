import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth";
import { apiErrorResponse } from "@/lib/api-errors";
import { findUserByPasswordResetToken } from "@/lib/user-lookup";
import { demoWriteForbiddenResponse, isDemoEmail } from "@/lib/demo-credentials";

export async function POST(request: NextRequest) {
  try {
    const { token, password } = await request.json();

    if (!token || !password) {
      return NextResponse.json(
        { error: "Token and password are required" },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters" },
        { status: 400 }
      );
    }

    // Find user with this token
    const user = await findUserByPasswordResetToken(token);

    if (!user) {
      return NextResponse.json(
        { error: "Invalid or expired reset token" },
        { status: 400 }
      );
    }

    if (isDemoEmail(user.email)) {
      return NextResponse.json(demoWriteForbiddenResponse(), { status: 403 });
    }

    // Check if token is expired
    if (user.passwordResetExpires && user.passwordResetExpires < new Date()) {
      return NextResponse.json(
        { error: "Reset token has expired. Please request a new one." },
        { status: 400 }
      );
    }

    // Hash new password
    const hashedPassword = await hashPassword(password);

    // Update password, clear reset token, unlock account, and clear login attempts
    await prisma.user.update({
      where: { id: user.id },
      data: {
        password: hashedPassword,
        passwordResetToken: null,
        passwordResetExpires: null,
        lockedUntil: null, // Clear lock status
      },
    });

    // Clear all login attempts (reset rate limit)
    await prisma.loginAttempt.deleteMany({
      where: {
        email: user.email,
      },
    });

    return NextResponse.json({
      success: true,
      message: "Password has been reset successfully. You can now login with your new password.",
    });
  } catch (error) {
    return apiErrorResponse(error, "Password reset failed");
  }
}
