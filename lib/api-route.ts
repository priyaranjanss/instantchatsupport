import { NextRequest, NextResponse } from "next/server";
import { verifyToken, tokenVersionMatches, type JWTPayload } from "@/lib/auth";
import { getTokenFromRequest } from "@/lib/auth-cookie";
import { prisma } from "@/lib/prisma";

/** Server-only route helpers. Never import from client components. */

export const jsonError = (error: string, status: number) =>
  NextResponse.json({ error }, { status });

/** Thrown by requireAuth / requireSuperAdmin in lib/middleware. */
const AUTH_ERRORS = new Set(["Unauthorized", "Forbidden", "Account suspended"]);

/**
 * Cookie-session auth that also rejects missing or suspended accounts.
 * Returns the payload, or the 401/403 response to hand straight back.
 */
export async function bearerAuth(
  request: NextRequest
): Promise<JWTPayload | NextResponse> {
  const token = getTokenFromRequest(request);
  if (!token) return jsonError("Unauthorized", 401);
  const user = verifyToken(token);
  if (!user) return jsonError("Invalid token", 401);

  const dbUser = await prisma.user.findUnique({
    where: { id: user.userId },
    select: { isSuspended: true, tokenVersion: true },
  });
  if (!dbUser || !tokenVersionMatches(user, dbUser.tokenVersion)) {
    return jsonError("Unauthorized", 401);
  }
  if (dbUser.isSuspended) return jsonError("Account suspended", 403);
  return user;
}

/** Maps requireAuth/requireSuperAdmin throws to 401/403, everything else to `fallback`. */
export function routeError(
  label: string,
  error: unknown,
  fallback = "Internal server error"
) {
  console.error(label, error);
  const message = error instanceof Error ? error.message : "";
  if (AUTH_ERRORS.has(message)) {
    return jsonError(message, message === "Unauthorized" ? 401 : 403);
  }
  return jsonError(fallback, 500);
}
