import { prisma } from "@/lib/prisma";

/**
 * GA4 Measurement Protocol. No-ops unless both the measurement ID and
 * GA4_API_SECRET are set, so local and preview builds never call Google.
 */
export async function trackServerEvent(name: string, clientId: string) {
  const measurementId = process.env.NEXT_PUBLIC_GA_ID || process.env.GA_MEASUREMENT_ID;
  const apiSecret = process.env.GA4_API_SECRET;
  if (!measurementId || !apiSecret || !clientId) return;
  try {
    await fetch(
      `https://www.google-analytics.com/mp/collect?measurement_id=${encodeURIComponent(measurementId)}&api_secret=${encodeURIComponent(apiSecret)}`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          client_id: clientId,
          events: [{ name }],
        }),
      }
    );
  } catch (error) {
    console.error("GA4 event failed:", error);
  }
}

/** Fires once, when the first bot message is stored on a conversation. */
export async function recordFirstAiAnswer(conversationId: string) {
  try {
    const count = await prisma.message.count({ where: { conversationId, sender: "BOT" } });
    if (count !== 1) return;
    await trackServerEvent("first_ai_answer", conversationId);
  } catch (error) {
    console.error("First AI answer event failed:", error);
  }
}
