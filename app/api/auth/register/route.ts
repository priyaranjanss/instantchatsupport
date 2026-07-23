import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth";
import { sendVerificationEmail } from "@/lib/email";
import { ROLES, normalizeEmail, assertSignupRoleMatch } from "@/lib/roles";
import { apiErrorResponse } from "@/lib/api-errors";
import { findUserByEmail } from "@/lib/user-lookup";
import { isDemoEmail } from "@/lib/demo-credentials";
import crypto from "crypto";

export async function POST(request: NextRequest) {
  try {
    const { name, email, password } = await request.json();
    const normalizedEmail = normalizeEmail(email || "");

    if (!normalizedEmail || !password) {
      return NextResponse.json(
        { error: "Email and password are required" },
        { status: 400 }
      );
    }

    if (isDemoEmail(normalizedEmail)) {
      return NextResponse.json(
        {
          error:
            "This email is reserved for the public demo. Please use a different email, or sign in with the demo account.",
        },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters" },
        { status: 400 }
      );
    }

    const existingUser = await findUserByEmail(normalizedEmail);

    if (existingUser) {
      return NextResponse.json(
        { error: assertSignupRoleMatch(existingUser.role, "admin") },
        { status: 400 }
      );
    }

    const hashedPassword = await hashPassword(password);

    const verificationToken = crypto.randomBytes(32).toString("hex");
    const verificationExpires = new Date();
    verificationExpires.setHours(verificationExpires.getHours() + 24);

    const user = await prisma.user.create({
      data: {
        name,
        email: normalizedEmail,
        password: hashedPassword,
        role: ROLES.ADMIN,
        emailVerified: false,
        emailVerificationToken: verificationToken,
        emailVerificationExpires: verificationExpires,
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        emailVerified: true,
      },
    });

    let verificationUrl: string | undefined;
    let emailSent = false;
    try {
      const emailResult = await sendVerificationEmail(
        normalizedEmail,
        name,
        verificationToken
      );
      emailSent = emailResult.sent;
      if (!emailResult.sent) {
        verificationUrl = emailResult.verificationUrl;
      }
    } catch (emailError: any) {
      console.error("Failed to send verification email:", emailError?.message || emailError);
      verificationUrl = `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/verify-email?token=${verificationToken}`;
    }

    return NextResponse.json({
      user,
      requiresOnboarding: true,
      emailSent,
      verificationUrl,
      message: emailSent
        ? "Registration successful! Please check your email to verify your account."
        : "Registration successful! Email could not be sent — use the verification link below.",
    });
  } catch (error) {
    return apiErrorResponse(error, "Registration failed");
  }
}
