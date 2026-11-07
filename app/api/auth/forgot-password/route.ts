import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendPasswordResetEmail } from "@/lib/email";
import { apiErrorResponse } from "@/lib/api-errors";
import { jsonError } from "@/lib/api-route";
import { findUserByEmail } from "@/lib/user-lookup";
import { normalizeEmail } from "@/lib/roles";
import { createAccessSecret, hashAccessSecret } from "@/lib/access-secret";
import { rateLimited } from "@/lib/rate-limit";
import { authMessages } from "@/lib/auth-messages";

/** Identical in every case, so the reply can never be used to enumerate emails. */
const RESET_LINK_SENT = {
  message: authMessages.reset.sent,
};

export async function POST(request: NextRequest) {
  try {
    const limited = await rateLimited(request, "auth:forgot", 5, 15 * 60_000);
    if (limited) return limited;

    const { email } = await request.json().catch(() => ({}));
    const normalizedEmail = normalizeEmail(typeof email === "string" ? email : "");

    if (!normalizedEmail) {
      return jsonError(authMessages.reset.missingEmail, 400);
    }

    const user = await findUserByEmail(normalizedEmail);

    if (!user || !user.emailVerified) {
      return NextResponse.json(RESET_LINK_SENT);
    }

    const resetToken = createAccessSecret();
    const resetExpires = new Date();
    resetExpires.setHours(resetExpires.getHours() + 1); // 1 hour

    await prisma.user.update({
      where: { id: user.id },
      data: {
        passwordResetToken: hashAccessSecret(resetToken),
        passwordResetExpires: resetExpires,
      },
    });

    try {
      await sendPasswordResetEmail(user.email, user.name, resetToken);
    } catch (emailError) {
      console.error("Failed to send password reset email:", emailError);
      // Don't fail the request if email fails
    }

    return NextResponse.json(RESET_LINK_SENT);
  } catch (error) {
    return apiErrorResponse(error, authMessages.reset.sendFailed);
  }
}
