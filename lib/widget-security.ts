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
 * Widget güvenlik kontrolü - Chatbot aktiflik kontrolü
 */
export async function validateWidgetRequest(
  request: NextRequest,
  chatbotId: string
): Promise<WidgetSecurityResult> {
  try {
    // Chatbot'u bul (woocommerce ve shopify alanları dahil)
    const chatbot = await prisma.chatbot.findUnique({
      where: { id: chatbotId },
      select: {
        id: true,
        name: true,
        websiteUrl: true,
        welcomeMessage: true,
        primaryColor: true,
        position: true,
        aiEnabled: true,
        aiModel: true,
        aiInstructions: true,
        language: true,
        mode: true,
        isActive: true,
        domains: true,
        appearanceSettings: true,
        woocommerceDomain: true,
        woocommerceUsername: true,
        woocommerceAppPassword: true,
        woocommerceEnabled: true,
        shopifyStoreUrl: true, // SHOPIFY FIELD ADDED
        shopifyStorefrontAccessToken: true, // SHOPIFY FIELD ADDED
        shopifyAdminApiToken: true, // SHOPIFY ADMIN API TOKEN
        shopifyEnabled: true, // SHOPIFY FIELD ADDED
        userId: true, // Subscription kontrolü için gerekli
      },
    });

    if (!chatbot || !chatbot.isActive) {
      return {
        isValid: false,
        error: "Chatbot not found or inactive",
        statusCode: 404,
      };
    }

    // Domain kontrolü kaldırıldı - artık tüm domain'lerden erişim serbest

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
 * Widget güvenlik kontrolü ile hızlı response döndürme
 */
export async function validateWidgetRequestWithResponse(
  request: NextRequest,
  chatbotId: string
): Promise<{ response: NextResponse | null; chatbot: any | null }> {
  const validation = await validateWidgetRequest(request, chatbotId);

  if (!validation.isValid) {
    const response = NextResponse.json(
      { error: validation.error },
      { status: validation.statusCode || 403 }
    );
    return { response: handleCors(response), chatbot: null };
  }

  return { response: null, chatbot: validation.chatbot };
}

