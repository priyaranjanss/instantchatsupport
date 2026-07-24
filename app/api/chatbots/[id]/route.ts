import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/middleware";
import { handleOptions, handleCors, handleOptionsWithChatbot, handleCorsWithChatbot } from "@/lib/cors";

/**
 * Extracts domain from websiteUrl and adds to domains array
 */
function extractDomainFromUrl(url: string | null | undefined): string | null {
  if (!url) return null;

  try {
    // Check URL format
    let urlObj: URL;
    if (url.startsWith('http://') || url.startsWith('https://')) {
      urlObj = new URL(url);
    } else {
      // Add https if no protocol
      urlObj = new URL(`https://${url}`);
    }

    // Remove www. prefix
    return urlObj.hostname.replace(/^www\./, '');
  } catch {
    // If URL cannot be parsed, treat as domain directly
    return url.replace(/^www\./, '').replace(/^https?:\/\//, '');
  }
}

/**
 * Merges websiteUrl with existing domains
 */
function mergeDomains(websiteUrl: string | null | undefined, existingDomains: string[] = []): string[] {
  const domainFromUrl = extractDomainFromUrl(websiteUrl);

  if (!domainFromUrl) {
    return existingDomains;
  }

  // Don't add domain if already in array
  const normalizedExisting = existingDomains.map(d => {
    try {
      if (d.startsWith('http://') || d.startsWith('https://')) {
        return new URL(d).hostname.replace(/^www\./, '');
      }
      return d.replace(/^www\./, '');
    } catch {
      return d.replace(/^www\./, '');
    }
  });

  if (normalizedExisting.includes(domainFromUrl)) {
    return existingDomains; // Already exists, no change
  }

  // Add new domain
  return [...existingDomains, domainFromUrl];
}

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
    const token = request.headers.get("authorization")?.replace("Bearer ", "");

    // If Authorization header exists, check user (for dashboard)
    if (token) {
      try {
        const user = await requireAuth(request);

        // Check if user owns this chatbot
        const chatbot = await prisma.chatbot.findFirst({
          where: {
            id: id,
            userId: user.userId,
          },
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
            mode: true,
            isActive: true,
            domains: true,
            appearanceSettings: true,
            woocommerceDomain: true,
            woocommerceUsername: true,
            woocommerceAppPassword: true,
            woocommerceEnabled: true,
            createdAt: true,
            updatedAt: true,
          },
        });

        if (!chatbot) {
          return NextResponse.json(
            { error: "Chatbot not found or you don't have access to it" },
            { status: 403 }
          );
        }

        const { toStoreConnector } = await import("@/lib/store-connector");
        const store = toStoreConnector(chatbot);
        return NextResponse.json({
          id: chatbot.id,
          name: chatbot.name,
          websiteUrl: chatbot.websiteUrl,
          welcomeMessage: chatbot.welcomeMessage,
          primaryColor: chatbot.primaryColor,
          position: chatbot.position,
          aiEnabled: chatbot.aiEnabled,
          aiModel: chatbot.aiModel,
          aiInstructions: chatbot.aiInstructions,
          mode: chatbot.mode,
          isActive: chatbot.isActive,
          domains: chatbot.domains,
          appearanceSettings: chatbot.appearanceSettings,
          createdAt: chatbot.createdAt,
          updatedAt: chatbot.updatedAt,
          ...store,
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
      const response = NextResponse.json(
        { error: "Chatbot not found" },
        { status: 404 }
      );
      return handleCorsWithChatbot(response, request, id);
    }

    // Public widget config — knowledge base only (no store-platform flags)
    const widgetResponse = {
      id: chatbot.id,
      name: chatbot.name,
      welcomeMessage: chatbot.welcomeMessage,
      primaryColor: chatbot.primaryColor,
      position: chatbot.position,
      aiEnabled: chatbot.aiEnabled,
      aiModel: chatbot.aiModel,
      aiInstructions: chatbot.aiInstructions,
      mode: chatbot.mode,
      isActive: chatbot.isActive,
      domains: chatbot.domains,
      appearanceSettings: chatbot.appearanceSettings,
    };

    const response = NextResponse.json(widgetResponse);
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
    const data = await request.json();

    const chatbot = await prisma.chatbot.findFirst({
      where: {
        id: id,
        userId: user.userId,
      },
    });

    if (!chatbot) {
      return NextResponse.json(
        { error: "Chatbot not found" },
        { status: 404 }
      );
    }

    // If websiteUrl is being updated, add to domains array
    const websiteUrl = data.websiteUrl !== undefined ? data.websiteUrl : chatbot.websiteUrl;
    const existingDomains = data.domains !== undefined ? data.domains : chatbot.domains;
    const domains = mergeDomains(websiteUrl, existingDomains);

    const { storeConnectorToPrisma, toStoreConnector } = await import("@/lib/store-connector");
    const storeData = storeConnectorToPrisma(data);

    const updated = await prisma.chatbot.update({
      where: { id: id },
      data: {
        name: data.name,
        websiteUrl: websiteUrl,
        welcomeMessage: data.welcomeMessage,
        primaryColor: data.primaryColor,
        position: data.position,
        aiEnabled: data.aiEnabled,
        aiModel: data.aiModel,
        aiInstructions: data.aiInstructions,
        woocommerceDomain:
          storeData.woocommerceDomain !== undefined
            ? storeData.woocommerceDomain
            : chatbot.woocommerceDomain,
        woocommerceUsername:
          storeData.woocommerceUsername !== undefined
            ? storeData.woocommerceUsername
            : chatbot.woocommerceUsername,
        woocommerceAppPassword:
          storeData.woocommerceAppPassword !== undefined
            ? storeData.woocommerceAppPassword
            : chatbot.woocommerceAppPassword,
        woocommerceEnabled:
          storeData.woocommerceEnabled !== undefined
            ? storeData.woocommerceEnabled
            : chatbot.woocommerceEnabled,
        mode: data.mode,
        domains: domains,
        isActive: data.isActive,
        appearanceSettings: data.appearanceSettings || null,
      },
    });

    return NextResponse.json({
      id: updated.id,
      name: updated.name,
      websiteUrl: updated.websiteUrl,
      welcomeMessage: updated.welcomeMessage,
      primaryColor: updated.primaryColor,
      position: updated.position,
      aiEnabled: updated.aiEnabled,
      aiModel: updated.aiModel,
      aiInstructions: updated.aiInstructions,
      mode: updated.mode,
      isActive: updated.isActive,
      domains: updated.domains,
      appearanceSettings: updated.appearanceSettings,
      createdAt: updated.createdAt,
      updatedAt: updated.updatedAt,
      ...toStoreConnector(updated),
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Chatbot could not be updated" },
      { status: error.message === "Unauthorized" ? 401 : 500 }
    );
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

    const chatbot = await prisma.chatbot.findFirst({
      where: {
        id: id,
        userId: user.userId,
      },
    });

    if (!chatbot) {
      return NextResponse.json(
        { error: "Chatbot not found" },
        { status: 404 }
      );
    }

    await prisma.chatbot.delete({
      where: { id: id },
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Chatbot could not be deleted" },
      { status: error.message === "Unauthorized" ? 401 : 500 }
    );
  }
}

