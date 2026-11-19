import { createHash, randomBytes, timingSafeEqual } from "crypto";
import type { NextRequest } from "next/server";
import { getTokenFromRequest } from "@/lib/auth-cookie";

export function createAccessSecret() {
  return randomBytes(32).toString("hex");
}

export function hashAccessSecret(secret: string) {
  return createHash("sha256").update(secret).digest("hex");
}

export function secretsMatch(
  secret: string | null | undefined,
  hash: string | null | undefined
) {
  if (!secret || !hash) return false;
  const hashed = hashAccessSecret(secret);
  const a = Buffer.from(hashed);
  const b = Buffer.from(hash);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

// Header/body only — secrets must never travel in URLs (logs, referrers, history).
export function getVisitorToken(request: NextRequest) {
  return request.headers.get("x-visitor-token");
}

/** Session cookie or widget visitor token. Missing both must not reveal whether an id exists. */
export function hasConversationCredential(request: NextRequest) {
  return !!getTokenFromRequest(request) || !!getVisitorToken(request);
}

export function getTicketAccessToken(request: NextRequest, body?: { accessToken?: string }) {
  return body?.accessToken || request.headers.get("x-ticket-access");
}
