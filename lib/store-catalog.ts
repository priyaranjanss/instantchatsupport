/**
 * WooCommerce order and product helpers used by the chat route.
 *
 * Runs only when the owner has switched on "My store runs on WooCommerce" for the
 * chatbot and saved working credentials (see lib/woocommerce.ts).
 *
 * SECURITY: order data is PII. An order reaches the model or the visitor only
 * after verifyOrderOwnership() passes at the call site in
 * app/api/ai/chat/route.ts: the visitor must know the billing email, plus (for
 * email-only searches) one non-public factor such as the last 4 digits of the
 * phone or the billing PIN.
 */

import {
  wooGetOrder,
  wooOrdersByEmail,
  wooSearchProducts,
  wooStoreCurrency,
  type ProductSearch,
  type WooConfig,
  type WooOrder,
  type WooProduct,
} from "@/lib/woocommerce";

export type StoreIntent =
  | { intent: "order"; email: string | null; orderNumber: string | null }
  | { intent: "product"; search: ProductSearch }
  | { intent: "other" };

const EMAIL_RE = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/;
const SORTS = new Set(["popularity", "price", "price-desc", "date", "rating"]);

function cleanEmail(value: unknown): string | null {
  const match = typeof value === "string" ? value.match(EMAIL_RE) : null;
  return match ? match[0].toLowerCase() : null;
}

function cleanOrderNumber(value: unknown): string | null {
  const text = typeof value === "string" || typeof value === "number" ? String(value) : "";
  const clean = text.replace(/^#/, "").trim();
  return /^[A-Za-z0-9-]{1,32}$/.test(clean) ? clean : null;
}

function cleanPrice(value: unknown): number | undefined {
  const n = typeof value === "number" ? value : Number(String(value ?? "").replace(/[^\d.]/g, ""));
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

/**
 * One small model call that sorts a store message into order / product / other
 * and pulls out the details. Falls back to "other" on any failure.
 */
export async function classifyStoreIntent(
  chatClient: any,
  model: string,
  message: string,
  history: Array<{ role: string; content: string }> = []
): Promise<StoreIntent> {
  const recent = history
    .slice(-4)
    .map((m) => `${m.role === "user" ? "Customer" : "Assistant"}: ${String(m.content).slice(0, 300)}`)
    .join("\n");

  const prompt = `You route messages for an online store's support chat. Return ONLY a JSON object:
{
  "intent": "order" | "product" | "other",
  "email": string or null,          // only for "order"
  "orderNumber": string or null,    // only for "order"
  "keywords": string or null,       // only for "product": 1-4 words to search the catalogue, in the store's language
  "minPrice": number or null,
  "maxPrice": number or null,
  "onSale": boolean,
  "sort": "popularity" | "price" | "price-desc" | "date" | "rating" | null
}

"order": the customer asks about an existing order (status, tracking, delivery, return, cancellation, refund), or is replying with an order number or email after being asked for one.
"product": the customer wants to find, compare or check price/stock of products sold by the store.
"other": anything else (greetings, policies, shipping rules, general questions).

Examples:
"where is my order" -> {"intent":"order","email":null,"orderNumber":null}
"2611 testz@gmail.com" -> {"intent":"order","email":"testz@gmail.com","orderNumber":"2611"}
"mera order kab aayega #4512" -> {"intent":"order","email":null,"orderNumber":"4512"}
"do you have cotton kurtas under 1000" -> {"intent":"product","keywords":"cotton kurta","maxPrice":1000,"onSale":false,"sort":null}
"show me your bestsellers" -> {"intent":"product","keywords":null,"onSale":false,"sort":"popularity"}
"what is your return policy" -> {"intent":"other"}

${recent ? `Recent conversation:\n${recent}\n\n` : ""}Message: ${JSON.stringify(message.slice(0, 1000))}`;

  try {
    if (!chatClient?.chat?.completions) return { intent: "other" };
    const response = await chatClient.chat.completions.create({
      model,
      messages: [
        { role: "system", content: "You are a JSON classifier. Return only valid JSON." },
        { role: "user", content: prompt },
      ],
      temperature: 0,
      max_tokens: 150,
      response_format: { type: "json_object" },
    });
    const parsed = JSON.parse(response.choices?.[0]?.message?.content || "{}");

    if (parsed.intent === "order") {
      return {
        intent: "order",
        email: cleanEmail(parsed.email) ?? cleanEmail(message),
        orderNumber: cleanOrderNumber(parsed.orderNumber),
      };
    }
    if (parsed.intent === "product") {
      const keywords = typeof parsed.keywords === "string" ? parsed.keywords.trim().slice(0, 80) : "";
      const sort = SORTS.has(parsed.sort) ? parsed.sort : undefined;
      if (!keywords && !sort && !parsed.onSale) return { intent: "other" };
      return {
        intent: "product",
        search: {
          keywords,
          minPrice: cleanPrice(parsed.minPrice),
          maxPrice: cleanPrice(parsed.maxPrice),
          onSale: parsed.onSale === true,
          sort,
        },
      };
    }
  } catch (error) {
    console.error("[Store] intent classification failed:", (error as Error)?.message);
  }
  return { intent: "other" };
}

export async function getOrderByNumber(
  config: WooConfig,
  orderNumber: string
): Promise<{ order: WooOrder | null; error: string | null }> {
  const res = await wooGetOrder(config, orderNumber);
  return res.ok ? { order: res.data, error: null } : { order: null, error: res.error };
}

export async function searchOrdersByEmail(
  config: WooConfig,
  email: string
): Promise<{ orders: WooOrder[]; error: string | null }> {
  const res = await wooOrdersByEmail(config, email);
  return res.ok ? { orders: res.data, error: null } : { orders: [], error: res.error };
}

/** Formats an amount in the store's currency, e.g. 1299 INR -> "₹1,299.00". */
export function formatMoney(amount: string | number | undefined | null, currency: string | null | undefined): string {
  const value = Number(amount);
  if (amount === undefined || amount === null || amount === "" || !Number.isFinite(value)) return "";
  if (!currency) return value.toFixed(2);
  try {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency }).format(value);
  } catch {
    return `${value.toFixed(2)} ${currency}`;
  }
}

