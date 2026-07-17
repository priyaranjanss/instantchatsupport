import { NextRequest, NextResponse } from "next/server";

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

  const authHeader = request.headers.get("authorization");
  if (authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return null;
}
