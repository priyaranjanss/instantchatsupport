import { prisma } from "@/lib/prisma";
import { createWooClient, wooConfigFromChatbot } from "@/lib/woocommerce";
import { applyWrites, getOrderById } from "@/lib/woo-write.server";
import { sendPush } from "@/lib/push.server";
import {
  ACTION_LABELS,
  ACTION_TYPES,
  idempotencyKey,
  planAction,
  planUndo,
  type ActionMode,
  type ActionOrder,
  type ActionType,
} from "@/lib/store-actions";

/**
 * Store actions workflow (pilot only):
 *   propose (dry run → saved as PROPOSED) → owner approves → EXECUTING → EXECUTED | FAILED
 *   EXECUTED → owner undoes → UNDOING → UNDONE | EXECUTED (undo failed, error kept)
 * Every state change is a conditional update, so two clicks or two tabs never
 * run the same change twice. Nothing runs without the owner's approval.
 */

export class ActionError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

const STORE_SELECT = {
  id: true,
  userId: true,
  name: true,
  actionsPilot: true,
  woocommerceEnabled: true,
  woocommerceDomain: true,
  woocommerceUsername: true,
  woocommerceAppPassword: true,
} as const;

async function loadChatbot(chatbotId: string) {
  const chatbot = await prisma.chatbot.findUnique({ where: { id: chatbotId }, select: STORE_SELECT });
  if (!chatbot) throw new ActionError("Chatbot not found", 404);
  if (!chatbot.actionsPilot) throw new ActionError("Store actions are only available to pilot shops.", 403);
  const config = wooConfigFromChatbot(chatbot);
  if (!config) throw new ActionError("Connect the WooCommerce store first.", 400);
  return { chatbot, config };
}

export async function getPolicies(chatbotId: string): Promise<Record<ActionType, ActionMode>> {
  const rows = await prisma.actionPolicy.findMany({ where: { chatbotId } });
  const modes = Object.fromEntries(ACTION_TYPES.map((a) => [a, "off"])) as Record<ActionType, ActionMode>;
  for (const row of rows) {
    if ((ACTION_TYPES as readonly string[]).includes(row.action)) modes[row.action as ActionType] = row.mode === "ask" ? "ask" : "off";
  }
  return modes;
}

export async function setPolicy(chatbotId: string, action: ActionType, mode: ActionMode) {
  await prisma.actionPolicy.upsert({
    where: { chatbotId_action: { chatbotId, action } },
    create: { chatbotId, action, mode },
    update: { mode },
  });
}

async function findOrder(config: ReturnType<typeof wooConfigFromChatbot> & object, orderNumber: string): Promise<ActionOrder> {
  const found = await createWooClient(config).getOrder(orderNumber);
  if (!found.ok) throw new ActionError(found.error, 502);
  if (!found.data) throw new ActionError(`Order #${orderNumber.replace(/^#/, "")} was not found in the store.`, 404);
  // The read client trims fields; fetch the full order the actions plan against.
  const full = await getOrderById(config, found.data.id);
  if (!full.ok) throw new ActionError(full.error, 502);
  return full.data;
}

export type ProposeInput = {
  chatbotId: string;
  action: ActionType;
  orderNumber: string;
  params?: Record<string, unknown>;
  conversationId?: string | null;
  requestedBy: "visitor" | "team";
  dryRun?: boolean;
};

export type ProposeResult =
  | { dryRun: true; summary: string; before: unknown; after: unknown }
  | { dryRun: false; request: { id: string; status: string; summary: string }; existing: boolean };

