import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateToken } from "@/lib/auth";
import { apiErrorResponse } from "@/lib/api-errors";
import { findUserByEmailVerificationToken } from "@/lib/user-lookup";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const token = searchParams.get("token");

    if (!token) {
      return NextResponse.json(
        { error: "Verification token is required" },
        { status: 400 }
      );
    }

    // Find user with this token
    const user = await findUserByEmailVerificationToken(token);

    if (!user) {
      return NextResponse.json(
        { error: "Invalid or expired verification token" },
        { status: 400 }
      );
    }

    // Return email in response for resend functionality
    const userEmail = user.email;

    // Check if already verified - if yes, return success with token
    if (user.emailVerified) {
      // Generate JWT token for automatic login
      const jwtToken = generateToken({
        userId: user.id,
        email: user.email,
        role: user.role,
      });

      return NextResponse.json({
        success: true,
        message: "Email is already verified. You can proceed to login.",
        token: jwtToken,
        email: userEmail,
      });
    }

    // Check if token is expired
    if (user.emailVerificationExpires && user.emailVerificationExpires < new Date()) {
      return NextResponse.json(
        { 
          error: "Verification token has expired. Please request a new one.",
          email: userEmail,
        },
        { status: 400 }
      );
    }

    // Verify email
    await prisma.user.update({
      where: { id: user.id },
      data: {
        emailVerified: true,
        emailVerificationToken: null,
        emailVerificationExpires: null,
      },
    });

    // Generate JWT token for automatic login
    const jwtToken = generateToken({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    return NextResponse.json({
      success: true,
      message: "Email verified successfully!",
      token: jwtToken,
      email: userEmail,
    });
  } catch (error) {
    return apiErrorResponse(error, "Email verification failed");
  }
}





