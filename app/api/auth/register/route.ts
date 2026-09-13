import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth";
import { sendVerificationEmail } from "@/lib/email";
import { ROLES, normalizeEmail, assertSignupRoleMatch } from "@/lib/roles";
import { apiErrorResponse } from "@/lib/api-errors";
import { jsonError } from "@/lib/api-route";
import { findUserByEmail } from "@/lib/user-lookup";
import { ensureFreeSubscription } from "@/lib/subscription-access";
import crypto from "crypto";

export async function POST(request: NextRequest) {
  try {
    const { name, email, password } = await request.json();
    const normalizedEmail = normalizeEmail(email || "");

    if (!normalizedEmail || !password) {
      return jsonError("Email and password are required", 400);
    }

    if (password.length < 8) {
      return jsonError("Password must be at least 8 characters", 400);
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
      select: { id: true, email: true, name: true, role: true, emailVerified: true },
    });

    await ensureFreeSubscription(user.id);

    let emailSent = false;
    let verificationUrl: string | undefined;
    try {
      const emailResult = await sendVerificationEmail(
        normalizedEmail,
        name,
        verificationToken
      );
      emailSent = emailResult.sent;
      verificationUrl = emailResult.verificationUrl;
    } catch (emailError: any) {
      console.error("Failed to send verification email:", emailError?.message || emailError);
    }

    return NextResponse.json({
      user,
      requiresOnboarding: true,
      emailSent,
      verificationUrl,
      message: emailSent
        ? "Registration successful! Please check your email to verify your account."
        : "Registration successful! We could not send email right now. Use Resend verification after SMTP is configured.",
    });
  } catch (error) {
    return apiErrorResponse(error, "Registration failed");
  }
}
