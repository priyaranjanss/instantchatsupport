import { NextRequest, NextResponse } from "next/server";
import { prisma } from "./prisma";
import { handleCors } from "./cors";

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
    const allowedHosts = new Set<string>();

    const rememberHost = (value?: string | null) => {
      if (!value) return;
      try {
        const raw = value.startsWith("http://") || value.startsWith("https://")
          ? value
          : `https://${value}`;
        allowedHosts.add(new URL(raw).hostname.replace(/^www\./, "").toLowerCase());
      } catch {
        // ignore malformed domain entries
      }
    };

    rememberHost(chatbot.websiteUrl);
    rememberHost(process.env.NEXT_PUBLIC_APP_URL);
    for (const domain of chatbot.domains || []) rememberHost(domain);

    const isDev = process.env.NODE_ENV === "development";

    if (!origin) {
      if (isDev) {
        return { isValid: true, chatbot };
      }
      return {
        isValid: false,
        error: "Missing request origin",
        statusCode: 403,
      };
    }

    try {
      const originHost = new URL(origin).hostname.replace(/^www\./, "").toLowerCase();

      if (isDev || allowedHosts.size === 0 || allowedHosts.has(originHost)) {
        return {
          isValid: true,
          chatbot,
        };
      }

      return {
        isValid: false,
        error: "This chatbot is not allowed on this domain",
        statusCode: 403,
      };
    } catch {
      if (isDev) return { isValid: true, chatbot };
      return {
        isValid: false,
        error: "Invalid request origin",
        statusCode: 403,
      };
    }

    return {
      isValid: true,
      chatbot,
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
    return { response: handleCors(response), chatbot: null };
  }

  return { response: null, chatbot: validation.chatbot };
}

