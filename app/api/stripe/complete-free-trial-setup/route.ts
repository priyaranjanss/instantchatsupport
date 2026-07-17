import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { requireAuth } from "@/lib/middleware";
import { prisma } from "@/lib/prisma";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "", {
    apiVersion: "2023-10-16",
});

/**
 * FREE Trial kart setup tamamlandıktan sonra trial'ı başlatır
 */
export async function POST(request: NextRequest) {
    try {
        const user = requireAuth(request);
        const { sessionId } = await request.json();

        if (!sessionId) {
            return NextResponse.json(
                { error: "Session ID required" },
                { status: 400 }
            );
        }

        // Stripe session'ı doğrula
        const session = await stripe.checkout.sessions.retrieve(sessionId);

        if (session.metadata?.userId !== user.userId) {
            return NextResponse.json(
                { error: "Invalid session" },
                { status: 403 }
            );
        }

        if (session.status !== "complete") {
            return NextResponse.json(
                { error: "Payment setup not completed" },
                { status: 400 }
            );
        }

        // Setup Intent'ten payment method al
        const setupIntent = await stripe.setupIntents.retrieve(
            session.setup_intent as string
        );

        const paymentMethod = setupIntent.payment_method as string;

        if (!paymentMethod) {
            return NextResponse.json(
                { error: "No payment method found" },
                { status: 400 }
            );
        }

        // Payment method'u customer'a attach et
        await stripe.paymentMethods.attach(paymentMethod, {
            customer: session.customer as string,
        });

        // Default payment method olarak ayarla
        await stripe.customers.update(session.customer as string, {
            invoice_settings: {
                default_payment_method: paymentMethod,
            },
        });

        // FREE Trial başlat
        const now = new Date();

        // Fetch trial days from site settings
        const settings = await prisma.siteSettings.findFirst({
            orderBy: { createdAt: 'asc' },
            select: { trialDays: true }
        });
        const trialDays = settings?.trialDays || 14;

        const trialEnd = new Date(now.getTime() + trialDays * 24 * 60 * 60 * 1000);

        const subscription = await prisma.subscription.update({
            where: { userId: user.userId },
            data: {
                status: "TRIALING",
                plan: "FREE",
                stripeCustomerId: session.customer as string,
                currentPeriodStart: now,
                currentPeriodEnd: trialEnd,
            },
        });

        return NextResponse.json({
            success: true,
            subscription,
            message: "FREE trial started successfully",
        });
    } catch (error: any) {
        console.error("Complete setup error:", error);
        return NextResponse.json(
            { error: error.message || "Failed to complete setup" },
            { status: 500 }
        );
    }
}
