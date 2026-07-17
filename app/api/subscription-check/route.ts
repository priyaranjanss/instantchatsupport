import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/middleware";
import { prisma } from "@/lib/prisma";
import { getStripe } from "@/lib/stripe-client";

export async function GET(request: NextRequest) {
  try {
    const stripe = getStripe();
    const user = requireAuth(request);

    // Kullanıcının aboneliğini kontrol et
    let subscription = await prisma.subscription.findUnique({
      where: { userId: user.userId },
    });

    if (!subscription) {
      return NextResponse.json({
        plan: null,
        status: null,
        hasAccess: false,
        currentPeriodEnd: null,
        isExpired: false,
        hasRealPayment: false,
        isTrial: false,
        message: "No active subscription found. Please select a plan."
      });
    }

    // Süresi dolmuş mu kontrol et
    const isExpired = subscription.currentPeriodEnd &&
      new Date() > new Date(subscription.currentPeriodEnd);

    // Eğer süresi dolmuşsa ve Stripe aboneliği varsa, Stripe'dan kontrol et
    if (isExpired && subscription.stripeSubscriptionId && subscription.status === "ACTIVE") {
      try {
        const stripeSubscription = await stripe.subscriptions.retrieve(subscription.stripeSubscriptionId);

        // Stripe'da da süresi dolmuşsa veya ödeme başarısızsa
        if (stripeSubscription.status === "past_due" || stripeSubscription.status === "canceled" ||
          stripeSubscription.status === "unpaid" || stripeSubscription.status === "incomplete_expired") {

          // Aboneliği FREE plana çevir
          subscription = await prisma.subscription.update({
            where: { id: subscription.id },
            data: {
              status: "CANCELED",
              plan: "FREE",
            },
          });
        }
      } catch (error) {
        console.error("Stripe subscription check error:", error);

        // Stripe'dan bilgi alınamazsa, aboneliği iptal et
        if (subscription.status === "ACTIVE") {
          subscription = await prisma.subscription.update({
            where: { id: subscription.id },
            data: {
              status: "CANCELED",
              plan: "FREE",
            },
          });
        }
      }
    }

    // Abonelik durumunu kontrol et
    // CANCELED olsa bile süresi dolmamışsa aktif sayılır (Grace Period)
    // Yeni süre kontrolü (güncellenmiş subscription için)
    const finalIsExpired = subscription.currentPeriodEnd &&
      new Date() > new Date(subscription.currentPeriodEnd);

    const isActive = subscription.status === "ACTIVE" ||
      subscription.status === "TRIALING" ||
      (subscription.status === "CANCELED" && !finalIsExpired);

    // Gerçek ödeme yapılmış mı kontrol et (Stripe subscription ID olmalı)
    // Ancak admin tarafından manuel verilen subscription'lar için stripeSubscriptionId olmayabilir
    const hasRealPayment = !!subscription.stripeSubscriptionId;

    // FREE plan hariç tüm planlar ücretli olmalı
    const isPaidPlan = subscription.plan !== "FREE";

    // Admin tarafından manuel verilen subscription kontrolü
    // Eğer status ACTIVE, plan FREE değil ve stripeSubscriptionId yoksa, admin tarafından verilmiş demektir
    const isAdminGranted = isActive && isPaidPlan && !hasRealPayment;

    // Erişim kontrolü: 
    // FREE plan: Sadece trial süresince (TRIALING) erişim var, bitince upgrade gerekir
    // Ücretli planlar: Aktif olmalı + (Gerçek ödeme VEYA admin grant) + Süresi dolmamış
    const hasAccess = subscription.plan === "FREE"
      ? isActive && !finalIsExpired  // FREE plan için basit kontrol
      : isActive && (hasRealPayment || isAdminGranted) && !finalIsExpired && isPaidPlan;

    return NextResponse.json({
      plan: subscription.plan,
      status: subscription.status,
      hasAccess,
      currentPeriodEnd: subscription.currentPeriodEnd,
      isExpired: finalIsExpired,
      hasRealPayment,
      isTrial: subscription.status === "TRIALING",
      // Trial bitmiş FREE kullanıcılara mesaj
      message: !hasAccess && subscription.plan === "FREE" && (finalIsExpired || subscription.status === "CANCELED")
        ? "Your free trial has ended. Please upgrade to a paid plan to continue using our services."
        : undefined,
    });
  } catch (error: any) {
    console.error("Subscription check error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to check subscription" },
      { status: 401 }
    );
  }
}
