import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/middleware";
import { jsonError, routeError } from "@/lib/api-route";
import { createWooClient, wooConfigFromChatbot } from "@/lib/woocommerce";

/** Read-only check that the saved store credentials can list orders and products. */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await requireAuth(request);
    const chatbot = await prisma.chatbot.findFirst({
      where: { id, userId: user.userId },
      select: {
        woocommerceEnabled: true,
        woocommerceDomain: true,
        woocommerceUsername: true,
        woocommerceAppPassword: true,
      },
    });
    if (!chatbot) return jsonError("Chatbot not found", 404);

    const config = wooConfigFromChatbot({ ...chatbot, woocommerceEnabled: true });
    if (!config) {
      return jsonError("Save an https store URL, API username and API key first.", 400);
    }

    const check = await createWooClient(config).checkConnection();
    const message = check.ok
      ? `Connected. Currency ${check.currency || "unknown"}. Orders and products are readable.`
      : check.error || "The store could not be reached.";
    return NextResponse.json({
      ok: check.ok,
      canReadOrders: check.canReadOrders,
      canReadProducts: check.canReadProducts,
      currency: check.currency,
      message,
    });
  } catch (error) {
    return routeError("Store connection test:", error, "The store could not be checked");
  }
}
