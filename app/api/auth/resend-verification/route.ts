import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendVerificationEmail } from "@/lib/email";
import { apiErrorResponse } from "@/lib/api-errors";
import { jsonError } from "@/lib/api-route";
import { findUserByEmail } from "@/lib/user-lookup";
import { normalizeEmail } from "@/lib/roles";
import crypto from "crypto";

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json().catch(() => ({}));
    const normalizedEmail = normalizeEmail(email || "");
    if (!normalizedEmail) {
      return jsonError("Email is required", 400);
    }

    const user = await findUserByEmail(normalizedEmail);

    if (!user) {
      return jsonError("No account found with this email address.", 404);
    }

    if (user.emailVerified) {
      return jsonError("This email address is already verified. Please sign in.", 400);
    }

    // Rate limiting: 60 seconds between resend requests
    const now = new Date();
    const cooldownWindowInMs = 60 * 1000;
    const twentyFourHoursInMs = 24 * 60 * 60 * 1000;

    if (user.emailVerificationExpires) {
      const timeUntilExpiry = user.emailVerificationExpires.getTime() - now.getTime();
      const timeSinceEmailSent = twentyFourHoursInMs - timeUntilExpiry;

      if (timeSinceEmailSent < cooldownWindowInMs) {
        const waitMs = cooldownWindowInMs - timeSinceEmailSent;
        const secondsRemaining = Math.ceil(waitMs / 1000);
        return NextResponse.json(
          {
            error: `Please wait ${secondsRemaining} second${secondsRemaining > 1 ? 's' : ''} before requesting another verification email.`,
            retryAfter: secondsRemaining,
          },
          { status: 429 }
        );
      }
    }

    const verificationToken = crypto.randomBytes(32).toString("hex");
    const verificationExpires = new Date();
    verificationExpires.setHours(verificationExpires.getHours() + 24);

    await prisma.user.update({
      where: { id: user.id },
      data: {
        emailVerificationToken: verificationToken,
        emailVerificationExpires: verificationExpires,
      },
    });

    try {
      const emailResult = await sendVerificationEmail(user.email, user.name, verificationToken);
      return NextResponse.json({
        success: true,
        emailSent: emailResult.sent,
        verificationUrl: emailResult.verificationUrl,
        message: emailResult.sent
          ? "Verification email has been sent. Please check your inbox."
          : "Email could not be sent via SMTP. Use the direct verification button below.",
      });
    } catch (emailError) {
      return apiErrorResponse(emailError, "Failed to send verification email");
    }
  } catch (error) {
    return apiErrorResponse(error, "Failed to resend verification email");
  }
}
