import crypto from "crypto";

/** What the visitor must prove before any order is disclosed. */
export type BuyerClaim = {
  orderNumber: string | null;
  email: string | null;
  last4: string | null;
  pin: string | null;
};

/** The only order fields the matcher needs. Nothing else is read. */
export type OrderIdentity = {
  number: string;
  email: string;
  phoneDigits: string;
  pin: string;
};

export type WooVisitorClaims = {
  chatbotId: string;
  email: string;
  exp: number;
};

export const WOO_ASK_DETAILS =
  "To look up an order, send the order number or the checkout email, and either the last 4 digits of the phone number on the order or the delivery PIN.";

export const WOO_NO_MATCH = "Those details did not match an order.";

export const WOO_LOCKED =
  "Order lookup is paused after several attempts that did not match. Please try again later.";

export const WOO_STORE_UNAVAILABLE = "I couldn't look up orders just now. Please try again in a little while.";

const TOKEN_TTL_MS = 15 * 60 * 1000;
const CLOCK_SKEW_MS = 60 * 1000;
const EMAIL = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i;

export function emptyBuyerClaim(): BuyerClaim {
  return { orderNumber: null, email: null, last4: null, pin: null };
}

export function claimIsComplete(claim: BuyerClaim): boolean {
  return Boolean((claim.orderNumber || claim.email) && (claim.last4 || claim.pin));
}

/** Pulls one claim out of a single message. Unlabelled numbers are ignored. */
export function parseBuyerClaim(text: string): BuyerClaim {
  const source = String(text || "").slice(0, 2000);
  const emailMatch = source.match(EMAIL)?.[0]?.toLowerCase() ?? null;
  const email = emailMatch && emailMatch.length <= 254 ? emailMatch : null;

  const pinRaw = source.match(
    /\b(?:delivery\s*pin|pin\s*code|pincode|pin|post\s*code|postcode|zip(?:\s*code)?|postal(?:\s*code)?)\b[^A-Z0-9]{0,12}([A-Z0-9][A-Z0-9 -]{2,11})/i
  )?.[1];
  const pin = pinRaw ? pinRaw.replace(/[\s-]+/g, "").toUpperCase() : null;
  const cleanPin = pin && pin.length >= 4 && pin.length <= 12 ? pin : null;

  const last4 = source.match(
    /\b(?:last\s*4|last\s+four|phone(?:\s*(?:number|no\.?|ending|ends))?(?:\s*with)?|mobile(?:\s*number)?)\b\D{0,20}(\d{4})\b/i
  )?.[1] ?? null;

  let withoutFactors = source;
  if (cleanPin) withoutFactors = withoutFactors.replace(pinRaw ?? cleanPin, " ");
  if (last4) withoutFactors = withoutFactors.replace(last4, " ");

  const orderRaw = withoutFactors.match(
    /\b(?:order\s*(?:number|no\.?|id|#)?|tracking\s*(?:number|no\.?)?|#)\s*#?\s*([A-Z0-9-]{3,32})\b/i
  )?.[1];
  const orderNumber = orderRaw && /^[A-Za-z0-9-]{3,32}$/.test(orderRaw) ? orderRaw.replace(/^#/, "") : null;

  return { orderNumber, email, last4, pin: cleanPin };
}

/** Later messages override earlier ones, and blank fields stay filled from older text. */
export function claimFromTexts(texts: string[]): BuyerClaim {
  const merged = emptyBuyerClaim();
  for (const text of texts) {
    const next = parseBuyerClaim(text);
    if (next.orderNumber) merged.orderNumber = next.orderNumber;
    if (next.email) merged.email = next.email;
    if (next.last4) merged.last4 = next.last4;
    if (next.pin) merged.pin = next.pin;
  }
  return merged;
}

export function identityFromOrder(order: {
  number?: string | number | null;
  id?: string | number | null;
  billing?: { email?: string | null; phone?: string | null; postcode?: string | null } | null;
}): OrderIdentity {
  return {
    number: String(order.number ?? order.id ?? "").replace(/^#/, "").trim(),
    email: String(order.billing?.email ?? "").trim().toLowerCase(),
    phoneDigits: String(order.billing?.phone ?? "").replace(/\D/g, ""),
    pin: String(order.billing?.postcode ?? "").replace(/[\s-]+/g, "").toUpperCase(),
  };
}

/**
 * (order number OR checkout email) AND (last 4 phone digits OR delivery PIN).
 * When the visitor supplies both identifiers, or both factors, each one must match.
 */
export function orderMatchesClaim(order: OrderIdentity, claim: BuyerClaim): boolean {
  if (!claimIsComplete(claim)) return false;

  const numberOk = Boolean(claim.orderNumber) && order.number.toLowerCase() === claim.orderNumber!.toLowerCase();
  const emailOk = Boolean(claim.email) && order.email === claim.email;
  const ids = claim.orderNumber && claim.email ? numberOk && emailOk : numberOk || emailOk;

  const phoneOk = Boolean(claim.last4) && order.phoneDigits.length >= 4 && order.phoneDigits.slice(-4) === claim.last4;
  const pinOk = Boolean(claim.pin) && order.pin.length > 0 && order.pin === claim.pin;
  const factors = claim.last4 && claim.pin ? phoneOk && pinOk : phoneOk || pinOk;

  return ids && factors;
}

function b64url(value: Buffer | string): string {
  return Buffer.from(value).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function b64urlDecode(value: string): Buffer {
  const pad = value.length % 4 === 0 ? "" : "=".repeat(4 - (value.length % 4));
  return Buffer.from(value.replace(/-/g, "+").replace(/_/g, "/") + pad, "base64");
}

/** HMAC-SHA256 of the payload. `exp` is a unix timestamp in seconds, at most 15 minutes ahead. */
export function signWooVisitorToken(claims: WooVisitorClaims, secret: string): string {
  const payload = b64url(JSON.stringify({
    chatbotId: claims.chatbotId,
    email: claims.email.trim().toLowerCase(),
    exp: claims.exp,
  }));
  const sig = b64url(crypto.createHmac("sha256", secret).update(payload).digest());
  return `${payload}.${sig}`;
}

export function readWooVisitorToken(
  token: string,
  secret: string,
  chatbotId: string,
  now = Date.now()
): { ok: true; email: string } | { ok: false } {
  if (!secret || typeof token !== "string" || token.length < 10 || token.length > 2000) return { ok: false };
  const parts = token.split(".");
  if (parts.length !== 2 || !parts[0] || !parts[1]) return { ok: false };
  const expected = b64url(crypto.createHmac("sha256", secret).update(parts[0]).digest());
  const given = Buffer.from(parts[1]);
  const wanted = Buffer.from(expected);
  if (given.length !== wanted.length || !crypto.timingSafeEqual(given, wanted)) return { ok: false };

  let claims: Partial<WooVisitorClaims>;
  try {
    claims = JSON.parse(b64urlDecode(parts[0]).toString("utf8")) as Partial<WooVisitorClaims>;
  } catch {
    return { ok: false };
  }
  if (typeof claims.email !== "string" || typeof claims.chatbotId !== "string" || typeof claims.exp !== "number") {
    return { ok: false };
  }
  if (claims.chatbotId !== chatbotId) return { ok: false };
  const expMs = claims.exp * 1000;
  if (!Number.isFinite(expMs) || expMs < now - CLOCK_SKEW_MS || expMs > now + TOKEN_TTL_MS + CLOCK_SKEW_MS) {
    return { ok: false };
  }
  const email = claims.email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return { ok: false };
  return { ok: true, email };
}
