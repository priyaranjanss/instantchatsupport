import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/middleware";
import { prisma } from "@/lib/prisma";
import checkoutNodeJssdk from '@paypal/checkout-server-sdk';
import { client } from "@/lib/paypal";
import { jsonError, routeError } from "@/lib/api-route";

export async function POST(request: NextRequest) {
    try {
        const user = await requireAuth(request);
        const { orderId, planName: requestedPlanName } = await request.json();

        console.log("PayPal Capture Request:", { orderId, requestedPlanName });

        if (!orderId) {
            return jsonError("Order ID required", 400);
        }

        const requestBody = new checkoutNodeJssdk.orders.OrdersCaptureRequest(orderId);
        requestBody.requestBody({});

        const response = await client.execute(requestBody);
        const capture = response.result as any;

        if (capture.status === 'COMPLETED') {
            const purchaseUnit = capture.purchase_units[0];

            // Determine plan name:
            // 1. Try to get from request body (most reliable from client state)
            // 2. Try to get from custom_id in PayPal order
            // 3. Fallback to PROFESSIONAL (only as last resort)

            let planName = requestedPlanName;

            if (!planName && purchaseUnit.custom_id) {
                try {
                    const customData = JSON.parse(purchaseUnit.custom_id);
                    planName = customData.planName;
                    console.log("Resolved planName from custom_id:", planName);
                } catch (e) {
                    console.warn("Failed to parse custom_id", e);
                }
            }

            if (!planName) {
                console.log("No planName found, falling back to PROFESSIONAL");
                planName = 'PROFESSIONAL'; // Default fallback
            }

            console.log("Final Plan Name to Update:", planName);

            // Stripe fields are intentionally left in place in case the user switches back.
            const subscriptionData = {
                status: 'ACTIVE' as const,
                plan: planName as any,
                paypalSubscriptionId: orderId, // Storing Order ID as ref since it's one-time for now
                currentPeriodStart: new Date(),
                currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days dummy
            };

            await prisma.subscription.upsert({
                where: { userId: user.userId },
                update: subscriptionData,
                create: { userId: user.userId, ...subscriptionData }
            });

            return NextResponse.json({ success: true, status: capture.status });
        } else {
            return jsonError("Payment not completed", 400);
        }
    } catch (error) {
        return routeError("PayPal capture error:", error, "Failed to capture PayPal order");
    }
}
