import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword, validatePassword } from "@/lib/auth";
import { sendVerificationEmail, sendAlreadyRegisteredEmail } from "@/lib/email";
import { ROLES, normalizeEmail } from "@/lib/roles";
import { apiErrorResponse } from "@/lib/api-errors";
import { jsonError } from "@/lib/api-route";
import { findUserByEmail } from "@/lib/user-lookup";
import { ensureFreeSubscription } from "@/lib/subscription-access";
import { createAccessSecret, hashAccessSecret } from "@/lib/access-secret";
import { rateLimited } from "@/lib/rate-limit";

export async function POST(request: NextRequest) {
  try {
    const limited = await rateLimited(request, "auth:register", 5, 15 * 60_000);
    if (limited) return limited;

    const body = await request.json().catch(() => ({}));
    const normalizedEmail = normalizeEmail(typeof body.email === "string" ? body.email : "");
    const password: unknown = body.password;
    const name = typeof body.name === "string" ? body.name.trim().slice(0, 100) || null : null;

    if (!normalizedEmail || !password) {
      return jsonError("Email and password are required", 400);
    }

    const passwordError = validatePassword(password);
    if (passwordError || typeof password !== "string") {
      return jsonError(passwordError || "Invalid password", 400);
    }

    const existingUser = await findUserByEmail(normalizedEmail);

    if (existingUser) {
      // Match the work done on the real signup path so timing doesn't leak either.
      await hashPassword(password);
      sendAlreadyRegisteredEmail(normalizedEmail, existingUser.name).catch((e) =>
        console.error("Failed to send registration-attempt notice:", e)
      );
      return NextResponse.json({
        user: null,
        requiresOnboarding: true,
        emailSent: true,
        message: "Registration successful! Please check your email to verify your account.",
      });
    }

    const hashedPassword = await hashPassword(password);

    const verificationToken = createAccessSecret();
    const verificationExpires = new Date();
    verificationExpires.setHours(verificationExpires.getHours() + 24);

    const user = await prisma.user.create({
      data: {
        name,
        email: normalizedEmail,
        password: hashedPassword,
        role: ROLES.ADMIN,
        emailVerified: false,
        emailVerificationToken: hashAccessSecret(verificationToken),
        emailVerificationExpires: verificationExpires,
      },
      select: { id: true, email: true, name: true, role: true, emailVerified: true },
    });

    await ensureFreeSubscription(user.id);

    let emailSent = false;
    try {
      const emailResult = await sendVerificationEmail(
        normalizedEmail,
        name,
        verificationToken
      );
      emailSent = emailResult.sent;
    } catch (emailError: any) {
      console.error("Failed to send verification email:", emailError?.message || emailError);
    }

    return NextResponse.json({
      user,
      requiresOnboarding: true,
      emailSent,
      message: emailSent
        ? "Registration successful! Please check your email to verify your account."
        : "Your account was created, but we couldn't send the verification email. Please request a new link.",
    });
  } catch (error) {
    return apiErrorResponse(error, "Registration failed");
  }
}
