import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/middleware";
import { routeError } from "@/lib/api-route";
import { getUsageSnapshot } from "@/lib/usage-meters";

export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth(request);
    const snapshot = await getUsageSnapshot(user.userId);
    return NextResponse.json(snapshot);
  } catch (error) {
    return routeError("Get limits error:", error, "An error occurred");
  }
}
