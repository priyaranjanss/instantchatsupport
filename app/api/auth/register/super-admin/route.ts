import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateToken, hashPassword } from "@/lib/auth";
import { ROLES, normalizeEmail, assertSignupRoleMatch } from "@/lib/roles";
import { apiErrorResponse } from "@/lib/api-errors";
import { findUserByEmail } from "@/lib/user-lookup";

/** Whether the first super-admin can be created without a setup secret */
async function getSuperAdminSignupStatus() {
  const superAdminCount = await prisma.user.count({
    where: { role: ROLES.SUPER_ADMIN },
  });

  return {
    bootstrapAvailable: superAdminCount === 0,
    requiresSecret: superAdminCount > 0,
    superAdminCount,
  };
}

export async function GET() {
  try {
    const status = await getSuperAdminSignupStatus();
    return NextResponse.json(status);
  } catch (error) {
    return apiErrorResponse(error, "Failed to check super-admin signup status");
  }
}

export async function POST(request: NextRequest) {
  try {
    const isDemoMode =
      process.env.DEMO === "true" ||
      process.env.DEMO === "1" ||
      process.env.DEMO === "yes";

    if (isDemoMode) {
      return NextResponse.json(
        { error: "Super-admin registration is disabled in demo mode." },
        { status: 403 }
      );
    }

    const { name, email, password, setupSecret } = await request.json();
    const normalizedEmail = normalizeEmail(email || "");

    if (!normalizedEmail || !password) {
      return NextResponse.json(
        { error: "Email and password are required" },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters" },
        { status: 400 }
      );
    }

    const status = await getSuperAdminSignupStatus();

    if (status.requiresSecret) {
      const expectedSecret = process.env.SUPER_ADMIN_SETUP_SECRET;
      if (!expectedSecret) {
        return NextResponse.json(
          {
            error:
              "Super-admin signup is closed. Set SUPER_ADMIN_SETUP_SECRET in your environment to allow additional super-admins.",
          },
          { status: 403 }
        );
      }
      if (setupSecret !== expectedSecret) {
        return NextResponse.json(
          { error: "Invalid setup secret" },
          { status: 403 }
        );
      }
    }

    const existingUser = await findUserByEmail(normalizedEmail);

    if (existingUser) {
      return NextResponse.json(
        { error: assertSignupRoleMatch(existingUser.role, "super-admin") },
        { status: 400 }
      );
    }

    const hashedPassword = await hashPassword(password);

    const user = await prisma.user.create({
      data: {
        name,
        email: normalizedEmail,
        password: hashedPassword,
        role: ROLES.SUPER_ADMIN,
        emailVerified: true,
        emailVerificationToken: null,
        emailVerificationExpires: null,
        subscription: {
          create: {
            plan: "ENTERPRISE",
            status: "ACTIVE",
          },
        },
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        emailVerified: true,
      },
    });

    const token = generateToken({
      userId: user.id,
      email: user.email,
      role: user.role,
    });

    return NextResponse.json({
      user,
      token,
      message: status.bootstrapAvailable
        ? "Super-admin account created. Welcome to your platform panel."
        : "Super-admin account created successfully.",
    });
  } catch (error) {
    return apiErrorResponse(error, "Super-admin registration failed");
  }
}
