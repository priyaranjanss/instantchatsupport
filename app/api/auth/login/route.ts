import { NextRequest, NextResponse } from "next/server";
import { comparePassword, generateToken } from "@/lib/auth";
import { apiErrorResponse } from "@/lib/api-errors";
import { jsonError } from "@/lib/api-route";
import { isSuperAdmin, normalizeEmail, normalizeRole } from "@/lib/roles";
import { findUserByEmail } from "@/lib/user-lookup";
import { jsonWithAuthCookie } from "@/lib/auth-cookie";
import { ensureFreeSubscription } from "@/lib/subscription-access";
import { rateLimited } from "@/lib/rate-limit";
import {
  getLoginLock,
  recordLoginFailure,
  recordLoginSuccess,
} from "@/lib/login-lockout";

// Compared against when the email is unknown so response timing doesn't reveal accounts.
const DUMMY_HASH = "$2a$12$uFtv65fT6uGvkDYpaLXjpeptwag.rWYaNvRdaXzBraaUnEH.eYDki";

export async function POST(request: NextRequest) {
  try {
    const limited = await rateLimited(request, "auth:login", 20, 60_000);
    if (limited) return limited;

    const { email, password } = await request.json();
    const normalizedEmail = normalizeEmail(typeof email === "string" ? email : "");

    if (!normalizedEmail || typeof password !== "string" || !password) {
      return jsonError("Email and password are required", 400);
    }

    const lock = await getLoginLock(normalizedEmail, request);
    if (lock.locked) {
      return NextResponse.json(
        {
          error: "Too many failed login attempts. Try again later.",
          retryAfter: lock.retryAfterSec,
        },
        { status: 429 }
      );
    }

    const user = await findUserByEmail(normalizedEmail);
    const isValidPassword = await comparePassword(password, user?.password || DUMMY_HASH);

    if (!user || !isValidPassword) {
      await recordLoginFailure(normalizedEmail, request, user?.id);
      return jsonError("Invalid email or password", 401);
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

    await recordLoginSuccess(normalizedEmail, request, user.id);
    await ensureFreeSubscription(user.id);

    const role = normalizeRole(user.role);
    const token = generateToken({
      userId: user.id,
      email: user.email,
      role,
      tv: user.tokenVersion ?? 0,
    });

    return jsonWithAuthCookie({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role,
      },
      token,
    });
  } catch (error) {
    return apiErrorResponse(error, "Login failed");
  }
}
