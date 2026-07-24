import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/middleware";
import { prisma } from "@/lib/prisma";
import checkoutNodeJssdk from '@paypal/checkout-server-sdk';
import { client } from "@/lib/paypal";

export async function POST(request: NextRequest) {
    try {
        const user = await requireAuth(request);
        const body = await request.json();
        const { orderId, planName: requestedPlanName } = body;

        console.log("PayPal Capture Request:", { orderId, requestedPlanName });

        if (!orderId) {
            return NextResponse.json({ error: "Order ID required" }, { status: 400 });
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

            // Update DB
            await prisma.subscription.upsert({
                where: { userId: user.userId },
                update: {
                    status: 'ACTIVE',
                    plan: planName as any,
                    paypalSubscriptionId: orderId, // Storing Order ID as ref since it's one-time for now
                    // Clearing Stripe fields or keeping them? Usually keep them if they switch back.
                    // But we should mark status as active.
                    currentPeriodStart: new Date(),
                    currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) // 30 days dummy
                },
                create: {
                    userId: user.userId,
                    status: 'ACTIVE',
                    plan: planName as any,
                    paypalSubscriptionId: orderId,
                    currentPeriodStart: new Date(),
                    currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
                }
            });

            return NextResponse.json({ success: true, status: capture.status });
        } else {
            return NextResponse.json({ error: "Payment not completed" }, { status: 400 });
        }

    } catch (error: any) {
        console.error("PayPal capture error:", error);
        return NextResponse.json(
            { error: error.message || "Failed to capture PayPal order" },
            { status: 500 }
        );
    }
}
