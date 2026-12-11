import webpush from "web-push";
import { prisma } from "@/lib/prisma";

/**
 * Web push to the owner's phone or computer: the installed ICS inbox app, or any
 * browser where they turned alerts on. Needs VAPID keys (see .env.example):
 *   VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT (mailto: or https: URL).
 * Without them, push is skipped and email and in-app alerts still work.
 */

export type PushMessage = {
  title: string;
  body: string;
  /** Opened when the alert is tapped. */
  url: string;
  /** Alerts with the same tag replace each other instead of piling up. */
  tag: string;
  /** Keep the alert on screen until it is tapped (used for ringing). */
  requireInteraction?: boolean;
  /** Vibrate and sound again even when replacing an alert with the same tag. */
  renotify?: boolean;
};

let configured: boolean | null = null;

export function pushPublicKey(): string | null {
  return process.env.VAPID_PUBLIC_KEY?.trim() || null;
}

function ensureConfigured(): boolean {
  if (configured !== null) return configured;
  const publicKey = pushPublicKey();
  const privateKey = process.env.VAPID_PRIVATE_KEY?.trim();
  const subject = process.env.VAPID_SUBJECT?.trim() || "mailto:support@instantchatsupport.com";
  if (!publicKey || !privateKey) {
    configured = false;
    return false;
  }
  webpush.setVapidDetails(subject, publicKey, privateKey);
  configured = true;
  return true;
}

/** Sends to every device of each user. Never throws. Returns devices reached. */
export async function sendPush(userIds: string[], message: PushMessage): Promise<number> {
  if (!ensureConfigured() || userIds.length === 0) return 0;
  const subscriptions = await prisma.pushSubscription
    .findMany({ where: { userId: { in: [...new Set(userIds)] } } })
    .catch(() => []);
  if (subscriptions.length === 0) return 0;

  const payload = JSON.stringify(message);
  let reached = 0;
  await Promise.all(
    subscriptions.map(async (subscription) => {
      try {
        await webpush.sendNotification(
          { endpoint: subscription.endpoint, keys: { p256dh: subscription.p256dh, auth: subscription.auth } },
          payload,
          { TTL: 120, urgency: "high", topic: message.tag.slice(0, 32).replace(/[^A-Za-z0-9_-]/g, "") || undefined }
        );
        reached += 1;
        await prisma.pushSubscription
          .update({ where: { id: subscription.id }, data: { lastOkAt: new Date(), failures: 0 } })
          .catch(() => null);
      } catch (error) {
        const status = (error as { statusCode?: number })?.statusCode;
        // 404/410: the browser dropped this subscription. Remove it.
        if (status === 404 || status === 410 || subscription.failures >= 9) {
          await prisma.pushSubscription.delete({ where: { id: subscription.id } }).catch(() => null);
        } else {
          await prisma.pushSubscription
            .update({ where: { id: subscription.id }, data: { failures: { increment: 1 } } })
            .catch(() => null);
        }
      }
    })
  );
  return reached;
}
