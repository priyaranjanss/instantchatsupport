import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/middleware";
import { jsonError, routeError } from "@/lib/api-route";

/** Chatbots in the store actions pilot. */
export async function GET(request: NextRequest) {
  try {
    await requireSuperAdmin(request);
    const chatbots = await prisma.chatbot.findMany({
      where: { actionsPilot: true },
      select: { id: true, name: true, websiteUrl: true, user: { select: { email: true } } },
      orderBy: { name: "asc" },
    });
    return NextResponse.json({ chatbots });
  } catch (error) {
    return routeError("Pilot list error:", error);
  }
}

/** Add or remove a chatbot: { chatbotId, enabled }. Removing also switches its actions off. */
export async function PUT(request: NextRequest) {
  try {
    await requireSuperAdmin(request);
    const body = await request.json().catch(() => ({}));
    const chatbotId = typeof body?.chatbotId === "string" ? body.chatbotId.trim() : "";
    if (!chatbotId || typeof body.enabled !== "boolean") return jsonError("chatbotId and enabled are required", 400);
    const exists = await prisma.chatbot.count({ where: { id: chatbotId } });
    if (!exists) return jsonError("Chatbot not found", 404);
    await prisma.chatbot.update({ where: { id: chatbotId }, data: { actionsPilot: body.enabled } });
    if (!body.enabled) await prisma.actionPolicy.updateMany({ where: { chatbotId }, data: { mode: "off" } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return routeError("Pilot update error:", error);
  }
}
