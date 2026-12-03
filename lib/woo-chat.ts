import {
  claimFromTexts,
  claimIsComplete,
  identityFromOrder,
  orderMatchesClaim,
  readWooVisitorToken,
  WOO_ASK_DETAILS,
  WOO_LOCKED,
  WOO_NO_MATCH,
  WOO_STORE_UNAVAILABLE,
  type BuyerClaim,
} from "./woo-verify";
import { clearWooFailures, isWooLocked, recordWooFailure, wooLockKey } from "./woo-lockout";

export interface WooLockout {
  isLocked(key: string, now: number): Promise<boolean>;
  recordFailure(key: string, now: number): Promise<boolean>;
  clear(key: string): Promise<void>;
}

const serverLockout: WooLockout = {
  isLocked: (key, now) => isWooLocked(key, now),
  recordFailure: (key, now) => recordWooFailure(key, now),
  clear: (key) => clearWooFailures(key),
};
import { orderNoteForModel, toPublicOrder, toPublicProduct, type PublicOrderCard, type PublicProductCard } from "./woo-public";
import { createWooClient, wooConfigFromChatbot, type WooClient, type WooOrder } from "./woocommerce";

export type StoreChatbot = {
  id: string;
  woocommerceEnabled?: boolean | null;
  woocommerceDomain?: string | null;
  woocommerceUsername?: string | null;
  woocommerceAppPassword?: string | null;
};

export type StoreTurnInput = {
  chatbot: StoreChatbot;
  message: string;
  history?: Array<{ role?: string; content?: string }>;
  visitorToken?: string | null;
  conversationId?: string | null;
  clientKey: string;
  now?: number;
};

export type StoreTurnResult = {
  kind: "none" | "order" | "product";
  /** Safe sentence the model should say. Empty when there is nothing to add. */
  visitorMessage: string;
  /** Verified order summary for the model. Empty until the buyer check passes. */
  orderNote: string;
  orders: PublicOrderCard[];
  products: PublicProductCard[];
  productSearched: boolean;
};

const PRODUCT_HINT = /\b(product|products|price|buy|purchase|stock|available|catalogue|catalog|do you have|do you sell)\b/i;
const ORDER_HINT = /\b(order|orders|tracking|track|shipment|shipped|where is my)\b/i;

const EMPTY: StoreTurnResult = {
  kind: "none",
  visitorMessage: "",
  orderNote: "",
  orders: [],
  products: [],
  productSearched: false,
};

function userTexts(input: StoreTurnInput): string[] {
  const earlier = (input.history || [])
    .filter((turn) => turn.role === "user" && typeof turn.content === "string")
    .map((turn) => turn.content as string)
    .slice(-6);
  return [...earlier, input.message || ""];
}

function productQuery(message: string): string | null {
  if (!PRODUCT_HINT.test(message)) return null;
  const query = message.replace(/[^\p{L}\p{N}\s-]/gu, " ").replace(/\s+/g, " ").trim().slice(0, 80);
  return query.length >= 2 ? query : null;
}

function lockSubject(input: StoreTurnInput): string {
  if (input.conversationId) return `conversation:${input.conversationId}`;
  return `ip:${input.clientKey || "unknown"}`;
}

async function fail(lockout: WooLockout, key: string, now: number): Promise<StoreTurnResult> {
  const locked = await lockout.recordFailure(key, now);
  return { ...EMPTY, kind: "order", visitorMessage: locked ? WOO_LOCKED : WOO_NO_MATCH };
}

async function verifiedOrders(orders: WooOrder[], claim: BuyerClaim | null, trustedEmail: string | null): Promise<WooOrder[]> {
  if (trustedEmail) {
    return orders.filter((order) => {
      const identity = identityFromOrder(order);
      if (identity.email !== trustedEmail) return false;
      if (claim?.orderNumber && identity.number.toLowerCase() !== claim.orderNumber.toLowerCase()) return false;
      return true;
    });
  }
  if (!claim) return [];
  return orders.filter((order) => orderMatchesClaim(identityFromOrder(order), claim));
}

export async function resolveStoreTurn(
  input: StoreTurnInput,
  deps?: { client?: WooClient; lockout?: WooLockout }
): Promise<StoreTurnResult> {
  const config = wooConfigFromChatbot(input.chatbot);
  if (!config) return EMPTY;
  const woo = deps?.client ?? createWooClient(config);
  const lockout = deps?.lockout ?? serverLockout;
  const now = input.now ?? Date.now();
  const texts = userTexts(input);
  const claim = claimFromTexts(texts);
  const token = readWooVisitorToken(input.visitorToken || "", config.password, input.chatbot.id, now);
  const orderIntent = token.ok || ORDER_HINT.test(input.message || "") || claimIsComplete(claim) || Boolean(
    claim.orderNumber || claim.email || claim.last4 || claim.pin
  );

  if (!orderIntent) {
    const query = productQuery(input.message || "");
    if (!query) return EMPTY;
    const found = await woo.searchProducts(query);
    if (!found.ok) {
      return { ...EMPTY, kind: "product", productSearched: true, visitorMessage: "I couldn't check the store just now." };
    }
    const products = found.data.map(toPublicProduct).filter((item): item is PublicProductCard => item !== null).slice(0, 4);
    return {
      ...EMPTY,
      kind: "product",
      productSearched: true,
      products,
      visitorMessage: products.length ? "" : "No matching product was found in the store. Do not invent one.",
    };
  }

  const key = wooLockKey(input.chatbot.id, lockSubject(input));
  if (!token.ok && await lockout.isLocked(key, now)) {
    return { ...EMPTY, kind: "order", visitorMessage: WOO_LOCKED };
  }

  if (token.ok) {
    const listed = await woo.ordersByEmail(token.email);
    if (!listed.ok) return { ...EMPTY, kind: "order", visitorMessage: WOO_STORE_UNAVAILABLE };
    let rows = await verifiedOrders(listed.data, claim.orderNumber ? claim : null, token.email);
    if (claim.orderNumber && rows.length === 0) {
      const one = await woo.getOrder(claim.orderNumber);
      if (!one.ok) return { ...EMPTY, kind: "order", visitorMessage: WOO_STORE_UNAVAILABLE };
      rows = one.data ? await verifiedOrders([one.data], claim, token.email) : [];
    }
    if (rows.length === 0) {
      return { ...EMPTY, kind: "order", visitorMessage: WOO_NO_MATCH };
    }
    const cards = rows.slice(0, 3).map(toPublicOrder);
    return { ...EMPTY, kind: "order", orders: cards, orderNote: orderNoteForModel(cards) };
  }

  if (!claimIsComplete(claim)) {
    return { ...EMPTY, kind: "order", visitorMessage: WOO_ASK_DETAILS };
  }

  let candidates: WooOrder[] = [];
  if (claim.orderNumber) {
    const one = await woo.getOrder(claim.orderNumber);
    if (!one.ok) return { ...EMPTY, kind: "order", visitorMessage: WOO_STORE_UNAVAILABLE };
    if (one.data) candidates = [one.data];
  } else if (claim.email) {
    const listed = await woo.ordersByEmail(claim.email);
    if (!listed.ok) return { ...EMPTY, kind: "order", visitorMessage: WOO_STORE_UNAVAILABLE };
    candidates = listed.data;
  }

  const matched = await verifiedOrders(candidates, claim, null);
  if (matched.length === 0) return fail(lockout, key, now);
  await lockout.clear(key);
  const cards = matched.slice(0, 3).map(toPublicOrder);
  return { ...EMPTY, kind: "order", orders: cards, orderNote: orderNoteForModel(cards) };
}
