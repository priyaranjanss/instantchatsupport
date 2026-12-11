import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { assertCronAuthorized } from "@/lib/cron-auth";
import { sendPush } from "@/lib/push.server";

/**
 * Cron Job: rings the owner's phone again for every chat waiting for a person.
 *
 * A chat goes to a person (lib/handoff.ts) with one ring at once. If nobody takes
 * it over or replies, this rings again about every minute, up to MAX_RINGS times,
 * and the first missed ring also lands in the dashboard bell.
 *
 * Call it every minute with `Authorization: Bearer $CRON_SECRET`. On Vercel Hobby
 * a 1-minute cron is not allowed, so use an external pinger such as cron-job.org
 * (see md-files/INSTALLATION.md). Calling it more often is harmless: a chat rings
 * at most once per RING_EVERY_MS.
 */

export const maxDuration = 60;

const RING_EVERY_MS = 55_000;
const MAX_RINGS = 10;
const GIVE_UP_AFTER_MS = 6 * 60 * 60 * 1000;

async function run(request: NextRequest) {
  const authError = assertCronAuthorized(request);
  if (authError) return authError;

  const now = new Date();
  const due = await prisma.conversation.findMany({
    where: {
      status: "WAITING_FOR_HUMAN",
      assignedAgentId: null,
      handoffAt: { gte: new Date(now.getTime() - GIVE_UP_AFTER_MS) },
      ringCount: { lt: MAX_RINGS },
      lastRungAt: { lte: new Date(now.getTime() - RING_EVERY_MS) },
    },
    select: {
      id: true,
      visitorName: true,
      handoffAt: true,
      ringCount: true,
      lastRungAt: true,
      chatbot: { select: { userId: true, name: true } },
    },
    take: 200,
  });

  let rung = 0;
  for (const chat of due) {
    // Claim this ring: a second pinger running at the same moment sees count 0.
    const claimed = await prisma.conversation.updateMany({
      where: { id: chat.id, ringCount: chat.ringCount ?? 0, lastRungAt: chat.lastRungAt },
      data: { ringCount: { increment: 1 }, lastRungAt: now },
    });
    if (claimed.count === 0) continue;

    const waitedMin = Math.max(1, Math.round((now.getTime() - (chat.handoffAt?.getTime() ?? now.getTime())) / 60_000));
    const visitor = chat.visitorName || "A visitor";
    await sendPush([chat.chatbot.userId], {
      title: `${visitor} has waited ${waitedMin} min`,
      body: `Nobody has picked up this chat in ${chat.chatbot.name} yet. Tap to reply.`,
      url: `/dashboard/conversations?id=${encodeURIComponent(chat.id)}`,
      tag: `chat-${chat.id}`,
      requireInteraction: true,
      renotify: true,
    });

    if ((chat.ringCount ?? 0) === 0) {
      await prisma.notification
        .create({
          data: {
            userId: chat.chatbot.userId,
            type: "NEW_MESSAGE",
            title: "Missed chat",
            message: `${visitor} has been waiting over a minute in ${chat.chatbot.name}.`,
            conversationId: chat.id,
          },
        })
        .catch(() => null);
    }
    rung += 1;
  }

  return NextResponse.json({ checked: due.length, rung });
}

export const GET = run;
export const POST = run;
