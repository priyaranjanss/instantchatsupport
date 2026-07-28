import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { requireAuth } from "@/lib/middleware";
import { prisma } from "@/lib/prisma";
import { jsonError, routeError } from "@/lib/api-route";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "", {
    apiVersion: "2023-10-16",
});

/**
 * Starts the trial after FREE Trial card setup is completed
 */
export async function POST(request: NextRequest) {
    try {
        const user = await requireAuth(request);
        const { sessionId } = await request.json();

        if (!sessionId) {
            return jsonError("Session ID required", 400);
        }

        const session = await stripe.checkout.sessions.retrieve(sessionId);

        if (session.metadata?.userId !== user.userId) {
            return jsonError("Invalid session", 403);
        }

        if (session.status !== "complete") {
            return jsonError("Payment setup not completed", 400);
        }

        const setupIntent = await stripe.setupIntents.retrieve(
            session.setup_intent as string
        );
        const paymentMethod = setupIntent.payment_method as string;

        if (!paymentMethod) {
            return jsonError("No payment method found", 400);
        }

        await stripe.paymentMethods.attach(paymentMethod, {
            customer: session.customer as string,
        });

        // Set as default so the first post-trial invoice can be charged
        await stripe.customers.update(session.customer as string, {
            invoice_settings: { default_payment_method: paymentMethod },
        });

        const now = new Date();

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
    } catch (error) {
        return routeError("Complete setup error:", error, "Failed to complete setup");
    }
}
