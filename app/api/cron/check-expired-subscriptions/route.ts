import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getStripe } from "@/lib/stripe-client";
import { assertCronAuthorized } from "@/lib/cron-auth";

// Vercel cron job için
export async function GET(request: NextRequest) {
  try {
    const authError = assertCronAuthorized(request);
    if (authError) return authError;

    const stripe = getStripe();

    // Süresi dolmuş abonelikleri bul
    const expiredSubscriptions = await prisma.subscription.findMany({
      where: {
        status: "ACTIVE",
        currentPeriodEnd: {
          lt: new Date(), // Şu anki tarihten küçük olanlar (süresi dolmuş)
        },
        stripeSubscriptionId: {
          not: null, // Stripe aboneliği olanlar
        },
      },
      include: {
        user: {
          select: {
            email: true,
            name: true,
          },
        },
      },
    });

    const updatedSubscriptions = [];

    for (const subscription of expiredSubscriptions) {
      try {
        // Stripe'dan abonelik durumunu kontrol et
        const stripeSubscription = await stripe.subscriptions.retrieve(
          subscription.stripeSubscriptionId!
        );

        // Stripe'da da süresi dolmuşsa, veritabanını güncelle
        if (stripeSubscription.status === "past_due" || stripeSubscription.status === "canceled") {
          await prisma.subscription.update({
            where: { id: subscription.id },
            data: {
              status: stripeSubscription.status === "past_due" ? "PAST_DUE" : "CANCELED",
              plan: "FREE",
            },
          });

          updatedSubscriptions.push({
            userId: subscription.userId,
            userEmail: subscription.user.email,
            userName: subscription.user.name,
            oldStatus: subscription.status,
            newStatus: stripeSubscription.status === "past_due" ? "PAST_DUE" : "CANCELED",
            expiredAt: subscription.currentPeriodEnd,
          });
        }
      } catch (error) {
        console.error(`Error checking subscription ${subscription.id}:`, error);
        
        // Stripe'dan bilgi alınamazsa, aboneliği iptal et
        await prisma.subscription.update({
          where: { id: subscription.id },
          data: {
            status: "CANCELED",
            plan: "FREE",
          },
        });

        updatedSubscriptions.push({
          userId: subscription.userId,
          userEmail: subscription.user.email,
          userName: subscription.user.name,
          oldStatus: subscription.status,
          newStatus: "CANCELED",
          expiredAt: subscription.currentPeriodEnd,
          error: "Stripe subscription not found",
        });
      }
    }

    return NextResponse.json({
      success: true,
      message: `Checked ${expiredSubscriptions.length} expired subscriptions`,
      updatedCount: updatedSubscriptions.length,
      updatedSubscriptions,
    });
  } catch (error: any) {
    console.error("Check expired subscriptions error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to check expired subscriptions" },
      { status: 500 }
    );
  }
}






















