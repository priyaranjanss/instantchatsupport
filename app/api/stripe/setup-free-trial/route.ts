import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { requireAuth } from "@/lib/middleware";
import { prisma } from "@/lib/prisma";
import { jsonError, routeError } from "@/lib/api-route";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "", {
    apiVersion: "2023-10-16",
});

/**
 * Creates Stripe Setup Intent for FREE Trial
 * Saves user's card without charging
 */
export async function POST(request: NextRequest) {
    try {
        const user = await requireAuth(request);

        const settings = await prisma.siteSettings.findFirst({
            orderBy: { createdAt: 'asc' },
            select: { trialEnabled: true }
        });

        if (settings && settings.trialEnabled === false) {
            return jsonError("Free trial is currently disabled", 403);
        }

        const existingSubscription = await prisma.subscription.findUnique({
            where: { userId: user.userId },
        });

        if (existingSubscription?.stripeCustomerId && existingSubscription.status !== "CANCELED") {
            return jsonError("You already have an active subscription", 400);
        }

        let customerId = existingSubscription?.stripeCustomerId;

        if (!customerId) {
            const customer = await stripe.customers.create({
                email: user.email,
                metadata: { userId: user.userId },
            });
            customerId = customer.id;
        }

        const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

        // setup mode: collects the card without charging it
        const session = await stripe.checkout.sessions.create({
            customer: customerId,
            mode: "setup",
            payment_method_types: ["card"],
            success_url: `${appUrl}/onboarding/complete?session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: `${appUrl}/onboarding/payment`,
            metadata: {
                userId: user.userId,
                flow: "free_trial_setup",
            },
        });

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
    } catch (error) {
        return routeError("Setup session error:", error, "Failed to create setup session");
    }
}
