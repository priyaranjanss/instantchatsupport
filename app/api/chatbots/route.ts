import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/middleware";
import { jsonError, routeError } from "@/lib/api-route";
import { readJsonObject, INVALID_BODY_MESSAGE } from "@/lib/request-body";
import { validateChatbotSettings } from "@/lib/chatbot-input";
import { checkChatbotLimit } from "@/lib/subscription";
import { domainsForWebsite } from "@/lib/widget-origin";
import { DEFAULT_CHATBOT_APPEARANCE, DEFAULT_CHATBOT_PRIMARY_COLOR, normalizeChatbotName } from "@/lib/chatbot-defaults";
import { getChatModel } from "@/lib/ai-config";

// Get all chatbots for user
export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth(request);

    const chatbots = await prisma.chatbot.findMany({
      where: { userId: user.userId },
      include: { _count: { select: { conversations: true } } },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(
      chatbots.map(({ woocommerceAppPassword, ...chatbot }) => ({
        ...chatbot,
        storeApiPasswordSet: !!woocommerceAppPassword,
      }))
    );
  } catch (error) {
    return routeError("Get chatbots error:", error, "An error occurred");
  }
}

// Create new chatbot
export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth(request);
    const data = await readJsonObject(request);
    if (!data) return jsonError(INVALID_BODY_MESSAGE, 400);
    const settingsError = validateChatbotSettings(data);
    if (settingsError) return jsonError(settingsError, 400);

    const limitCheck = await checkChatbotLimit(user.userId);
    if (!limitCheck.canCreate) {
      return NextResponse.json(
        {
          error: limitCheck.error || "You have reached your chatbot limit",
          limitInfo: {
            currentCount: limitCheck.currentCount,
            maxAllowed: limitCheck.maxAllowed,
            plan: limitCheck.plan,
          }
        },
        { status: 403 }
      );
    }

    const websiteUrl = typeof data.websiteUrl === "string" && data.websiteUrl.trim() ? data.websiteUrl.trim() : null;
    const normalizedName = normalizeChatbotName(data.name);
    if ("error" in normalizedName) return jsonError(normalizedName.error, 400);

    const chatbot = await prisma.chatbot.create({
      data: {
        userId: user.userId,
        name: normalizedName.name,
        websiteUrl,
        welcomeMessage: (data.welcomeMessage as string | undefined) || "Hello! How can I help you?",
        // Appearance is defined in code only — always store the code defaults
        primaryColor: DEFAULT_CHATBOT_PRIMARY_COLOR,
        position: String(DEFAULT_CHATBOT_APPEARANCE.position),
        aiEnabled: (data.aiEnabled as boolean | undefined) ?? true,
        aiModel: getChatModel(),
        aiInstructions: (data.aiInstructions as string | undefined) || "You are a helpful customer support assistant.",
        domains: domainsForWebsite(websiteUrl),
        appearanceSettings: DEFAULT_CHATBOT_APPEARANCE,
      },
    });

    return NextResponse.json(chatbot);
  } catch (error) {
    return routeError("Create chatbot error:", error, "Chatbot could not be created");
  }
}
