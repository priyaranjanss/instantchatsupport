import { summarizeHandoff } from "@/lib/handoff-summary.server";
import { after, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendHandoffAlertEmail } from "@/lib/email";
import { sendPush } from "@/lib/push.server";

/** Tag on conversations opened after the plan's monthly conversations ran out. */
export const OVER_LIMIT_TAG = "over-plan-limit";

export type HandoffReason = "requested" | "ai_limit" | "conversation_limit" | "message_limit" | "ai_unavailable";

const TITLES: Record<HandoffReason, string> = {
  requested: "Human Agent Requested",
  ai_limit: "Chat waiting: AI replies used up",
  conversation_limit: "Chat waiting: conversations used up",
  message_limit: "Chat waiting: long chat handed to you",
  ai_unavailable: "Chat waiting: the AI could not answer in time",
};

/**
 * Moves a conversation to the human queue and alerts the owner, in the
 * dashboard and by email. The owner is alerted once per handoff: a chat that is
 * already waiting for a person does not trigger a second alert.
 *
 * Returns true when this call started the handoff.
 */
export async function handOffToHuman(
  conversationId: string,
  reason: HandoffReason,
  lastMessage?: string | null
): Promise<boolean> {
  const conversation = await prisma.conversation.findUnique({
    where: { id: conversationId },
    select: {
      id: true,
      status: true,
      visitorName: true,
      chatbot: { select: { name: true, userId: true, user: { select: { email: true, name: true } } } },
    },
  });
  if (!conversation) return false;

  // Only one request flips the status; a racing second request sees count 0.
  const flipped = await prisma.conversation.updateMany({
    where: { id: conversationId, status: { not: "WAITING_FOR_HUMAN" } },
    data: {
      status: "WAITING_FOR_HUMAN",
      assignedAgentId: null,
      handoffAt: new Date(),
      ringCount: 0,
      lastRungAt: new Date(),
      handoffReason: reason,
      handoffSummary: null,
    },
  });
  if (flipped.count === 0) return false;

  // A short summary for whoever picks the chat up, written after the response.
  const summarize = () => summarizeHandoff(conversationId).then(() => undefined).catch(() => undefined);
  try {
    after(summarize);
  } catch {
    void summarize();
  }

  const visitor = conversation.visitorName || "Guest";
  const chatbotName = conversation.chatbot.name;
  const message =
    reason === "requested"
      ? `Customer "${visitor}" requested to speak with a human agent in ${chatbotName}`
      : reason === "ai_limit"
        ? `"${visitor}" is waiting in ${chatbotName}. Your AI replies for this month are used up, so this chat needs a person.`
        : reason === "message_limit"
          ? `"${visitor}" is waiting in ${chatbotName}. The chat passed your plan's messages per conversation, so it needs a person.`
          : reason === "ai_unavailable"
            ? `"${visitor}" is waiting in ${chatbotName}. The AI could not answer in time, so this chat needs a person.`
          : `"${visitor}" started a chat in ${chatbotName}. Your conversations for this month are used up, so this chat needs a person.`;

  await prisma.notification
    .create({
      data: {
        userId: conversation.chatbot.userId,
        type: "NEW_MESSAGE",
        title: TITLES[reason],
        message,
        conversationId,
      },
    })
    .catch((error) => console.error("Handoff notification failed:", error));

  // Phone first: the installed inbox app (or any browser with alerts on) rings now,
  // and again every minute until someone picks the chat up (app/api/cron/missed-chats).
  await sendPush([conversation.chatbot.userId], {
    title: `${visitor} is waiting`,
    body: lastMessage ? lastMessage.slice(0, 140) : `A chat in ${chatbotName} needs a person.`,
    url: `/dashboard/conversations?id=${encodeURIComponent(conversationId)}`,
    tag: `chat-${conversationId}`,
    requireInteraction: true,
    renotify: true,
  }).catch(() => 0);

  const owner = conversation.chatbot.user;
  if (owner?.email) {
    const send = () =>
      sendHandoffAlertEmail({
        to: owner.email,
        ownerName: owner.name,
        chatbotName,
        visitorName: conversation.visitorName,
        lastMessage: lastMessage ?? null,
        reason,
        conversationId,
      }).then(() => undefined);
    // Send after the response when possible so the visitor never waits on SMTP.
    try {
      after(send);
    } catch {
      await send();
    }
  }
  return true;
}

const EMAIL_RE = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/;

/**
 * The plan's AI replies are used up: never leave the visitor without an answer.
 * The first time, the chat goes to a person and the visitor is told so (and
 * asked for an email if we don't have one). After that the bot stays quiet and
 * the visitor's messages simply wait in the inbox. An email the visitor types
 * is saved on the conversation so the owner can reply.
 */
export async function replyWithoutAi(
  conversationId: string,
  conversation: { status: string; visitorEmail: string | null },
  message: string,
  reason: Exclude<HandoffReason, "requested" | "ai_unavailable">
): Promise<NextResponse> {
  let visitorEmail = conversation.visitorEmail;
  const typedEmail = typeof message === "string" ? message.match(EMAIL_RE)?.[0] : null;
  if (!visitorEmail && typedEmail) {
    visitorEmail = typedEmail.toLowerCase();
    await prisma.conversation
      .update({ where: { id: conversationId }, data: { visitorEmail } })
      .catch((error) => console.error("Could not save visitor email:", error));
  }

  const alreadyWaiting = conversation.status === "WAITING_FOR_HUMAN";
  const started = alreadyWaiting ? false : await handOffToHuman(conversationId, reason, message);

  if (!started) {
    if (typedEmail && !conversation.visitorEmail) {
      return saveBotReply(conversationId, `Thanks, we'll reply to ${visitorEmail} as well as here.`, false);
    }
    // Already with a person: no repeated bot message, the visitor's text waits in the inbox.
    return NextResponse.json({ aiPaused: true, response: "", cleanText: "", products: [], orders: [] });
  }

  const text = visitorEmail
    ? `Thanks for your message. Someone from our team will reply here as soon as they can, and can also reach you at ${visitorEmail}.`
    : "Thanks for your message. Someone from our team will reply here as soon as they can. If you'd like a reply by email too, type your email address here.";
  return saveBotReply(conversationId, text, true);
}

async function saveBotReply(conversationId: string, text: string, handedOff: boolean): Promise<NextResponse> {
  const saved = await prisma.message
    .create({ data: { conversationId, content: text, sender: "BOT", billable: false } })
    .catch(() => null);
  return NextResponse.json({
    response: text,
    cleanText: text,
    messageId: saved?.id ?? null,
    products: [],
    orders: [],
    humanAgentRequested: handedOff,
  });
}
