import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { comparePassword, generateToken, hashPassword } from "@/lib/auth";
import { apiErrorResponse } from "@/lib/api-errors";
import { isSuperAdmin, normalizeEmail, normalizeRole, ROLES } from "@/lib/roles";
import { findUserByEmail } from "@/lib/user-lookup";
import { DEMO_ACCOUNT, isDemoEmail } from "@/lib/demo-credentials";
import { jsonWithAuthCookie } from "@/lib/auth-cookie";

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

    // 1) Demo admin — fixed credentials → /dashboard
    if (
      normalizedEmail === DEMO_ACCOUNT.email &&
      password === DEMO_ACCOUNT.password
    ) {
      const hashedPassword = await hashPassword(DEMO_ACCOUNT.password);
      const user = await prisma.user.upsert({
        where: { email: DEMO_ACCOUNT.email },
        create: {
          email: DEMO_ACCOUNT.email,
          password: hashedPassword,
          name: DEMO_ACCOUNT.label,
          role: ROLES.ADMIN,
          emailVerified: true,
        },
        update: {
          password: hashedPassword,
          role: ROLES.ADMIN,
          emailVerified: true,
          isSuspended: false,
          lockedUntil: null,
        },
      });

      try {
        await prisma.subscription.upsert({
          where: { userId: user.id },
          create: {
            userId: user.id,
            plan: DEMO_ACCOUNT.plan,
            status: "ACTIVE",
          },
          update: {
            plan: DEMO_ACCOUNT.plan,
            status: "ACTIVE",
            currentPeriodEnd: null,
          },
        });
      } catch {
        // ignore — demo can still log in
      }

      const token = generateToken({
        userId: user.id,
        email: user.email,
        role: ROLES.ADMIN,
      });

      return jsonWithAuthCookie({
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: ROLES.ADMIN,
          isDemoAccount: true,
        },
        token,
      });
    }

    // 2) Registered users — validate against database
    const user = await findUserByEmail(normalizedEmail);

    if (!user) {
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    if (user.isSuspended) {
      return NextResponse.json(
        {
          error: "Your account has been suspended. Contact platform support for help.",
          suspended: true,
        },
        { status: 403 }
      );
    }

    if (!user.emailVerified && !isSuperAdmin(user.role)) {
      return NextResponse.json(
        {
          error: "Please verify your email before logging in.",
          requiresVerification: true,
        },
        { status: 403 }
      );
    }

    const isValidPassword = await comparePassword(password, user.password);
    if (!isValidPassword) {
      return NextResponse.json(
        { error: "Invalid email or password" },
        { status: 401 }
      );
    }

    const role = normalizeRole(user.role);
    const token = generateToken({
      userId: user.id,
      email: user.email,
      role,
    });

    return jsonWithAuthCookie({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role,
        isDemoAccount: isDemoEmail(user.email),
      },
      token,
    });
  } catch (error) {
    return apiErrorResponse(error, "Login failed");
  }
}
