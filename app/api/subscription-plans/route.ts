import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";

// GET - Fetch subscription plans (authenticated users can access)
export async function GET(request: NextRequest) {
  try {
    const token = request.headers.get("authorization")?.replace("Bearer ", "");
    
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const payload = verifyToken(token);
    if (!payload) {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });
    }

    // Get settings from database
    const settings = await prisma.siteSettings.findFirst();
    
    if (!settings || !settings.subscriptionPlans) {
      // Return default plans if not configured (matching homepage defaults)
      return NextResponse.json({
        subscriptionPlans: {
          STARTER: { 
            price: 29, 
            features: ["Advanced AI", "Live Support", "Basic Reports"], 
            stripePriceId: "",
            name: "Starter",
            description: null,
            limits: { maxChatbots: 3, maxConversationsPerMonth: 500, maxMessagesPerConversation: 500, maxAiResponsesPerMonth: 2000, maxLeadsPerMonth: 250 }
          },
          PROFESSIONAL: { 
            price: 79, 
            features: ["Premium AI", "Priority Support", "Advanced Reports", "Custom Training"], 
            stripePriceId: "",
            name: "Professional",
            description: null,
            limits: { maxChatbots: 10, maxConversationsPerMonth: 2000, maxMessagesPerConversation: 1000, maxAiResponsesPerMonth: 10000, maxLeadsPerMonth: 1000 }
          },
          ENTERPRISE: { 
            price: 199, 
            features: ["Custom AI Model", "VIP Support", "API Access", "Custom Integration"], 
            stripePriceId: "",
            name: "Enterprise",
            description: null,
            limits: { maxChatbots: -1, maxConversationsPerMonth: -1, maxMessagesPerConversation: -1, maxAiResponsesPerMonth: -1, maxLeadsPerMonth: -1 }
          },
        },
      });
    }

    // Return subscription plans with Stripe Price IDs
    return NextResponse.json({
      subscriptionPlans: settings.subscriptionPlans,
    });
  } catch (error) {
    console.error("Error fetching subscription plans:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}






