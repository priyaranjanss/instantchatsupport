import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendVerificationEmail } from "@/lib/email";
import { apiErrorResponse } from "@/lib/api-errors";
import { findUserByEmail } from "@/lib/user-lookup";
import crypto from "crypto";

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json();

    if (!email) {
      return NextResponse.json(
        { error: "Email is required" },
        { status: 400 }
      );
    }

    // Find user by email
    const user = await findUserByEmail(email);

    if (!user) {
      // Don't reveal if user exists or not for security
      return NextResponse.json({
        success: true,
        message: "If an account exists with this email, a verification email has been sent.",
      });
    }

    // Check if email is already verified
    if (user.emailVerified) {
      return NextResponse.json(
        { error: "Email is already verified" },
        { status: 400 }
      );
    }

    // Rate limiting: Check if email was sent recently (within last 5 minutes)
    // emailVerificationExpires is set to 24 hours after email is sent
    // So if expires is more than 23 hours 55 minutes away, email was sent less than 5 minutes ago
    const now = new Date();
    const fiveMinutesInMs = 5 * 60 * 1000;
    const twentyFourHoursInMs = 24 * 60 * 60 * 1000;
    
    if (user.emailVerificationExpires) {
      const timeUntilExpiry = user.emailVerificationExpires.getTime() - now.getTime();
      const timeSinceEmailSent = twentyFourHoursInMs - timeUntilExpiry;
      
      if (timeSinceEmailSent < fiveMinutesInMs) {
        const timeRemaining = Math.ceil((fiveMinutesInMs - timeSinceEmailSent) / 1000 / 60);
        return NextResponse.json(
          { 
            error: `Please wait ${timeRemaining} minute${timeRemaining > 1 ? 's' : ''} before requesting another verification email.`,
            retryAfter: Math.ceil((fiveMinutesInMs - timeSinceEmailSent) / 1000) // seconds
          },
          { status: 429 }
        );
      }
    }

    // Generate new verification token
    const verificationToken = crypto.randomBytes(32).toString("hex");
    const verificationExpires = new Date();
    verificationExpires.setHours(verificationExpires.getHours() + 24); // 24 hours

    // Update user with new token
    await prisma.user.update({
      where: { id: user.id },
      data: {
        emailVerificationToken: verificationToken,
        emailVerificationExpires: verificationExpires,
      },
    });

    // Send verification email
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