export async function proposeAction(input: ProposeInput): Promise<ProposeResult> {
  const { chatbot, config } = await loadChatbot(input.chatbotId);
  const policies = await getPolicies(chatbot.id);
  if (policies[input.action] !== "ask") {
    throw new ActionError(`"${ACTION_LABELS[input.action].title}" is switched off for this chatbot.`, 403);
  }

  const order = await findOrder(config, input.orderNumber);
  const params = input.params ?? {};
  const plan = planAction(input.action, order, params);
  if (!plan.ok) throw new ActionError(plan.reason, 409);
  if (input.dryRun) return { dryRun: true, summary: plan.summary, before: plan.before, after: plan.after };

  const key = idempotencyKey(chatbot.id, input.action, order.id, params);
  const existing = await prisma.actionRequest.findUnique({ where: { idempotencyKey: key } });
  if (existing && !["REJECTED", "FAILED", "UNDONE"].includes(existing.status)) {
    return { dryRun: false, existing: true, request: { id: existing.id, status: existing.status, summary: existing.summary } };
  }

  const data = {
    chatbotId: chatbot.id,
    conversationId: input.conversationId ?? null,
    action: input.action,
    orderId: String(order.id),
    orderNumber: String(order.number ?? order.id),
    params: params as object,
    status: "PROPOSED" as const,
    summary: plan.summary,
    preview: { before: plan.before, after: plan.after } as object,
    before: undefined,
    after: undefined,
    error: null,
    requestedBy: input.requestedBy,
    decidedById: null,
    decidedAt: null,
    executedAt: null,
    undoneAt: null,
  };
  // A closed earlier request with the same key is reopened rather than duplicated.
  const request = existing
    ? await prisma.actionRequest.update({ where: { id: existing.id }, data: { ...data, before: undefined, after: undefined } })
    : await prisma.actionRequest.create({ data: { ...data, idempotencyKey: key } });

  await prisma.notification
    .create({
      data: {
        userId: chatbot.userId,
        type: "ACTION_REQUEST",
        title: "A store action is waiting for you",
        message: plan.summary,
        conversationId: input.conversationId ?? undefined,
      },
    })
    .catch(() => null);
  await sendPush([chatbot.userId], {
    title: "Approve a store action?",
    body: plan.summary.slice(0, 140),
    url: `/dashboard/actions/${chatbot.id}`,
    tag: `action-${request.id}`,
  }).catch(() => 0);

  return { dryRun: false, existing: false, request: { id: request.id, status: request.status, summary: request.summary } };
}

async function ownedRequest(requestId: string, userId: string) {
  const request = await prisma.actionRequest.findUnique({ where: { id: requestId } });
  if (!request) throw new ActionError("Request not found", 404);
  const owned = await prisma.chatbot.count({ where: { id: request.chatbotId, userId } });
  if (!owned) throw new ActionError("Request not found", 404);
  return request;
}

export async function rejectAction(requestId: string, userId: string) {
  await ownedRequest(requestId, userId);
  const done = await prisma.actionRequest.updateMany({
    where: { id: requestId, status: "PROPOSED" },
    data: { status: "REJECTED", decidedById: userId, decidedAt: new Date() },
  });
  if (!done.count) throw new ActionError("This request was already decided.", 409);
}

export async function approveAction(requestId: string, userId: string) {
  const request = await ownedRequest(requestId, userId);
  const { config } = await loadChatbot(request.chatbotId);

  // Claim it: only one approval can move PROPOSED → EXECUTING.
  const claimed = await prisma.actionRequest.updateMany({
    where: { id: requestId, status: "PROPOSED" },
    data: { status: "EXECUTING", decidedById: userId, decidedAt: new Date() },
  });
  if (!claimed.count) throw new ActionError("This request was already decided.", 409);

  const fail = async (error: string) => {
    await prisma.actionRequest.update({ where: { id: requestId }, data: { status: "FAILED", error: error.slice(0, 500) } });
    throw new ActionError(error, 409);
  };

  // Re-check against the order as it is now: it may have changed since the proposal.
  const current = await getOrderById(config, request.orderId);
  if (!current.ok) return fail(current.error);
  const plan = planAction(request.action as ActionType, current.data, (request.params as Record<string, unknown>) ?? {});
  if (!plan.ok) return fail(plan.reason);

  const result = await applyWrites(config, request.orderId, plan.writes);
  if (!result.ok) {
    return fail(result.applied > 0 ? `${result.error} (the order was changed but the note was not added)` : result.error);
  }
  await prisma.actionRequest.update({
    where: { id: requestId },
    data: { status: "EXECUTED", before: plan.before as object, after: plan.after as object, executedAt: new Date(), error: null },
  });
  return { summary: plan.summary };
}

export async function undoAction(requestId: string, userId: string) {
  const request = await ownedRequest(requestId, userId);
  const { config } = await loadChatbot(request.chatbotId);
  const claimed = await prisma.actionRequest.updateMany({ where: { id: requestId, status: "EXECUTED" }, data: { status: "UNDOING" } });
  if (!claimed.count) throw new ActionError("Only a completed action can be undone.", 409);

  const keep = async (error: string) => {
    await prisma.actionRequest.update({ where: { id: requestId }, data: { status: "EXECUTED", error: `Undo failed: ${error}`.slice(0, 500) } });
    throw new ActionError(error, 409);
  };

  const current = await getOrderById(config, request.orderId);
  if (!current.ok) return keep(current.error);
  const plan = planUndo(request.action as ActionType, (request.before as Record<string, unknown>) ?? {}, current.data);
  if (!plan.ok) return keep(plan.reason);
  const result = await applyWrites(config, request.orderId, plan.writes);
  if (!result.ok) return keep(result.error);
  await prisma.actionRequest.update({ where: { id: requestId }, data: { status: "UNDONE", undoneAt: new Date(), error: null } });
  return { summary: plan.summary };
}
