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
import { authMessages } from "@/lib/auth-messages";
import { readJsonObject, INVALID_BODY_MESSAGE, EMAIL_MAX_LENGTH } from "@/lib/request-body";

export async function POST(request: NextRequest) {
  try {
    const limited = await rateLimited(request, "auth:register", 5, 15 * 60_000);
    if (limited) return limited;

    const body = await readJsonObject(request);
    if (!body) return jsonError(INVALID_BODY_MESSAGE, 400);
    const normalizedEmail = normalizeEmail(typeof body.email === "string" ? body.email : "");
    const password: unknown = body.password;
    const name = typeof body.name === "string" ? body.name.trim().slice(0, 100) || null : null;

    if (!normalizedEmail || !password) {
      return jsonError(authMessages.register.missing, 400);
    }
    if (normalizedEmail.length > EMAIL_MAX_LENGTH) {
      return jsonError("Enter a valid email address.", 400);
    }

    const passwordError = validatePassword(password);
    if (passwordError || typeof password !== "string") {
      return jsonError(passwordError || "Invalid password", 400);
    }

    const existingUser = await findUserByEmail(normalizedEmail);

    if (existingUser) {
      // Hash anyway so a taken address does not answer faster than a new signup.
      await hashPassword(password);
      try {
        await sendAlreadyRegisteredEmail(normalizedEmail, existingUser.name);
      } catch (emailError) {
        console.error("Failed to send registration-attempt notice:", emailError);
      }
      return NextResponse.json(
        { error: authMessages.register.taken, accountExists: true },
        { status: 409 }
      );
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
      message: emailSent ? authMessages.register.pending : authMessages.register.createdWithoutEmail,
    });
  } catch (error) {
    return apiErrorResponse(error, authMessages.register.failed);
  }
}
