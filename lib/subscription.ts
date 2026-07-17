import { NextRequest, NextResponse } from "next/server";
import { prisma } from "./prisma";
import { requireAuth } from "./middleware";

// Abonelik durumunu kontrol eden middleware
export async function requireSubscription(
  request: NextRequest,
  minimumPlan: "STARTER" | "PROFESSIONAL" | "ENTERPRISE" = "STARTER"
) {
  try {
    // Önce kullanıcı kimlik doğrulaması yap
    const user = requireAuth(request);
    
    // Kullanıcının aboneliğini kontrol et
    const subscription = await prisma.subscription.findUnique({
      where: { userId: user.userId },
    });
    
    // Abonelik yoksa
    if (!subscription) {
      return NextResponse.json(
        { error: "This feature requires a paid subscription" },
        { status: 403 }
      );
    }
    
    // Plan seviyesini kontrol et
    const planLevels: Record<string, number> = {
      STARTER: 1,
      PROFESSIONAL: 2,
      ENTERPRISE: 3,
    };
    
    const userPlanLevel = planLevels[subscription.plan] || 0;
    const requiredPlanLevel = planLevels[minimumPlan] || 0;
    
    if (userPlanLevel < requiredPlanLevel) {
      return NextResponse.json(
        { 
          error: `This feature requires a ${minimumPlan} subscription or higher`,
          currentPlan: subscription.plan,
          requiredPlan: minimumPlan
        },
        { status: 403 }
      );
    }
    
    // Abonelik aktif mi kontrol et
    if (subscription.status !== "ACTIVE" && subscription.status !== "TRIALING") {
      return NextResponse.json(
        { 
          error: "Your subscription is not active",
          status: subscription.status
        },
        { status: 403 }
      );
    }
    
    return user;
  } catch (error) {
    // requireAuth zaten hata fırlatacak, ama yine de kontrol edelim
    if (error instanceof Error) {
      return NextResponse.json(
        { error: error.message },
        { status: 401 }
      );
    }
    return NextResponse.json(
      { error: "Authentication required" },
      { status: 401 }
    );
  }
}

// Kullanıcının abonelik durumunu kontrol eden yardımcı fonksiyon
export async function checkSubscriptionAccess(
  userId: string,
  minimumPlan: "STARTER" | "PROFESSIONAL" | "ENTERPRISE" = "STARTER"
): Promise<{ 
  hasAccess: boolean;
  currentPlan?: string;
  status?: string;
  error?: string;
}> {
  try {
    const subscription = await prisma.subscription.findUnique({
      where: { userId },
    });
    
    if (!subscription) {
      return { 
        hasAccess: false,
        error: "No subscription found"
      };
    }
    
    // Plan seviyesini kontrol et
    const planLevels: Record<string, number> = {
      STARTER: 1,
      PROFESSIONAL: 2,
      ENTERPRISE: 3,
    };
    
    const userPlanLevel = planLevels[subscription.plan] || 0;
    const requiredPlanLevel = planLevels[minimumPlan] || 0;
    
    const hasAccess = 
      userPlanLevel >= requiredPlanLevel && 
      (subscription.status === "ACTIVE" || subscription.status === "TRIALING");
    
    return {
      hasAccess,
      currentPlan: subscription.plan,
      status: subscription.status,
      error: hasAccess ? undefined : "Subscription level or status is insufficient"
    };
  } catch (error) {
    return {
      hasAccess: false,
      error: "Error checking subscription"
    };
  }
}

// Plan limitlerini tanımlayan interface
export interface PlanLimits {
  maxChatbots: number; // -1 = unlimited
  maxConversationsPerMonth: number; // -1 = unlimited
  maxMessagesPerConversation?: number; // -1 = unlimited
  maxAiResponsesPerMonth?: number; // -1 = unlimited
  maxLeadsPerMonth?: number; // -1 = unlimited
}

