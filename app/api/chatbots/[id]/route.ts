import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/middleware";
import { getTokenFromRequest } from "@/lib/auth-cookie";
import { jsonError, routeError } from "@/lib/api-route";
import { readJsonObject, INVALID_BODY_MESSAGE } from "@/lib/request-body";
import { validateChatbotSettings } from "@/lib/chatbot-input";
import { handleOptionsWithChatbot, handleCorsWithChatbot } from "@/lib/cors";
import { domainsForWebsite } from "@/lib/widget-origin";
import { DEFAULT_CHATBOT_APPEARANCE, normalizeChatbotName, resolveChatAccent } from "@/lib/chatbot-defaults";

const DASHBOARD_FIELDS = [
  "id", "name", "websiteUrl", "welcomeMessage", "aiEnabled",
  "aiInstructions", "mode", "responseStyle", "isActive", "domains",
  "createdAt", "updatedAt",
] as const;

// Public widget config: no prompts, domains, store-platform flags or timestamps
const WIDGET_FIELDS = [
  "id", "name", "welcomeMessage", "aiEnabled", "mode", "isActive",
] as const;

/** Copies only the whitelisted fields, preserving their declared key order. */
const pick = <K extends string>(source: Record<K, unknown>, fields: readonly K[]) =>
  Object.fromEntries(fields.map((field) => [field, source[field]]));

/** Stored appearance merged over the shipped defaults; unknown JSON shapes fall back. */
const storedAppearance = (stored: unknown) => ({
  ...DEFAULT_CHATBOT_APPEARANCE,
  ...(stored && typeof stored === "object" && !Array.isArray(stored)
    ? (stored as Record<string, string | number>)
    : {}),
});

const chatbotAppearance = (chatbot: { primaryColor: string | null; position: string | null; appearanceSettings: unknown }) => ({
  primaryColor: resolveChatAccent(chatbot.primaryColor),
  position: chatbot.position || DEFAULT_CHATBOT_APPEARANCE.position,
  appearanceSettings: storedAppearance(chatbot.appearanceSettings),
});

const findOwnedChatbot = (id: string, userId: string) =>
  prisma.chatbot.findFirst({ where: { id, userId } });

// OPTIONS handler for CORS
export async function OPTIONS(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  return handleOptionsWithChatbot(request, id);
}

// Get single chatbot
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const token = getTokenFromRequest(request);

    // If a cookie session exists, check user (for dashboard)
    if (token) {
      try {
        const user = await requireAuth(request);

        const chatbot = await prisma.chatbot.findFirst({
          where: { id, userId: user.userId },
          select: {
            id: true, name: true, websiteUrl: true, welcomeMessage: true, aiEnabled: true,
            aiInstructions: true, mode: true, responseStyle: true, isActive: true, domains: true,
            woocommerceDomain: true, woocommerceUsername: true, woocommerceAppPassword: true,
            woocommerceEnabled: true, primaryColor: true, position: true, appearanceSettings: true,
            createdAt: true, updatedAt: true,
          },
        });

        if (!chatbot) {
          return jsonError("Chatbot not found", 404);
        }

        const { toStoreConnector } = await import("@/lib/store-connector");
        return NextResponse.json({
          ...pick(chatbot, DASHBOARD_FIELDS),
          ...chatbotAppearance(chatbot),
          ...toStoreConnector(chatbot),
        });
      } catch (authError) {
        // If auth error, continue for widget
        // (Widget may not have token)
      }
    }

    // For widget: widget security check
    const { validateWidgetRequestWithResponse } = await import("@/lib/widget-security");
    const { response: securityResponse, chatbot } = await validateWidgetRequestWithResponse(
      request,
      id
    );

    if (securityResponse) {
      return securityResponse; // Security error
    }

    if (!chatbot) {
      return handleCorsWithChatbot(jsonError("Chatbot not found", 404), request, id);
    }

    // Widget config: stored appearance wins, legacy palettes normalize to the brand color
    const widgetConfig = {
      ...pick(chatbot, WIDGET_FIELDS),
      ...chatbotAppearance(chatbot),
    };

    const response = NextResponse.json(widgetConfig);
    return handleCorsWithChatbot(response, request, id);
  } catch (error: any) {
    const response = NextResponse.json(
      { error: error.message || "An error occurred" },
      { status: 500 }
    );
    return handleCorsWithChatbot(response, request, id);
  }
}

