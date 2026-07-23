import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { comparePassword, generateToken } from "@/lib/auth";
import { apiErrorResponse } from "@/lib/api-errors";
import { isSuperAdmin, normalizeEmail, normalizeRole } from "@/lib/roles";
import { findUserByEmail } from "@/lib/user-lookup";
import {
  getDemoAccount,
  isDemoEmail,
} from "@/lib/demo-credentials";
import { refreshDemoAccess, syncDemoUserFromCode } from "@/lib/demo-sync";

async function safe<T>(fn: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    console.error(error);
    return fallback;
  }
}

type LoginAttemptData = {
  email: string;
  success: boolean;
  ipAddress: string;
  userAgent: string;
  userId?: string;
};

function recordAttempt(data: LoginAttemptData) {
  return safe(() => prisma.loginAttempt.create({ data }), undefined);
}

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json();
    const normalizedEmail = normalizeEmail(email || "");

    if (!normalizedEmail || !password) {
      return NextResponse.json(
        { error: "Email and password are required" },
        { status: 400 }
      );
    }

    const ipAddress =
      request.headers.get("x-forwarded-for") ||
      request.headers.get("x-real-ip") ||
      "unknown";
    const userAgent = request.headers.get("user-agent") || "unknown";

    // Fixed demo accounts — auth and DB record come from lib/demo-credentials.ts
    const demo = getDemoAccount(normalizedEmail);
    if (demo) {
      if (password !== demo.password) {
        await recordAttempt({
          email: normalizedEmail,
          success: false,
          ipAddress,
          userAgent,
        });
        return NextResponse.json(
          { error: "Invalid email or password" },
          { status: 401 }
        );
      }

      const user = await syncDemoUserFromCode(demo);

      await recordAttempt({
        email: normalizedEmail,
        success: true,
        ipAddress,
        userAgent,
        userId: user.id,
      });

      const token = generateToken({
        userId: user.id,
        email: user.email,
        role: normalizeRole(user.role),
      });

      return NextResponse.json({
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: normalizeRole(user.role),
          isDemoAccount: true,
        },
        token,
      });
    }

    const user = await findUserByEmail(normalizedEmail);

    if (!user) {
      await recordAttempt({
        email: normalizedEmail,
        success: false,
        ipAddress,
        userAgent,
      });

      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    if (user.lockedUntil && user.lockedUntil > new Date()) {
      const remainingMinutes = Math.ceil(
        (user.lockedUntil.getTime() - new Date().getTime()) / (1000 * 60)
      );

      await recordAttempt({
        email: normalizedEmail,
        success: false,
        ipAddress,
        userAgent,
        userId: user.id,
      });

      return NextResponse.json(
        {
          error: `Your account has been locked for ${remainingMinutes} minutes. Too many failed login attempts.`,
          locked: true,
          lockedUntil: user.lockedUntil.toISOString(),
        },
        { status: 423 }
      );
    }

    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const failedAttempts = await safe(
      () =>
        prisma.loginAttempt.count({
          where: {
            email: normalizedEmail,
            success: false,
            createdAt: { gte: oneHourAgo },
          },
        }),
      0
    );

    const isValidPassword = await comparePassword(password, user.password);

    if (!isValidPassword) {
      await recordAttempt({
        email: normalizedEmail,
        success: false,
        ipAddress,
        userAgent,
        userId: user.id,
      });

      const newFailedCount = failedAttempts + 1;
      if (newFailedCount >= 5) {
        const lockUntil = new Date(Date.now() + 15 * 60 * 1000);
        await prisma.user.update({
          where: { id: user.id },
          data: { lockedUntil: lockUntil },
        });

        return NextResponse.json(
          {
            error: "Too many failed login attempts. Your account has been locked for 15 minutes.",
            locked: true,
            lockedUntil: lockUntil.toISOString(),
          },
          { status: 423 }
        );
      }

      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    await safe(
      () =>
        prisma.loginAttempt.deleteMany({
          where: { email: normalizedEmail, createdAt: { gte: oneHourAgo } },
        }),
      undefined
    );

    await recordAttempt({
      email: normalizedEmail,
      success: true,
      ipAddress,
      userAgent,
      userId: user.id,
    });

    if (user.lockedUntil) {
      await prisma.user.update({
        where: { id: user.id },
        data: { lockedUntil: null },
      });
    }

    if (!user.emailVerified && !isSuperAdmin(user.role)) {
      return NextResponse.json(
        {
          error: "Please verify your email address before logging in. Check your inbox for the verification email.",
          requiresVerification: true,
        },
        { status: 403 }
      );
    }

    if (isDemoEmail(user.email)) {
      await refreshDemoAccess(user.id, user.email);
    }

    const token = generateToken({
      userId: user.id,
      email: user.email,
      role: normalizeRole(user.role),
    });

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: normalizeRole(user.role),
        isDemoAccount: isDemoEmail(user.email),
      },
      token,
    });
  } catch (error) {
    return apiErrorResponse(error, "Login failed");
  }
}
