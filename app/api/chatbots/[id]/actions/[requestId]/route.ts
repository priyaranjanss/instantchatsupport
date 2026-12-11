import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/middleware";
import { jsonError, routeError } from "@/lib/api-route";
import { ActionError, approveAction, rejectAction, undoAction } from "@/lib/store-actions.server";

/** The owner decides: { decision: "approve" | "reject" | "undo" }. */
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string; requestId: string }> }) {
  try {
    const { requestId } = await params;
    const user = await requireAuth(request);
    const body = await request.json().catch(() => ({}));
    if (body?.decision === "approve") return NextResponse.json({ success: true, ...(await approveAction(requestId, user.userId)) });
    if (body?.decision === "reject") {
      await rejectAction(requestId, user.userId);
      return NextResponse.json({ success: true });
    }
    if (body?.decision === "undo") return NextResponse.json({ success: true, ...(await undoAction(requestId, user.userId)) });
    return jsonError("Unknown decision", 400);
  } catch (error) {
    if (error instanceof ActionError) return jsonError(error.message, error.status);
    return routeError("Action decision error:", error, "Failed to apply the decision");
  }
}
