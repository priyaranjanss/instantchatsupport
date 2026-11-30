import { safeFetch, UnsafeUrlError } from "@/lib/safe-fetch";
import { openSecret } from "@/lib/secret-box";

/**
 * Minimal read-only WooCommerce REST API (v3) client.
 *
 * Auth is HTTP Basic over HTTPS, which accepts either a WooCommerce REST API key
 * (consumer key + consumer secret, ideally with "Read" permission) or a WordPress
 * username + application password. Every request goes through safeFetch, so a
 * store URL can never point the server at a private or internal address.
 */

export interface WooConfig {
  baseUrl: string;
  username: string;
  password: string;
}

export type WooResult<T> = { ok: true; data: T } | { ok: false; status: number; error: string };

const TIMEOUT_MS = 8_000;
const MAX_BYTES = 2 * 1024 * 1024;

/** Normalise what an owner typed ("shop.com", "https://shop.com/") to an https base URL. */
export function normalizeStoreUrl(raw: string | null | undefined): string | null {
  const value = String(raw ?? "").trim();
  if (!value) return null;
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;
  url.hash = "";
  url.search = "";
  return url.toString().replace(/\/+$/, "");
}

/** Build a config from a chatbot row; null when the store toggle is off or details are missing. */
export function wooConfigFromChatbot(chatbot: {
  woocommerceEnabled?: boolean | null;
  woocommerceDomain?: string | null;
  woocommerceUsername?: string | null;
  woocommerceAppPassword?: string | null;
}): WooConfig | null {
  if (!chatbot.woocommerceEnabled) return null;
  const baseUrl = normalizeStoreUrl(chatbot.woocommerceDomain);
  const username = String(chatbot.woocommerceUsername ?? "").trim();
  const password = openSecret(chatbot.woocommerceAppPassword);
  if (!baseUrl || !username || !password) return null;
  return { baseUrl, username, password };
}

function describeFailure(status: number, body: string): string {
  if (status === 401 || status === 403) return "The store rejected the API credentials.";
  if (status === 404) {
    return /rest_no_route/.test(body)
      ? "WooCommerce's REST API was not found on this site."
      : "Not found.";
  }
  if (status >= 500) return "The store returned a server error.";
  return `The store answered with status ${status}.`;
}

async function requestJson<T>(
  config: WooConfig,
  path: string,
  query: Record<string, string | number | boolean | undefined> = {}
): Promise<WooResult<T>> {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) {
    if (v !== undefined && v !== "") params.set(k, String(v));
  }
  const auth = Buffer.from(`${config.username}:${config.password}`).toString("base64");
  const headers = {
    Accept: "application/json",
    Authorization: `Basic ${auth}`,
    "User-Agent": "InstantChatSupport/1.0 (+https://instantchatsupport.com)",
  };

  // Pretty permalinks first; fall back to ?rest_route= for sites without them.
  const qs = params.toString();
  const pretty = `${config.baseUrl}/wp-json/wc/v3/${path}${qs ? `?${qs}` : ""}`;
  const plainParams = new URLSearchParams(params);
  plainParams.set("rest_route", `/wc/v3/${path}`);
  const plain = `${config.baseUrl}/?${plainParams.toString()}`;

  let last: WooResult<T> = { ok: false, status: 0, error: "The store could not be reached." };
  for (const url of [pretty, plain]) {
    try {
      const res = await safeFetch(url, {
        headers,
        timeoutMs: TIMEOUT_MS,
        maxBytes: MAX_BYTES,
        httpsOnly: true,
        // No redirects: the Authorization header must never follow a redirect to another host.
        maxRedirects: 0,
      });
      if (res.status >= 300 && res.status < 400) {
        const location = String(res.headers.location || "");
        let target = location;
        try {
          target = new URL(location, url).origin;
        } catch {}
        return {
          ok: false,
          status: res.status,
          error: `The store URL redirects${target ? ` to ${target}` : ""}. Use that address as the store URL.`,
        };
      }
      if (res.ok) {
        try {
          return { ok: true, data: JSON.parse(res.text) as T };
        } catch {
          last = { ok: false, status: res.status, error: "The store did not return JSON." };
          continue;
        }
      }
      last = { ok: false, status: res.status, error: describeFailure(res.status, res.text) };
      // Only a missing route is worth retrying with the other URL style.
      if (res.status !== 404) return last;
    } catch (error) {
      const message =
        error instanceof UnsafeUrlError ? error.message : "The store could not be reached.";
      return { ok: false, status: 0, error: message };
    }
  }
  return last;
}

