import { NextRequest, NextResponse } from "next/server";
import { comparePassword, generateToken, PASSWORD_MAX_BYTES } from "@/lib/auth";
import { apiErrorResponse } from "@/lib/api-errors";
import { jsonError } from "@/lib/api-route";
import { isSuperAdmin, normalizeEmail, normalizeRole } from "@/lib/roles";
import { findUserByEmail } from "@/lib/user-lookup";
import { jsonWithAuthCookie } from "@/lib/auth-cookie";
import { ensureFreeSubscription, settleExpiredTrial } from "@/lib/subscription-access";
import { rateLimited } from "@/lib/rate-limit";
import {
  getLoginLock,
  recordLoginFailure,
  recordLoginSuccess,
} from "@/lib/login-lockout";
import { authMessages } from "@/lib/auth-messages";
import { readJsonObject, INVALID_BODY_MESSAGE, EMAIL_MAX_LENGTH } from "@/lib/request-body";

// Compared against when the email is unknown so response timing doesn't reveal accounts.
const DUMMY_HASH = "$2a$12$uFtv65fT6uGvkDYpaLXjpeptwag.rWYaNvRdaXzBraaUnEH.eYDki";

export async function POST(request: NextRequest) {
  try {
    const limited = await rateLimited(request, "auth:login", 20, 60_000);
    if (limited) return limited;

    const body = await readJsonObject(request);
    if (!body) return jsonError(INVALID_BODY_MESSAGE, 400);
    const { email, password } = body;
    const normalizedEmail = normalizeEmail(typeof email === "string" ? email : "");

    if (!normalizedEmail || typeof password !== "string" || !password) {
      return jsonError(authMessages.login.missing, 400);
    }

    // Oversized values can never match an account; refuse them before any lookup or hashing.
    if (normalizedEmail.length > EMAIL_MAX_LENGTH || Buffer.byteLength(password, "utf8") > PASSWORD_MAX_BYTES) {
      return jsonError(authMessages.login.rejected, 400);
    }

    const lock = await getLoginLock(normalizedEmail, request);
    if (lock.locked) {
      return NextResponse.json(
        {
          error: authMessages.login.locked(lock.retryAfterSec),
          retryAfter: lock.retryAfterSec,
        },
        { status: 429 }
      );
    }

    const user = await findUserByEmail(normalizedEmail);
    const isValidPassword = await comparePassword(password, user?.password || DUMMY_HASH);

    if (!user || !isValidPassword) {
      await recordLoginFailure(normalizedEmail, request, user?.id);
      return jsonError(authMessages.login.rejected, 401);
    }

    if (user.deletionScheduledAt && user.deletionScheduledAt.getTime() > Date.now()) {
      const when = user.deletionScheduledAt.toLocaleDateString("en-IN", { dateStyle: "long" });
      return NextResponse.json(
        { error: `This account is scheduled for deletion on ${when}. Contact support before that date if this was a mistake.` },
        { status: 403 }
      );
    }

    if (user.isSuspended) {
      return NextResponse.json(
        {
          error: authMessages.login.suspended,
          suspended: true,
        },
        { status: 403 }
      );
    }

    if (!user.emailVerified && !isSuperAdmin(user.role)) {
      return NextResponse.json(
        {
          error: authMessages.login.unverified,
          requiresVerification: true,
        },
        { status: 403 }
      );
    }

    await recordLoginSuccess(normalizedEmail, request, user.id);
    await ensureFreeSubscription(user.id);
    await settleExpiredTrial(user.id);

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
    return apiErrorResponse(error, authMessages.login.failed);
  }
}
