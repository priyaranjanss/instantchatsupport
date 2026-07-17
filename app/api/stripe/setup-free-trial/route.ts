import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { requireAuth } from "@/lib/middleware";
import { prisma } from "@/lib/prisma";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "", {
    apiVersion: "2023-10-16",
});

/**
 * FREE Trial için Stripe Setup Intent oluşturur
 * Kullanıcının kartını kaydeder ama ücretlendirmez
 */
export async function POST(request: NextRequest) {
    try {
        const user = requireAuth(request);

        // Check if trial is enabled
        const settings = await prisma.siteSettings.findFirst({
            orderBy: { createdAt: 'asc' },
            select: { trialEnabled: true }
        });

        if (settings && settings.trialEnabled === false) {
            return NextResponse.json(
                { error: "Free trial is currently disabled" },
                { status: 403 }
            );
        }
        // Kullanıcının zaten subscription'ı var mı kontrol et
        const existingSubscription = await prisma.subscription.findUnique({
            where: { userId: user.userId },
        });

        if (existingSubscription?.stripeCustomerId && existingSubscription.status !== "CANCELED") {
            return NextResponse.json(
                { error: "You already have an active subscription" },
                { status: 400 }
            );
        }

        // Stripe customer oluştur veya getir
        let customerId = existingSubscription?.stripeCustomerId;

        if (!customerId) {
            const customer = await stripe.customers.create({
                email: user.email,
                metadata: {
                    userId: user.userId,
                },
            });
            customerId = customer.id;
        }

        // FREE Trial için Checkout Session oluştur (setup mode)
        const session = await stripe.checkout.sessions.create({
            customer: customerId,
            mode: "setup",
            payment_method_types: ["card"],
            success_url: `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/onboarding/complete?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/onboarding/payment`,
            metadata: {
                userId: user.userId,
                flow: "free_trial_setup",
            },
        });

        // Subscription'ı güncelle (stripeCustomerId ekle)
        await prisma.subscription.upsert({
            where: { userId: user.userId },
            update: { stripeCustomerId: customerId },
            create: {
                userId: user.userId,
                stripeCustomerId: customerId,
                plan: "FREE",
                status: "TRIALING",
            },
        });

        return NextResponse.json({ url: session.url, sessionId: session.id });
    } catch (error: any) {
        console.error("Setup session error:", error);
        return NextResponse.json(
            { error: error.message || "Failed to create setup session" },
            { status: 500 }
        );
    }
}
