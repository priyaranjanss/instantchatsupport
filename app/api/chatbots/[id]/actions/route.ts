import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/middleware";
import { jsonError, routeError } from "@/lib/api-route";
import { ActionError, getPolicies, proposeAction, setPolicy } from "@/lib/store-actions.server";
import { ACTION_LABELS, ACTION_TYPES, isActionType } from "@/lib/store-actions";

async function owned(id: string, userId: string) {
  return prisma.chatbot.findFirst({
    where: { id, userId },
    select: { id: true, actionsPilot: true, woocommerceEnabled: true },
  });
}

/** Pilot status, the three action policies and the action log. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const user = await requireAuth(request);
    const chatbot = await owned(id, user.userId);
    if (!chatbot) return jsonError("Chatbot not found", 404);
    if (!chatbot.actionsPilot) return NextResponse.json({ pilot: false });
    const [policies, requests] = await Promise.all([
      getPolicies(id),
      prisma.actionRequest.findMany({ where: { chatbotId: id }, orderBy: { createdAt: "desc" }, take: 100 }),
    ]);
    return NextResponse.json({
      pilot: true,
      storeConnected: Boolean(chatbot.woocommerceEnabled),
      actions: ACTION_TYPES.map((action) => ({ action, ...ACTION_LABELS[action], mode: policies[action] })),
      requests,
    });
  } catch (error) {
    return routeError("Actions list error:", error, "Failed to load store actions");
  }
}

/**
 * Propose an action from the dashboard. { action, orderNumber, params?, dryRun? }.
 * A dry run returns the exact change without saving anything.
 */
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const user = await requireAuth(request);
    if (!(await owned(id, user.userId))) return jsonError("Chatbot not found", 404);
    const body = await request.json().catch(() => ({}));
    if (!isActionType(body?.action)) return jsonError("Unknown action", 400);
    const orderNumber = typeof body.orderNumber === "string" ? body.orderNumber.trim() : "";
    if (!orderNumber) return jsonError("Order number is required", 400);
    const result = await proposeAction({
      chatbotId: id,
      action: body.action,
      orderNumber,
      params: body.params && typeof body.params === "object" ? body.params : {},
      conversationId: typeof body.conversationId === "string" ? body.conversationId : null,
      requestedBy: "team",
      dryRun: body.dryRun === true,
    });
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof ActionError) return jsonError(error.message, error.status);
    return routeError("Action propose error:", error, "Failed to prepare the action");
  }
}

/** Switch one action between "off" and "ask" (Ask me first). { action, mode }. */
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const user = await requireAuth(request);
    const chatbot = await owned(id, user.userId);
    if (!chatbot) return jsonError("Chatbot not found", 404);
    if (!chatbot.actionsPilot) return jsonError("Store actions are only available to pilot shops.", 403);
    const body = await request.json().catch(() => ({}));
    if (!isActionType(body?.action)) return jsonError("Unknown action", 400);
    if (body.mode !== "off" && body.mode !== "ask") return jsonError("Mode must be off or ask", 400);
    await setPolicy(id, body.action, body.mode);
    return NextResponse.json({ success: true });
  } catch (error) {
    return routeError("Action policy error:", error, "Failed to save");
  }
}