// Varsayılan plan limitleri
const defaultPlanLimits: Record<string, PlanLimits> = {
  FREE: {
    maxChatbots: 1,
    maxConversationsPerMonth: 50,
    maxMessagesPerConversation: 100,
    maxAiResponsesPerMonth: 200,
    maxLeadsPerMonth: 25,
  },
  STARTER: {
    maxChatbots: 3,
    maxConversationsPerMonth: 500,
    maxMessagesPerConversation: 500,
    maxAiResponsesPerMonth: 2000,
    maxLeadsPerMonth: 250,
  },
  PROFESSIONAL: {
    maxChatbots: 10,
    maxConversationsPerMonth: 2000,
    maxMessagesPerConversation: 1000,
    maxAiResponsesPerMonth: 10000,
    maxLeadsPerMonth: 1000,
  },
  ENTERPRISE: {
    maxChatbots: -1, // Unlimited
    maxConversationsPerMonth: -1, // Unlimited
    maxMessagesPerConversation: -1, // Unlimited
    maxAiResponsesPerMonth: -1, // Unlimited
    maxLeadsPerMonth: -1, // Unlimited
  },
};

// Her plan için limitleri döndüren fonksiyon (veritabanından okur)
export async function getPlanLimits(plan: "FREE" | "STARTER" | "PROFESSIONAL" | "ENTERPRISE"): Promise<PlanLimits> {
  try {
    // Veritabanından site settings'i al
    const siteSettings = await prisma.siteSettings.findFirst();
    
    if (siteSettings?.subscriptionPlans) {
      const plans = siteSettings.subscriptionPlans as any;
      const planData = plans[plan];
      
      if (planData?.limits) {
        // Veritabanından gelen limitleri kullan
        return {
          maxChatbots: planData.limits.maxChatbots ?? defaultPlanLimits[plan].maxChatbots,
          maxConversationsPerMonth: planData.limits.maxConversationsPerMonth ?? defaultPlanLimits[plan].maxConversationsPerMonth,
          maxMessagesPerConversation: planData.limits.maxMessagesPerConversation ?? defaultPlanLimits[plan].maxMessagesPerConversation,
          maxAiResponsesPerMonth: planData.limits.maxAiResponsesPerMonth ?? defaultPlanLimits[plan].maxAiResponsesPerMonth,
          maxLeadsPerMonth: planData.limits.maxLeadsPerMonth ?? defaultPlanLimits[plan].maxLeadsPerMonth,
        };
      }
    }
    
    // Varsayılan limitleri döndür
    return defaultPlanLimits[plan] || defaultPlanLimits.FREE;
  } catch (error) {
    console.error("Error fetching plan limits from database:", error);
    // Hata durumunda varsayılan limitleri döndür
    return defaultPlanLimits[plan] || defaultPlanLimits.FREE;
  }
}

// Senkron versiyon (eski kod uyumluluğu için - varsayılan değerleri döndürür)
export function getPlanLimitsSync(plan: "FREE" | "STARTER" | "PROFESSIONAL" | "ENTERPRISE"): PlanLimits {
  return defaultPlanLimits[plan] || defaultPlanLimits.FREE;
}

// Kullanıcının chatbot limitini kontrol eden fonksiyon
export async function checkChatbotLimit(userId: string): Promise<{
  canCreate: boolean;
  currentCount: number;
  maxAllowed: number;
  plan: string;
  error?: string;
}> {
  try {
    const subscription = await prisma.subscription.findUnique({
      where: { userId },
    });

    if (!subscription) {
      return {
        canCreate: false,
        currentCount: 0,
        maxAllowed: 0,
        plan: "STARTER",
        error: "Abonelik bulunamadı",
      };
    }

    // Abonelik aktif mi kontrol et
    if (subscription.status !== "ACTIVE" && subscription.status !== "TRIALING") {
      return {
        canCreate: false,
        currentCount: 0,
        maxAllowed: 0,
        plan: subscription.plan,
        error: "Aboneliğiniz aktif değil",
      };
    }

    const limits = await getPlanLimits(subscription.plan as "FREE" | "STARTER" | "PROFESSIONAL" | "ENTERPRISE");
    const currentCount = await prisma.chatbot.count({
      where: { userId },
    });

    // Enterprise planında sınırsız
    if (limits.maxChatbots === -1) {
      return {
        canCreate: true,
        currentCount,
        maxAllowed: -1,
        plan: subscription.plan,
      };
    }

    const canCreate = currentCount < limits.maxChatbots;

    return {
      canCreate,
      currentCount,
      maxAllowed: limits.maxChatbots,
      plan: subscription.plan,
      error: canCreate ? undefined : `Plan limitinize ulaştınız. Maksimum ${limits.maxChatbots} chatbot oluşturabilirsiniz.`,
    };
  } catch (error) {
    return {
      canCreate: false,
      currentCount: 0,
      maxAllowed: 0,
      plan: "FREE",
      error: "Limit kontrolü sırasında bir hata oluştu",
    };
  }
}

