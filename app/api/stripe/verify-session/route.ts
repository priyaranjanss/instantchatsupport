import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/middleware";
import { prisma } from "@/lib/prisma";
import { getStripe } from "@/lib/stripe-client";

export async function GET(request: NextRequest) {
  try {
    const stripe = getStripe();
    // Kullanıcı kimlik doğrulaması
    const user = requireAuth(request);

    // URL'den session_id parametresini al
    const url = new URL(request.url);
    const sessionId = url.searchParams.get("session_id");

    if (!sessionId) {
      return NextResponse.json(
        { error: "Session ID is required" },
        { status: 400 }
      );
    }

    // Stripe'dan session'ı doğrula
    const session = await stripe.checkout.sessions.retrieve(sessionId);

    // Session'ın tamamlandığını ve doğru kullanıcıya ait olduğunu kontrol et
    if (session.status !== "complete") {
      return NextResponse.json(
        { error: "Payment session is not complete" },
        { status: 400 }
      );
    }

    if (session.metadata?.userId !== user.userId) {
      return NextResponse.json(
        { error: "Session does not belong to this user" },
        { status: 403 }
      );
    }

    // Subscription'ı kontrol et
    if (!session.subscription) {
      return NextResponse.json(
        { error: "No subscription found in session" },
        { status: 400 }
      );
    }

    // Subscription bilgilerini getir
    const subscription = await stripe.subscriptions.retrieve(
      session.subscription as string
    );

    // Veritabanında subscription'ı güncelle (webhook'tan bağımsız olarak)
    await prisma.subscription.update({
      where: { userId: user.userId },
      data: {
        stripeSubscriptionId: subscription.id,
        stripePriceId: subscription.items.data[0].price.id,
        status: mapStripeStatusToPrisma(subscription.status),
        currentPeriodStart: new Date(subscription.current_period_start * 1000),
        currentPeriodEnd: new Date(subscription.current_period_end * 1000),
        plan: getPlanFromMetadata(session.metadata?.planName),
      },
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Verify session error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to verify session" },
      { status: 500 }
    );
  }
}



function mapStripeStatusToPrisma(status: string): "ACTIVE" | "CANCELED" | "PAST_DUE" | "TRIALING" {
  switch (status) {
    case "active":
      return "ACTIVE";
    case "trialing":
      return "TRIALING";
    case "past_due":
    case "unpaid":
      return "PAST_DUE";
    case "canceled":
      return "CANCELED";
    default:
      return "ACTIVE";
  }
}

function getPlanFromMetadata(planName?: string): "FREE" | "STARTER" | "PROFESSIONAL" | "ENTERPRISE" {
  switch (planName) {
    case "STARTER":
      return "STARTER";
    case "PROFESSIONAL":
      return "PROFESSIONAL";
    case "ENTERPRISE":
      return "ENTERPRISE";
    default:
      return "FREE";
  }
}
