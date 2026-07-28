import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendPasswordResetEmail } from "@/lib/email";
import { apiErrorResponse } from "@/lib/api-errors";
import { jsonError } from "@/lib/api-route";
import { findUserByEmail } from "@/lib/user-lookup";
import { isDemoEmail } from "@/lib/demo-credentials";
import crypto from "crypto";

/** Identical in every case, so the reply can never be used to enumerate emails. */
const RESET_LINK_SENT = {
  message: "If an account with that email exists, we've sent a password reset link.",
};

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json();

    if (!email) {
      return jsonError("Email is required", 400);
    }

    const user = await findUserByEmail(email);

    // Unknown email, the demo account (its credentials stay fixed for public
    // try-outs) and unverified accounts all get the same reply without a mail.
    if (!user || isDemoEmail(user.email) || !user.emailVerified) {
      return NextResponse.json(RESET_LINK_SENT);
    }

    const resetToken = crypto.randomBytes(32).toString("hex");
    const resetExpires = new Date();
    resetExpires.setHours(resetExpires.getHours() + 1); // 1 hour

    await prisma.user.update({
      where: { id: user.id },
      data: { passwordResetToken: resetToken, passwordResetExpires: resetExpires },
    });

    try {
      await sendPasswordResetEmail(user.email, user.name, resetToken);
    } catch (emailError) {
      console.error("Failed to send password reset email:", emailError);
      // Don't fail the request if email fails
    }

    return NextResponse.json(RESET_LINK_SENT);
  } catch (error) {
    return apiErrorResponse(error, "Failed to send reset email");
  }
}
