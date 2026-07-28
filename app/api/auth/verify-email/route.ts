import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateToken } from "@/lib/auth";
import { apiErrorResponse } from "@/lib/api-errors";
import { jsonError } from "@/lib/api-route";
import { findUserByEmailVerificationToken } from "@/lib/user-lookup";
import { jsonWithAuthCookie } from "@/lib/auth-cookie";

export async function GET(request: NextRequest) {
  try {
    const token = new URL(request.url).searchParams.get("token");

    if (!token) {
      return jsonError("Verification token is required", 400);
    }

    const user = await findUserByEmailVerificationToken(token);

    if (!user) {
      return jsonError("Invalid or expired verification token", 400);
    }

    /** Verified accounts get a session cookie straight away, so login is skipped. */
    const verifiedResponse = (message: string) =>
      jsonWithAuthCookie({
        success: true,
        message,
        token: generateToken({ userId: user.id, email: user.email, role: user.role }),
        email: user.email,
      });

    if (user.emailVerified) {
      return verifiedResponse("Email is already verified. You can proceed to login.");
    }

    if (user.emailVerificationExpires && user.emailVerificationExpires < new Date()) {
      return NextResponse.json(
        {
          error: "Verification token has expired. Please request a new one.",
          email: user.email,
        },
        { status: 400 }
      );
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        emailVerified: true,
        emailVerificationToken: null,
        emailVerificationExpires: null,
      },
    });

    return verifiedResponse("Email verified successfully!");
  } catch (error) {
    return apiErrorResponse(error, "Email verification failed");
  }
}