// Update chatbot
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await requireAuth(request);
    const data = await readJsonObject(request);
    if (!data) return jsonError(INVALID_BODY_MESSAGE, 400);

    const chatbot = await findOwnedChatbot(id, user.userId);
    if (!chatbot) return jsonError("Chatbot not found", 404);

    const settingsError = validateChatbotSettings(data);
    if (settingsError) return jsonError(settingsError, 400);

    // The Website field is the single source for allowed sites; `domains` is rebuilt from it so a
    // changed or cleared website takes effect immediately (no stale domains left behind).
    const websiteUrl =
      data.websiteUrl !== undefined
        ? typeof data.websiteUrl === "string" && data.websiteUrl.trim()
          ? data.websiteUrl.trim()
          : null
        : chatbot.websiteUrl;

    const { storeConnectorToPrisma, toStoreConnector, validateStoreConnector } = await import("@/lib/store-connector");
    const { normalizeStoreUrl } = await import("@/lib/woocommerce");
    const storeError = validateStoreConnector(data);
    if (storeError) return jsonError(storeError, 400);
    const storeData = storeConnectorToPrisma(data);

    let nameUpdate: { name: string } | Record<string, never> = {};
    if (data.name !== undefined) {
      const normalizedName = normalizeChatbotName(data.name);
      if ("error" in normalizedName) return jsonError(normalizedName.error, 400);
      nameUpdate = { name: normalizedName.name };
    }

    const updateData = {
      ...nameUpdate,
      ...(data.websiteUrl !== undefined && { websiteUrl }),
      ...(data.welcomeMessage !== undefined && { welcomeMessage: data.welcomeMessage as string }),
      ...(data.aiEnabled !== undefined && { aiEnabled: data.aiEnabled as boolean }),
      ...(data.aiInstructions !== undefined && { aiInstructions: data.aiInstructions as string }),
      ...(data.mode !== undefined && { mode: data.mode as string }),
      ...(data.responseStyle !== undefined && { responseStyle: data.responseStyle as string }),
      ...(data.isActive !== undefined && { isActive: data.isActive as boolean }),
      ...((data.websiteUrl !== undefined || data.domains !== undefined) && { domains: domainsForWebsite(websiteUrl) }),
      ...(storeData.woocommerceDomain !== undefined && { woocommerceDomain: storeData.woocommerceDomain }),
      ...(storeData.woocommerceUsername !== undefined && { woocommerceUsername: storeData.woocommerceUsername }),
      ...(storeData.woocommerceAppPassword !== undefined && { woocommerceAppPassword: storeData.woocommerceAppPassword }),
      // A saved secret never follows a changed store URL or key: the owner re-enters it.
      ...(storeData.woocommerceAppPassword === undefined &&
        ((storeData.woocommerceDomain !== undefined &&
          storeData.woocommerceDomain !== (normalizeStoreUrl(chatbot.woocommerceDomain) ?? null)) ||
          (storeData.woocommerceUsername !== undefined && storeData.woocommerceUsername !== chatbot.woocommerceUsername)) && {
          woocommerceAppPassword: null,
        }),
      ...(storeData.woocommerceEnabled !== undefined && { woocommerceEnabled: storeData.woocommerceEnabled }),
    };

    const updated = await prisma.chatbot.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json({
      ...pick(updated, DASHBOARD_FIELDS),
      ...toStoreConnector(updated),
    });
  } catch (error) {
    return routeError("Update chatbot error:", error, "Chatbot could not be updated");
  }
}

// Delete chatbot
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const user = await requireAuth(request);

    const chatbot = await findOwnedChatbot(id, user.userId);
    if (!chatbot) return jsonError("Chatbot not found", 404);

    await prisma.chatbot.delete({ where: { id } });

    return NextResponse.json({ success: true });
  } catch (error) {
    return routeError("Delete chatbot error:", error, "Chatbot could not be deleted");
  }
}