function plainText(html: string | undefined, max: number): string {
  const text = String(html ?? "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

export interface StoreProductCard {
  name: string;
  image: string | null;
  price: string;
  stock: string;
  stock_quantity: number | null;
  description: string;
  link: string;
  category: string | null;
}

/**
 * Searches the catalogue. Returns cards for the widget plus a short, factual
 * list the model can refer to. Retries once with a looser keyword.
 */
export async function getChatbotProducts(
  config: WooConfig,
  search: ProductSearch
): Promise<{ context: string; products: StoreProductCard[]; error: string | null }> {
  let res = await wooSearchProducts(config, search);
  if (res.ok && res.data.length === 0 && search.keywords.includes(" ")) {
    const loose = search.keywords.split(/\s+/).sort((a, b) => b.length - a.length)[0];
    res = await wooSearchProducts(config, { ...search, keywords: loose });
  }
  if (res.ok && res.data.length === 0 && /s$/i.test(search.keywords)) {
    res = await wooSearchProducts(config, { ...search, keywords: search.keywords.replace(/s$/i, "") });
  }
  if (!res.ok) return { context: "", products: [], error: res.error };

  const currency = await wooStoreCurrency(config);
  const products: StoreProductCard[] = res.data.map((p: WooProduct) => {
    const inStock = p.stock_status !== "outofstock";
    const price = formatMoney(p.price, currency);
    const regular = p.on_sale && p.regular_price ? formatMoney(p.regular_price, currency) : "";
    return {
      name: plainText(p.name, 120),
      image: p.images?.[0]?.src || null,
      price: regular && regular !== price ? `${price} (was ${regular})` : price,
      stock: inStock ? "In Stock" : "Out of Stock",
      stock_quantity: typeof p.stock_quantity === "number" ? p.stock_quantity : null,
      description: plainText(p.short_description || p.description, 160),
      link: p.permalink || config.baseUrl,
      category: p.categories?.[0]?.name || null,
    };
  });

  if (products.length === 0) return { context: "", products, error: null };
  const lines = products.map(
    (p, i) => `${i + 1}. ${p.name} | ${p.price || "price not listed"} | ${p.stock}${p.category ? ` | ${p.category}` : ""}`
  );
  return { context: `STORE PRODUCTS (live from the store)\n${lines.join("\n")}`, products, error: null };
}

const STATUS_LABELS: Record<string, string> = {
  pending: "Payment Pending",
  processing: "Processing",
  "on-hold": "On Hold",
  completed: "Completed",
  cancelled: "Cancelled",
  refunded: "Refunded",
  failed: "Failed",
  draft: "Draft",
  "checkout-draft": "Draft",
};

function statusLabel(status: string): string {
  return STATUS_LABELS[status] || status.replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function trackingFrom(meta: Array<{ key?: string; value?: unknown }> | undefined): string | null {
  for (const entry of meta || []) {
    const key = String(entry.key || "").toLowerCase();
    if (!/(tracking|awb|shipment)/.test(key)) continue;
    const value = entry.value;
    if (typeof value === "string" || typeof value === "number") {
      const text = String(value).trim();
      if (text) return text.slice(0, 80);
    }
    const list = Array.isArray(value) ? value : value && typeof value === "object" ? [value] : [];
    for (const item of list as any[]) {
      const number = item?.tracking_number ?? item?.awb ?? item?.awb_code;
      if (number) {
        const provider = item?.tracking_provider || item?.custom_tracking_provider || item?.courier_name;
        return `${provider ? `${provider}: ` : ""}${String(number)}`.slice(0, 80);
      }
    }
  }
  return null;
}

function formatDate(value: string | null | undefined): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
}

export interface StoreOrderCard {
  number: string;
  status: string;
  date: string | null;
  total: string;
  payment: string | null;
  tracking: string | null;
  delivery: string | null;
  items: Array<{ name: string; quantity: string; price: string; unitPrice: string; image: string | null; sku: string | null }>;
}

/** Order card for the widget. Only facts from the store: no estimated dates are invented. */
export function formatOrderForCard(order: WooOrder): StoreOrderCard {
  const currency = order.currency || null;
  const tracking =
    trackingFrom(order.meta_data) ??
    (order.shipping_lines || []).map((line) => trackingFrom(line.meta_data)).find(Boolean) ??
    null;
  const completed = order.status === "completed" ? formatDate(order.date_completed) : null;

  return {
    number: String(order.number ?? order.id),
    status: statusLabel(order.status),
    date: formatDate(order.date_created),
    total: formatMoney(order.total, currency),
    payment: order.payment_method_title || null,
    tracking,
    delivery: completed ? `Completed on ${completed}` : null,
    items: (order.line_items || []).map((item) => ({
      name: plainText(item.name, 120) || "Item",
      quantity: String(item.quantity ?? 1),
      price: formatMoney(item.total, currency),
      unitPrice: formatMoney(item.price, currency),
      image: item.image?.src || null,
      sku: item.sku || null,
    })),
  };
}

/** Short factual summary the model may use when answering about a verified order. */
export function formatOrderForAI(order: WooOrder): string {
  const card = formatOrderForCard(order);
  const items = card.items.map((i) => `${i.name} x${i.quantity}`).join(", ");
  return [
    `Order #${card.number}: ${card.status}`,
    card.date ? `placed ${card.date}` : "",
    card.total ? `total ${card.total}` : "",
    card.payment ? `payment ${card.payment}` : "",
    card.tracking ? `tracking ${card.tracking}` : "no tracking number yet",
    items ? `items: ${items}` : "",
  ]
    .filter(Boolean)
    .join("; ");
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
