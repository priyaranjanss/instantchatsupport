import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, validatePassword } from "@/lib/auth";
import { apiErrorResponse } from "@/lib/api-errors";
import { jsonError } from "@/lib/api-route";
import { findUserByPasswordResetToken } from "@/lib/user-lookup";
import { rateLimited } from "@/lib/rate-limit";
import { authMessages } from "@/lib/auth-messages";
import { readJsonObject, INVALID_BODY_MESSAGE } from "@/lib/request-body";

export async function GET(request: NextRequest) {
  try {
    const limited = await rateLimited(request, "auth:reset-check", 20, 15 * 60_000);
    if (limited) return limited;

    const token = request.nextUrl.searchParams.get("token");

    if (!token) {
      return jsonError(authMessages.reset.missingToken, 400);
    }

    const user = await findUserByPasswordResetToken(token);

    if (!user) {
      return jsonError(authMessages.reset.invalid, 400);
    }

    if (user.passwordResetExpires && user.passwordResetExpires < new Date()) {
      return jsonError(authMessages.reset.expired, 400);
    }

    return NextResponse.json({
      valid: true,
      email: user.email,
    });
  } catch (error) {
    return apiErrorResponse(error, authMessages.reset.checkFailed);
  }
}

export async function POST(request: NextRequest) {
  try {
    const limited = await rateLimited(request, "auth:reset", 10, 15 * 60_000);
    if (limited) return limited;

    const body = await readJsonObject(request);
    if (!body) return jsonError(INVALID_BODY_MESSAGE, 400);
    const { token, password } = body;

    if (typeof token !== "string" || !token || typeof password !== "string" || !password) {
      return jsonError(authMessages.reset.missingPassword, 400);
    }

    const passwordError = validatePassword(password);
    if (passwordError) {
      return jsonError(passwordError, 400);
    }

    const user = await findUserByPasswordResetToken(token);

    if (!user) {
      return jsonError(authMessages.reset.invalid, 400);
    }

    if (user.passwordResetExpires && user.passwordResetExpires < new Date()) {
      return jsonError(authMessages.reset.expired, 400);
    }

    const hashedPassword = await hashPassword(password);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        password: hashedPassword,
        passwordResetToken: null,
        passwordResetExpires: null,
        lockedUntil: null,
        tokenVersion: (user.tokenVersion ?? 0) + 1,
      },
    });

    // Clearing recorded attempts also releases the login rate limit.
    await prisma.loginAttempt.deleteMany({ where: { email: user.email } });

    return NextResponse.json({
      success: true,
      message: authMessages.reset.success,
    });
  } catch (error) {
    return apiErrorResponse(error, authMessages.reset.failed);
  }
}