// Kullanıcının aylık sohbet limitini kontrol eden fonksiyon
export async function checkConversationLimit(userId: string): Promise<{
  canCreate: boolean;
  currentCount: number;
  maxAllowed: number;
  plan: string;
  error?: string;
  resetDate?: Date;
}> {
  try {
    // userId kontrolü
    if (!userId) {
      return {
        canCreate: false,
        currentCount: 0,
        maxAllowed: 0,
        plan: "STARTER",
        error: "User ID is required",
      };
    }

    const subscription = await prisma.subscription.findUnique({
      where: { userId },
    });

    // Subscription yoksa veya aktif değilse FREE plan limitlerini uygula
    let plan: "FREE" | "STARTER" | "PROFESSIONAL" | "ENTERPRISE" = "FREE";
    
    if (subscription) {
      const isActive = subscription.status === "ACTIVE" || subscription.status === "TRIALING";
      // Abonelik aktifse planını kullan, değilse FREE plan limitlerini uygula
      plan = isActive ? (subscription.plan as "FREE" | "STARTER" | "PROFESSIONAL" | "ENTERPRISE") : "FREE";
    }

    const limits = await getPlanLimits(plan);

    // Enterprise planında sınırsız
    if (limits.maxConversationsPerMonth === -1) {
      return {
        canCreate: true,
        currentCount: 0,
        maxAllowed: -1,
        plan: plan,
      };
    }

    // Bu ayın başlangıcını hesapla
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

    // Kullanıcının bu ay oluşturduğu sohbet sayısını say
    const currentCount = await prisma.conversation.count({
      where: {
        chatbot: {
          userId,
        },
        createdAt: {
          gte: startOfMonth,
          lte: endOfMonth,
        },
      },
    });

    const canCreate = limits.maxConversationsPerMonth === -1 || currentCount < limits.maxConversationsPerMonth;

    return {
      canCreate,
      currentCount,
      maxAllowed: limits.maxConversationsPerMonth,
      plan: plan,
      error: canCreate ? undefined : `Aylık sohbet limitinize ulaştınız. Maksimum ${limits.maxConversationsPerMonth} sohbet oluşturabilirsiniz.`,
      resetDate: endOfMonth,
    };
  } catch (error) {
    return {
      canCreate: false,
      currentCount: 0,
      maxAllowed: 0,
      plan: "FREE",
      error: "Limit kontrolü sırasında bir hata oluştu",
    };
  }
}

// Kullanıcının aylık AI response limitini kontrol eden fonksiyon
export async function checkAiResponseLimit(userId: string): Promise<{
  canSend: boolean;
  currentCount: number;
  maxAllowed: number;
  plan: string;
  error?: string;
  resetDate?: Date;
}> {
  try {
    const subscription = await prisma.subscription.findUnique({
      where: { userId },
    });

    // Subscription yoksa veya aktif değilse FREE plan limitlerini uygula
    let plan: "FREE" | "STARTER" | "PROFESSIONAL" | "ENTERPRISE" = "FREE";
    
    if (subscription) {
      const isActive = subscription.status === "ACTIVE" || subscription.status === "TRIALING";
      // Abonelik aktifse planını kullan, değilse FREE plan limitlerini uygula
      plan = isActive ? (subscription.plan as "FREE" | "STARTER" | "PROFESSIONAL" | "ENTERPRISE") : "FREE";
    }

    const limits = await getPlanLimits(plan);

    // Enterprise planında sınırsız
    if (limits.maxAiResponsesPerMonth === -1 || !limits.maxAiResponsesPerMonth) {
      return {
        canSend: true,
        currentCount: 0,
        maxAllowed: -1,
        plan: plan,
      };
    }

    // Bu ayın başlangıcını hesapla
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

    // Kullanıcının bu ay gönderdiği AI response (BOT mesajları) sayısını say
    const currentCount = await prisma.message.count({
      where: {
        sender: "BOT",
        conversation: {
          chatbot: {
            userId,
          },
        },
        createdAt: {
          gte: startOfMonth,
          lte: endOfMonth,
        },
      },
    });

    const canSend = limits.maxAiResponsesPerMonth === -1 || currentCount < limits.maxAiResponsesPerMonth;

    return {
      canSend,
      currentCount,
      maxAllowed: limits.maxAiResponsesPerMonth || -1,
      plan: plan,
      error: canSend ? undefined : `Aylık AI response limitinize ulaştınız. Maksimum ${limits.maxAiResponsesPerMonth} AI response gönderebilirsiniz.`,
      resetDate: endOfMonth,
    };
  } catch (error) {
    return {
      canSend: false,
      currentCount: 0,
      maxAllowed: 0,
      plan: "FREE",
      error: "Limit kontrolü sırasında bir hata oluştu",
    };
  }
}

