import { NextRequest, NextResponse } from "next/server";
import { prisma } from "./prisma";
import { handleCors } from "./cors";
import { isOriginAllowed } from "./widget-origin";

interface WidgetSecurityResult {
  isValid: boolean;
  chatbot?: any;
  error?: string;
  statusCode?: number;
}

/**
 * Widget security check - Chatbot active status check
 *
 * `knownChatbot` lets a route that already loaded the record (through a
 * conversation relation, for example) skip the lookup. Every round trip here is
 * a round trip to the database, and the widget makes them on every poll tick.
 */
export async function validateWidgetRequest(
  request: NextRequest,
  chatbotId: string,
  knownChatbot?: any | null
): Promise<WidgetSecurityResult> {
  try {
    // Chatbot'u bul
    const chatbot = knownChatbot !== undefined && knownChatbot !== null
      ? knownChatbot
      : await prisma.chatbot.findUnique({
          where: { id: chatbotId },
          select: {
            id: true,
            name: true,
            websiteUrl: true,
            welcomeMessage: true,
            aiEnabled: true,
            aiInstructions: true,
            responseStyle: true,
            mode: true,
            isActive: true,
            domains: true,
            primaryColor: true,
            position: true,
            appearanceSettings: true,
            userId: true, // Required for subscription check
            woocommerceEnabled: true,
            woocommerceDomain: true,
            woocommerceUsername: true,
            woocommerceAppPassword: true,
            actionsPilot: true,
          },
        });

    if (!chatbot || !chatbot.isActive) {
      return {
        isValid: false,
        error: "Chatbot not found or inactive",
        statusCode: 404,
      };
    }

    if (
      process.env.NODE_ENV !== "production" &&
      (process.env.DISABLE_CORS_CHECK === "true" || process.env.DISABLE_CORS_CHECK === "1")
    ) {
      return {
        isValid: true,
        chatbot,
      };
    }

    const origin = request.headers.get("origin") || request.headers.get("referer");
    const isDev = process.env.NODE_ENV === "development";

    if (!origin) {
      if (isDev) return { isValid: true, chatbot };
      return { isValid: false, error: "Missing request origin", statusCode: 403 };
    }

    // Same rule as the CORS headers (lib/widget-origin.ts): empty Website = any site.
    if (isDev || isOriginAllowed(chatbot, origin)) {
      return { isValid: true, chatbot };
    }

    return {
      isValid: false,
      error: "This chatbot is not allowed on this domain",
      statusCode: 403,
    };
  } catch (error: any) {
    console.error("Widget security validation error:", error);
    return {
      isValid: false,
      error: "Security validation failed",
      statusCode: 500,
    };
  }
}

/**
 * Quick response with widget security check
 */
export async function validateWidgetRequestWithResponse(
  request: NextRequest,
  chatbotId: string,
  knownChatbot?: any | null
): Promise<{ response: NextResponse | null; chatbot: any | null }> {
  const validation = await validateWidgetRequest(request, chatbotId, knownChatbot);

  if (!validation.isValid) {
    const response = NextResponse.json(
      { error: validation.error },
      { status: validation.statusCode || 403 }
    );
    handleCors(response);
    // The widget runs on other sites and must be able to read not-found and
    // inactive errors. The body is only an error string.
    const origin = request.headers.get("origin");
    response.headers.set("Access-Control-Allow-Origin", origin || "*");
    return { response, chatbot: null };
  }

  return { response: null, chatbot: validation.chatbot };
}

