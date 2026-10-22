/**
 * Optional store catalog helpers (products / orders).
 * Knowledge base remains the primary answer source when this is not configured.
 *
 * SECURITY: order data is PII. Any real connector implementation below must
 * only ever be reached through verifyOrderOwnership() at the call site in
 * app/api/ai/chat/route.ts — an order is shown only when the visitor proves
 * they know its billing email (plus, for email-only searches, one non-public
 * factor like the last 4 of the phone or the billing PIN). If you implement a
 * connector, keep these field accessors compatible with its order shape or
 * update them; failing to resolve a billing email must deny the lookup.
 */

export async function getChatbotProducts(
  message: string,
  domain?: string | null,
  username?: string | null,
  appPassword?: string | null,
  enabled?: boolean,
  openai?: any,
  aiModel?: string,
  gemini?: any,
  history?: any[]
): Promise<{ context: string; products: any[] }> {
  return { context: "", products: [] };
}

export async function searchOrdersByEmail(
  _domain: string,
  _username: string,
  _appPassword: string,
  _email: string
): Promise<any[]> {
  return [];
}

export async function getOrderByNumber(
  _domain: string,
  _username: string,
  _appPassword: string,
  _orderNumber: string
): Promise<any | null> {
  return null;
}

export function formatOrderForAI(_order: any): string {
  return "";
}

export interface OrderVerificationFactors {
  last4?: string;
  pin?: string;
}

function billingEmailOf(order: any): string {
  return String(order?.billing_email ?? order?.billing?.email ?? "").trim().toLowerCase();
}

function billingPhoneDigitsOf(order: any): string {
  return String(order?.billing_phone ?? order?.billing?.phone ?? "").replace(/\D/g, "");
}

function billingPinOf(order: any): string {
  return String(order?.billing_postcode ?? order?.billing?.postcode ?? order?.billing?.pin ?? "").trim();
}

/**
 * An order may only be disclosed when the visitor-provided billing email
 * matches the order exactly. When factors are supplied, one of them must also
 * match (used for email-only searches, where the email alone is not proof).
 */
export function verifyOrderOwnership(
  order: any,
  claimedEmail: string | null | undefined,
  factors?: OrderVerificationFactors | null
): boolean {
  const email = billingEmailOf(order);
  const claimed = String(claimedEmail ?? "").trim().toLowerCase();
  if (!email || !claimed || email !== claimed) return false;
  if (!factors || (!factors.last4 && !factors.pin)) return true;
  if (factors.last4 && billingPhoneDigitsOf(order).slice(-4) === factors.last4) return true;
  if (factors.pin && billingPinOf(order) === factors.pin) return true;
  return false;
}

/** Picks up an additional verification factor ("last 4 of phone …", "PIN 560001") from free text. */
export function extractVerificationFactors(text: string): OrderVerificationFactors | null {
  if (!text) return null;
  const last4 = text.match(/\b(?:last\s*4|last\s{0,3}four|phone\s*last)\D{0,6}(\d{4})\b/i)?.[1]
    ?? text.match(/\bphone\D{0,12}(\d{4})\b/i)?.[1];
  const pin = text.match(/\b(?:pin|postcode|zip\s*code|postal\s*code)\D{0,6}(\d{4,8})\b/i)?.[1];
  if (!last4 && !pin) return null;
  return { last4, pin };
}
