import { createHash, randomBytes, timingSafeEqual } from "crypto";
import type { NextRequest } from "next/server";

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

export function getVisitorToken(request: NextRequest) {
  return (
    request.headers.get("x-visitor-token") ||
    request.nextUrl.searchParams.get("visitorToken")
  );
}

export function getTicketAccessToken(request: NextRequest, body?: { accessToken?: string }) {
  return (
    body?.accessToken ||
    request.headers.get("x-ticket-access") ||
    request.nextUrl.searchParams.get("access")
  );
}
