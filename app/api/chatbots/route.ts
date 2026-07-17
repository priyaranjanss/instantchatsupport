import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/middleware";
import { checkChatbotLimit } from "@/lib/subscription";
import { DEFAULT_CHATBOT_APPEARANCE, DEFAULT_CHATBOT_PRIMARY_COLOR } from "@/lib/chatbot-defaults";

/**
 * websiteUrl'den domain'i çıkarır ve domains array'ine ekler
 */
function extractDomainFromUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  
  try {
    // URL formatını kontrol et
    let urlObj: URL;
    if (url.startsWith('http://') || url.startsWith('https://')) {
      urlObj = new URL(url);
    } else {
      // Protocol yoksa https ekle
      urlObj = new URL(`https://${url}`);
    }
    
    // www. önekini kaldır
    return urlObj.hostname.replace(/^www\./, '');
  } catch {
    // URL parse edilemezse, direkt olarak domain olarak kabul et
    return url.replace(/^www\./, '').replace(/^https?:\/\//, '');
  }
}

/**
 * websiteUrl ve mevcut domains'i birleştirir
 */
function mergeDomains(websiteUrl: string | null | undefined, existingDomains: string[] = []): string[] {
  const domainFromUrl = extractDomainFromUrl(websiteUrl);
  
  if (!domainFromUrl) {
    return existingDomains;
  }
  
  // Eğer domain zaten array'de varsa, tekrar ekleme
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
    return existingDomains; // Zaten var, değişiklik yok
  }
  
  // Yeni domain'i ekle
  return [...existingDomains, domainFromUrl];
}

// Get all chatbots for user
export async function GET(request: NextRequest) {
  try {
    const user = requireAuth(request);

    const chatbots = await prisma.chatbot.findMany({
      where: { userId: user.userId },
      include: {
        _count: {
          select: { conversations: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(chatbots);
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Bir hata oluştu" },
      { status: error.message === "Unauthorized" ? 401 : 500 }
    );
  }
}

// Create new chatbot
export async function POST(request: NextRequest) {
  try {
    const user = requireAuth(request);
    const data = await request.json();

    // Chatbot limitini kontrol et
    const limitCheck = await checkChatbotLimit(user.userId);
    
    if (!limitCheck.canCreate) {
      return NextResponse.json(
        { 
          error: limitCheck.error || "Chatbot limitinize ulaştınız",
          limitInfo: {
            currentCount: limitCheck.currentCount,
            maxAllowed: limitCheck.maxAllowed,
            plan: limitCheck.plan,
          }
        },
        { status: 403 }
      );
    }

    // websiteUrl varsa, otomatik olarak domains array'ine ekle
    const websiteUrl = data.websiteUrl || null;
    const domains = mergeDomains(websiteUrl, data.domains);

    const chatbot = await prisma.chatbot.create({
      data: {
        userId: user.userId,
        name: data.name,
        websiteUrl: websiteUrl,
        welcomeMessage: data.welcomeMessage || "Hello! How can I help you?",
        primaryColor: data.primaryColor || DEFAULT_CHATBOT_PRIMARY_COLOR,
        position: data.position || "bottom-right",
        aiEnabled: data.aiEnabled ?? true,
        aiModel: data.aiModel || "gpt-3.5-turbo",
        aiInstructions: data.aiInstructions || "You are a helpful customer support assistant.",
        domains: domains,
        appearanceSettings: data.appearanceSettings || DEFAULT_CHATBOT_APPEARANCE,
      },
    });

    return NextResponse.json(chatbot);
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Chatbot oluşturulamadı" },
      { status: error.message === "Unauthorized" ? 401 : 500 }
    );
  }
}
















