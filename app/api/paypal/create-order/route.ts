import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/middleware";
import { prisma } from "@/lib/prisma";
import checkoutNodeJssdk from '@paypal/checkout-server-sdk';
import { client } from "@/lib/paypal";

export async function POST(request: NextRequest) {
    try {
        const user = await requireAuth(request);
        const { planName, price } = await request.json();

        if (!planName) {
            return NextResponse.json({ error: "Plan name required" }, { status: 400 });
        }

        const requestBody = new checkoutNodeJssdk.orders.OrdersCreateRequest();
        requestBody.prefer("return=representation");
        requestBody.requestBody({
            intent: 'CAPTURE',
            purchase_units: [{
                amount: {
                    currency_code: 'USD',
                    value: price.toString()
                },
                description: `${planName} Subscription`,
                custom_id: JSON.stringify({
                    userId: user.userId,
                    planName: planName
                })
            }]
        });

        const response = await client.execute(requestBody);

        return NextResponse.json({
            id: (response.result as any).id,
            links: (response.result as any).links
        });

    } catch (error: any) {
        console.error("PayPal create order error:", error);
        return NextResponse.json(
            { error: error.message || "Failed to create PayPal order" },
            { status: 500 }
        );
    }
}
