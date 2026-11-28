import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/middleware";
import { routeError } from "@/lib/api-route";
import { readAccountSubscription } from "@/lib/subscription-access";

export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth(request);
    return NextResponse.json(await readAccountSubscription(user.userId));
  } catch (error) {
    return routeError("Subscription fetch error:", error, "Failed to fetch subscription");
  }
}
