import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth";
import { apiErrorResponse } from "@/lib/api-errors";
import { jsonError } from "@/lib/api-route";
import { findUserByPasswordResetToken } from "@/lib/user-lookup";
import { demoWriteForbiddenResponse, isDemoEmail } from "@/lib/demo-credentials";

export async function POST(request: NextRequest) {
  try {
    const { token, password } = await request.json();

    if (!token || !password) {
      return jsonError("Token and password are required", 400);
    }

    if (password.length < 6) {
      return jsonError("Password must be at least 6 characters", 400);
    }

    const user = await findUserByPasswordResetToken(token);

    if (!user) {
      return jsonError("Invalid or expired reset token", 400);
    }

    if (isDemoEmail(user.email)) {
      return NextResponse.json(demoWriteForbiddenResponse(), { status: 403 });
    }

    if (user.passwordResetExpires && user.passwordResetExpires < new Date()) {
      return jsonError("Reset token has expired. Please request a new one.", 400);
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
