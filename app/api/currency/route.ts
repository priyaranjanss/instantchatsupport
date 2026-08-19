import { NextResponse } from "next/server";

/**
 * GET /api/currency
 * Returns the real-time USD → INR exchange rate using Yahoo Finance.
 * Free, no API key required.
 */
export async function GET() {
  try {
    const res = await fetch(
      "https://query1.finance.yahoo.com/v8/finance/chart/USDINR=X?interval=1d&range=1d",
      {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        },
        next: { revalidate: 300 }, // cache for 5 minutes
      }
    );

    if (!res.ok) {
      throw new Error(`Yahoo Finance returned ${res.status}`);
    }

    const data = await res.json();

    // Validate response structure
    if (!data.chart?.result?.[0]?.meta) {
      throw new Error("Unexpected Yahoo Finance response structure");
    }

    const meta = data.chart.result[0].meta;
    const rate = meta.regularMarketPrice;

    if (!rate || typeof rate !== "number") {
      throw new Error("INR rate not found in response");
    }

    const updatedAt = new Date(
      (meta.regularMarketTime || Date.now() / 1000) * 1000
    ).toISOString();

    return NextResponse.json({ rate, updatedAt });
  } catch (error: any) {
    console.error("Currency fetch error:", error.message);

    // Fallback to a recent approximate rate if API fails
    return NextResponse.json(
      { rate: 83.5, updatedAt: "fallback" },
      { status: 200 }
    );
  }
}
