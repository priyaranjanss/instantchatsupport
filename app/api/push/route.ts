import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/middleware";
import { jsonError, routeError } from "@/lib/api-route";
import { pushPublicKey, sendPush } from "@/lib/push.server";

const MAX_DEVICES_PER_USER = 10;

/** The VAPID public key the browser needs to subscribe. Null when push is not set up. */
export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth(request);
    const devices = await prisma.pushSubscription.count({ where: { userId: user.userId } });
    return NextResponse.json({ publicKey: pushPublicKey(), devices });
  } catch (error) {
    return routeError("Push key error:", error, "Failed to load push settings");
  }
}

/** Saves this device. Body: the browser's PushSubscription JSON. `test: true` also sends a test alert. */
export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth(request);
    const body = await request.json().catch(() => ({}));
    const endpoint = typeof body?.subscription?.endpoint === "string" ? body.subscription.endpoint : "";
    const p256dh = typeof body?.subscription?.keys?.p256dh === "string" ? body.subscription.keys.p256dh : "";
    const auth = typeof body?.subscription?.keys?.auth === "string" ? body.subscription.keys.auth : "";
    if (!/^https:\/\//.test(endpoint) || endpoint.length > 1000 || !p256dh || !auth) {
      return jsonError("Invalid push subscription", 400);
    }

    await prisma.pushSubscription.upsert({
      where: { endpoint },
      create: {
        userId: user.userId,
        endpoint,
        p256dh,
        auth,
        userAgent: request.headers.get("user-agent")?.slice(0, 300) ?? null,
      },
      update: { userId: user.userId, p256dh, auth, failures: 0 },
    });

    // Keep the newest devices only.
    const all = await prisma.pushSubscription.findMany({
      where: { userId: user.userId },
      orderBy: { createdAt: "desc" },
      select: { id: true },
    });
    if (all.length > MAX_DEVICES_PER_USER) {
      await prisma.pushSubscription.deleteMany({ where: { id: { in: all.slice(MAX_DEVICES_PER_USER).map((d) => d.id) } } });
    }

    let delivered = 0;
    if (body?.test) {
      delivered = await sendPush([user.userId], {
        title: "Alerts are on",
        body: "This is how a waiting chat will ring on this device.",
        url: "/dashboard/conversations",
        tag: "ics-test",
      });
    }
    return NextResponse.json({ success: true, delivered });
  } catch (error) {
    return routeError("Push subscribe error:", error, "Failed to turn on alerts");
  }
}

/** Removes this device. Body: { endpoint }. */
export async function DELETE(request: NextRequest) {
  try {
    const user = await requireAuth(request);
    const body = await request.json().catch(() => ({}));
    const endpoint = typeof body?.endpoint === "string" ? body.endpoint : "";
    if (endpoint) {
      await prisma.pushSubscription.deleteMany({ where: { endpoint, userId: user.userId } });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    return routeError("Push unsubscribe error:", error, "Failed to turn off alerts");
  }
}