// Kullanıcının aylık lead limitini kontrol eden fonksiyon
export async function checkLeadLimit(userId: string): Promise<{
  canCreate: boolean;
  currentCount: number;
  maxAllowed: number;
  plan: string;
  error?: string;
  resetDate?: Date;
}> {
  try {
    const subscription = await prisma.subscription.findUnique({
      where: { userId },
    });

    // Subscription yoksa veya aktif değilse FREE plan limitlerini uygula
    let plan: "FREE" | "STARTER" | "PROFESSIONAL" | "ENTERPRISE" = "FREE";
    
    if (subscription) {
      const isActive = subscription.status === "ACTIVE" || subscription.status === "TRIALING";
      // Abonelik aktifse planını kullan, değilse FREE plan limitlerini uygula
      plan = isActive ? (subscription.plan as "FREE" | "STARTER" | "PROFESSIONAL" | "ENTERPRISE") : "FREE";
    }

    const limits = await getPlanLimits(plan);

    // Enterprise planında sınırsız
    if (limits.maxLeadsPerMonth === -1 || !limits.maxLeadsPerMonth) {
      return {
        canCreate: true,
        currentCount: 0,
        maxAllowed: -1,
        plan: plan,
      };
    }

    // Bu ayın başlangıcını hesapla
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

    // Kullanıcının bu ay oluşturduğu lead sayısını say
    const currentCount = await prisma.lead.count({
      where: {
        chatbot: {
          userId,
        },
        createdAt: {
          gte: startOfMonth,
          lte: endOfMonth,
        },
      },
    });

    const canCreate = limits.maxLeadsPerMonth === -1 || currentCount < limits.maxLeadsPerMonth;

    return {
      canCreate,
      currentCount,
      maxAllowed: limits.maxLeadsPerMonth || -1,
      plan: plan,
      error: canCreate ? undefined : `Aylık lead limitinize ulaştınız. Maksimum ${limits.maxLeadsPerMonth} lead oluşturabilirsiniz.`,
      resetDate: endOfMonth,
    };
  } catch (error) {
    return {
      canCreate: false,
      currentCount: 0,
      maxAllowed: 0,
      plan: "FREE",
      error: "Limit kontrolü sırasında bir hata oluştu",
    };
  }
}

// Kullanıcının mesaj limitini kontrol eden fonksiyon (bir sohbet içinde)
export async function checkMessageLimit(
  userId: string,
  conversationId: string
): Promise<{
  canSend: boolean;
  currentCount: number;
  maxAllowed: number;
  plan: string;
  error?: string;
}> {
  try {
    const subscription = await prisma.subscription.findUnique({
      where: { userId },
    });

    if (!subscription) {
      return {
        canSend: false,
        currentCount: 0,
        maxAllowed: 0,
        plan: "STARTER",
        error: "Abonelik bulunamadı",
      };
    }

    const limits = await getPlanLimits(subscription.plan as "FREE" | "STARTER" | "PROFESSIONAL" | "ENTERPRISE");

    // Enterprise planında sınırsız
    if (limits.maxMessagesPerConversation === -1) {
      return {
        canSend: true,
        currentCount: 0,
        maxAllowed: -1,
        plan: subscription.plan,
      };
    }

    // Bu sohbetteki mesaj sayısını say
    const currentCount = await prisma.message.count({
      where: {
        conversationId,
      },
    });

    const canSend = currentCount < (limits.maxMessagesPerConversation || 100);

    return {
      canSend,
      currentCount,
      maxAllowed: limits.maxMessagesPerConversation || 100,
      plan: subscription.plan,
      error: canSend ? undefined : `Bu sohbet için mesaj limitinize ulaştınız. Maksimum ${limits.maxMessagesPerConversation} mesaj gönderebilirsiniz.`,
    };
  } catch (error) {
    return {
      canSend: false,
      currentCount: 0,
      maxAllowed: 0,
      plan: "FREE",
      error: "Limit kontrolü sırasında bir hata oluştu",
    };
  }
}
