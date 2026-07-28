import { NextRequest, NextResponse } from "next/server";
import { verifyToken, type JWTPayload } from "@/lib/auth";

/** Server-only route helpers. Never import from client components. */

export const jsonError = (error: string, status: number) =>
  NextResponse.json({ error }, { status });

/** Thrown by requireAuth / requireSuperAdmin in lib/middleware. */
const AUTH_ERRORS = new Set(["Unauthorized", "Forbidden", "Account suspended"]);

/**
 * Bearer-token auth for routes that check the token only (no suspension lookup).
 * Returns the payload, or the 401 response to hand straight back.
 */
export function bearerAuth(request: NextRequest): JWTPayload | NextResponse {
  const token = request.headers.get("authorization")?.split(" ")[1];
  if (!token) return jsonError("Unauthorized", 401);
  const user = verifyToken(token);
  if (!user) return jsonError("Invalid token", 401);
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
