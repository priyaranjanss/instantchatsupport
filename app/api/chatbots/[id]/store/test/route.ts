import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/middleware";
import { jsonError, routeError } from "@/lib/api-route";
import { rateLimitKey, takeRateLimit } from "@/lib/rate-limit";
import { openSecret } from "@/lib/secret-box";
import { normalizeStoreUrl, wooCheckConnection } from "@/lib/woocommerce";

/**
 * "Test connection" for the WooCommerce settings. Uses the values typed in the
 * form, falling back to the saved password when the field was left blank.
 * Makes read-only calls only.
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await requireAuth(request);

    const limited = await takeRateLimit(rateLimitKey(request, `store-test:${user.userId}`), 10, 60_000);
    if (!limited.ok) return jsonError("Too many tests. Wait a minute and try again.", 429);

    const chatbot = await prisma.chatbot.findFirst({
      where: { id, userId: user.userId },
      select: { woocommerceDomain: true, woocommerceUsername: true, woocommerceAppPassword: true },
    });
    if (!chatbot) return jsonError("Chatbot not found", 404);

    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const typed = (key: string) => (typeof body[key] === "string" ? (body[key] as string).trim() : "");

    const baseUrl = normalizeStoreUrl(typed("storeBaseUrl") || chatbot.woocommerceDomain);
    const username = typed("storeApiUsername") || chatbot.woocommerceUsername || "";
    const typedPassword = typed("storeApiPassword");
    // The saved secret is only ever sent to the saved store with the saved key,
    // never to a different address typed into the form.
    const sameStore =
      baseUrl === normalizeStoreUrl(chatbot.woocommerceDomain) && username === (chatbot.woocommerceUsername || "");
    const password =
      typedPassword && typedPassword !== "********"
        ? typedPassword
        : sameStore
          ? openSecret(chatbot.woocommerceAppPassword)
          : null;

    if (!baseUrl) return jsonError("Enter your store URL (https://…)", 400);
    if (!username || !password) {
      return jsonError(sameStore ? "Enter the API key and secret" : "Enter the consumer secret again for the new store URL or key", 400);
    }

    const result = await wooCheckConnection({ baseUrl, username, password });
    return NextResponse.json(result);
  } catch (error) {
    return routeError("Store connection test error:", error, "Could not test the store connection");
  }
}