export interface WooOrder {
  id: number;
  number?: string;
  status: string;
  currency?: string;
  date_created?: string;
  date_completed?: string | null;
  total?: string;
  payment_method?: string;
  payment_method_title?: string;
  billing?: { email?: string; phone?: string; postcode?: string };
  line_items?: Array<{
    name?: string;
    quantity?: number;
    total?: string;
    price?: number | string;
    sku?: string;
    image?: { src?: string } | null;
  }>;
  meta_data?: Array<{ key?: string; value?: unknown }>;
  shipping_lines?: Array<{ meta_data?: Array<{ key?: string; value?: unknown }> }>;
}

export interface WooProduct {
  id: number;
  name: string;
  permalink?: string;
  price?: string;
  regular_price?: string;
  sale_price?: string;
  on_sale?: boolean;
  stock_status?: string;
  stock_quantity?: number | null;
  short_description?: string;
  description?: string;
  images?: Array<{ src?: string }>;
  categories?: Array<{ name?: string }>;
}

export async function wooGetOrder(config: WooConfig, orderNumber: string): Promise<WooResult<WooOrder | null>> {
  const clean = orderNumber.replace(/^#/, "").trim();
  if (!/^[A-Za-z0-9-]{1,32}$/.test(clean)) return { ok: true, data: null };

  // Order number usually equals the ID; plugins (sequential numbers) can change it.
  if (/^\d+$/.test(clean)) {
    const byId = await requestJson<WooOrder>(config, `orders/${clean}`);
    if (byId.ok && String(byId.data.number ?? byId.data.id) === clean) return byId;
    if (!byId.ok && byId.status !== 404) return byId;
  }
  const search = await requestJson<WooOrder[]>(config, "orders", { search: clean, per_page: 10 });
  if (!search.ok) return search;
  const match = (search.data || []).find((o) => String(o.number ?? o.id) === clean) ?? null;
  return { ok: true, data: match };
}

export async function wooOrdersByEmail(config: WooConfig, email: string): Promise<WooResult<WooOrder[]>> {
  const res = await requestJson<WooOrder[]>(config, "orders", {
    search: email.trim().toLowerCase(),
    per_page: 10,
    orderby: "date",
    order: "desc",
  });
  if (!res.ok) return res;
  return { ok: true, data: Array.isArray(res.data) ? res.data : [] };
}

export interface ProductSearch {
  keywords: string;
  minPrice?: number;
  maxPrice?: number;
  onSale?: boolean;
  sort?: "popularity" | "price" | "price-desc" | "date" | "rating";
}

export async function wooSearchProducts(config: WooConfig, search: ProductSearch, limit = 6): Promise<WooResult<WooProduct[]>> {
  const sort = search.sort;
  const res = await requestJson<WooProduct[]>(config, "products", {
    search: search.keywords || undefined,
    status: "publish",
    per_page: limit,
    min_price: search.minPrice,
    max_price: search.maxPrice,
    on_sale: search.onSale ? true : undefined,
    orderby: sort === "price-desc" ? "price" : sort,
    order: sort === "price" ? "asc" : sort ? "desc" : undefined,
  });
  if (!res.ok) return res;
  return { ok: true, data: Array.isArray(res.data) ? res.data : [] };
}

const currencyCache = new Map<string, { code: string | null; at: number }>();

/** The store's currency code (e.g. INR); cached for an hour per store. */
export async function wooStoreCurrency(config: WooConfig): Promise<string | null> {
  const hit = currencyCache.get(config.baseUrl);
  if (hit && Date.now() - hit.at < 60 * 60 * 1000) return hit.code;
  const res = await requestJson<{ code?: string }>(config, "data/currencies/current");
  const code = res.ok && typeof res.data?.code === "string" ? res.data.code : null;
  currencyCache.set(config.baseUrl, { code, at: Date.now() });
  return code;
}

export interface WooConnectionCheck {
  ok: boolean;
  canReadOrders: boolean;
  canReadProducts: boolean;
  currency: string | null;
  error: string | null;
}

/** Used by the dashboard "Test connection" button. Read-only calls only. */
export async function wooCheckConnection(config: WooConfig): Promise<WooConnectionCheck> {
  const [orders, products] = await Promise.all([
    requestJson<unknown[]>(config, "orders", { per_page: 1 }),
    requestJson<unknown[]>(config, "products", { per_page: 1 }),
  ]);
  const currency = orders.ok || products.ok ? await wooStoreCurrency(config) : null;
  const error = !orders.ok ? orders.error : !products.ok ? products.error : null;
  return {
    ok: orders.ok && products.ok,
    canReadOrders: orders.ok,
    canReadProducts: products.ok,
    currency,
    error,
  };
}
