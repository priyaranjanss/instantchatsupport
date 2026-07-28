import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendVerificationEmail } from "@/lib/email";
import { apiErrorResponse } from "@/lib/api-errors";
import { jsonError } from "@/lib/api-route";
import { findUserByEmail } from "@/lib/user-lookup";
import crypto from "crypto";

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json();

    if (!email) {
      return jsonError("Email is required", 400);
    }

    const user = await findUserByEmail(email);

    if (!user) {
      // Don't reveal if user exists or not for security
      return NextResponse.json({
        success: true,
        message: "If an account exists with this email, a verification email has been sent.",
      });
    }

    if (user.emailVerified) {
      return jsonError("Email is already verified", 400);
    }

    // Rate limiting: emailVerificationExpires is set to 24 hours after an email is
    // sent, so a remaining lifetime above 23h55m means the last send was <5 min ago.
    const now = new Date();
    const fiveMinutesInMs = 5 * 60 * 1000;
    const twentyFourHoursInMs = 24 * 60 * 60 * 1000;

    if (user.emailVerificationExpires) {
      const timeUntilExpiry = user.emailVerificationExpires.getTime() - now.getTime();
      const timeSinceEmailSent = twentyFourHoursInMs - timeUntilExpiry;

      if (timeSinceEmailSent < fiveMinutesInMs) {
        const waitMs = fiveMinutesInMs - timeSinceEmailSent;
        const timeRemaining = Math.ceil(waitMs / 1000 / 60);
        return NextResponse.json(
          {
            error: `Please wait ${timeRemaining} minute${timeRemaining > 1 ? 's' : ''} before requesting another verification email.`,
            retryAfter: Math.ceil(waitMs / 1000) // seconds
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
        verificationUrl: emailResult.sent ? undefined : emailResult.verificationUrl,
        message: emailResult.sent
          ? "Verification email has been sent. Please check your inbox."
          : "Email could not be sent. Use the verification link below.",
      });
    } catch (emailError) {
      return apiErrorResponse(emailError, "Failed to send verification email");
    }
  } catch (error) {
    return apiErrorResponse(error, "Failed to resend verification email");
  }
}
