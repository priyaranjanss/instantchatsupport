import { NextRequest, NextResponse } from "next/server";
import { hashAccessSecret, secretsMatch } from "@/lib/access-secret";

/**
 * Validates cron job Authorization header.
 * Fails closed when CRON_SECRET is unset.
 */
export function assertCronAuthorized(
  request: NextRequest
): NextResponse | null {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    console.error("CRON_SECRET is not configured — rejecting cron request");
    return NextResponse.json(
      { error: "Cron authentication is not configured" },
      { status: 503 }
    );
  }

  const authHeader = request.headers.get("authorization") || "";
  const provided = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
  if (!provided || !secretsMatch(provided, hashAccessSecret(secret))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return null;
}
