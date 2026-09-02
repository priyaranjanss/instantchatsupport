import { NextRequest, NextResponse } from "next/server";
import { getRazorpay } from "@/lib/razorpay";
import { requireAuth } from "@/lib/middleware";
import { routeError } from "@/lib/api-route";

export async function POST(request: NextRequest) {
  try {
    await requireAuth(request);

    const body = await request.json();
    const { amount, currency, receipt } = body;

    if (!amount || typeof amount !== "number" || amount < 100) {
      return NextResponse.json(
        { error: "Amount must be at least 100 (paise)" },
        { status: 400 }
      );
    }

    if (!currency || typeof currency !== "string") {
      return NextResponse.json(
        { error: "Currency is required" },
        { status: 400 }
      );
    }

    const razorpay = getRazorpay();

    const order = await razorpay.orders.create({
      amount: Math.round(amount),
      currency: currency.toUpperCase(),
      receipt: receipt || `rcpt_${Date.now()}`,
    });

    return NextResponse.json({
      order_id: order.id,
      amount: order.amount,
      currency: order.currency,
    });
  } catch (error: any) {
    console.error("Razorpay create order error:", error);

    // 401 from Razorpay means bad API keys on the server, not an unauthenticated
    // user. Return 502 so FetchAuthGuard doesn't treat this as a session expiry.
    if (error.statusCode === 401) {
      return NextResponse.json(
        { error: "Razorpay authentication failed. Check your API keys." },
        { status: 502 }
      );
    }

    return routeError("Failed to create Razorpay order:", error, "Failed to create order");
  }
}
