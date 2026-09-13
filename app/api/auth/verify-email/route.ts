import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateToken } from "@/lib/auth";
import { apiErrorResponse } from "@/lib/api-errors";
import { jsonError } from "@/lib/api-route";
import { findUserByEmailVerificationToken } from "@/lib/user-lookup";
import { jsonWithAuthCookie } from "@/lib/auth-cookie";
import { ensureFreeSubscription } from "@/lib/subscription-access";

async function completeVerification(token: string) {
  const user = await findUserByEmailVerificationToken(token);

  if (!user) {
    return jsonError("Invalid or expired verification token", 400);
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

  const nextEmail = user.pendingEmail || user.email;

  if (user.pendingEmail && user.pendingEmail !== user.email) {
    const taken = await prisma.user.findUnique({ where: { email: user.pendingEmail } });
    if (taken && taken.id !== user.id) {
      return jsonError("That email is already in use", 409);
    }
  }

  await prisma.user.update({
    where: { id: user.id },
    data: {
      email: nextEmail,
      pendingEmail: null,
      emailVerified: true,
      emailVerificationToken: null,
      emailVerificationExpires: null,
    },
  });

  await ensureFreeSubscription(user.id);

  return jsonWithAuthCookie({
    success: true,
    message: "Email verified successfully!",
    token: generateToken({ userId: user.id, email: nextEmail, role: user.role }),
    email: nextEmail,
  });
}

export async function GET() {
  return jsonError("Open the verification link in the app. This endpoint only accepts POST.", 405);
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const token = body.token || new URL(request.url).searchParams.get("token");

    if (!token) {
      return jsonError("Verification token is required", 400);
    }

    return completeVerification(token);
  } catch (error) {
    return apiErrorResponse(error, "Email verification failed");
  }
}
