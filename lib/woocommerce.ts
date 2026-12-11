import { safeFetch, UnsafeUrlError } from "./safe-fetch";
import { openSecret } from "./secret-box";

/**
 * Read-only WooCommerce REST client (wc/v3).
 * Every call is GET, HTTPS only, and does not follow redirects, so the
 * Authorization header cannot be sent on to another host.
 */

export interface WooConfig {
  baseUrl: string;
  username: string;
  password: string;
}

export type WooResult<T> = { ok: true; data: T } | { ok: false; status: number; error: string };

export interface WooOrder {
  id: number;
  number?: string;
  status?: string;
  currency?: string;
  date_created?: string;
  total?: string;
  payment_method?: string;
  payment_method_title?: string;
  shipping?: Record<string, string> | null;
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
  name?: string;
  permalink?: string;
  price?: string;
  stock_status?: string;
  short_description?: string;
  images?: Array<{ src?: string }>;
}

export interface WooCall {
  url: string;
  headers: Record<string, string>;
}

export interface WooTransportResponse {
  status: number;
  ok: boolean;
  text: string;
  location?: string;
}

export type WooTransport = (call: WooCall) => Promise<WooTransportResponse>;

export interface WooConnectionCheck {
  ok: boolean;
  canReadOrders: boolean;
  canReadProducts: boolean;
  currency: string | null;
  error: string | null;
}

export interface WooClient {
  getOrder(orderNumber: string): Promise<WooResult<WooOrder | null>>;
  ordersByEmail(email: string): Promise<WooResult<WooOrder[]>>;
  searchProducts(query: string, limit?: number): Promise<WooResult<WooProduct[]>>;
  checkConnection(): Promise<WooConnectionCheck>;
}

const TIMEOUT_MS = 8_000;
const MAX_BYTES = 2 * 1024 * 1024;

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
  if (url.username || url.password) return null;
  url.hash = "";
  url.search = "";
  return url.toString().replace(/\/+$/, "");
}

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

export const defaultWooTransport: WooTransport = async (call) => {
  const res = await safeFetch(call.url, {
    method: "GET",
    headers: call.headers,
    timeoutMs: TIMEOUT_MS,
    maxBytes: MAX_BYTES,
    httpsOnly: true,
    maxRedirects: 0,
  });
  const location = res.headers.location;
  return {
    status: res.status,
    ok: res.ok,
    text: res.text,
    location: Array.isArray(location) ? location[0] : location,
  };
};

function describeFailure(status: number, body: string): string {
  if (status === 401 || status === 403) return "The store rejected the API credentials.";
  if (status === 404) {
    return /rest_no_route/.test(body) ? "WooCommerce's REST API was not found on this site." : "Not found.";
  }
  if (status >= 500) return "The store returned a server error.";
  return "The store could not complete the request.";
}

function authHeaders(config: WooConfig): Record<string, string> {
  return {
    Accept: "application/json",
    Authorization: `Basic ${Buffer.from(`${config.username}:${config.password}`).toString("base64")}`,
    "User-Agent": "InstantChatSupport/1.0 (+https://instantchatsupport.com)",
  };
}

async function requestJson<T>(
  config: WooConfig,
  transport: WooTransport,
  path: string,
  query: Record<string, string | number | undefined> = {}
): Promise<WooResult<T>> {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== "") params.set(key, String(value));
  }
  const headers = authHeaders(config);
  const qs = params.toString();
  const pretty = `${config.baseUrl}/wp-json/wc/v3/${path}${qs ? `?${qs}` : ""}`;
  const plainParams = new URLSearchParams(params);
  plainParams.set("rest_route", `/wc/v3/${path}`);
  const plain = `${config.baseUrl}/?${plainParams.toString()}`;

  let last: WooResult<T> = { ok: false, status: 0, error: "The store could not be reached." };
  for (const url of [pretty, plain]) {
    try {
      const res = await transport({ url, headers });
      if (res.status >= 300 && res.status < 400) {
        return {
          ok: false,
          status: res.status,
          error: "The store URL redirects. Use the final https address as the store URL.",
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
      if (res.status !== 404) return last;
    } catch (error) {
      const message = error instanceof UnsafeUrlError ? "The store URL is not allowed." : "The store could not be reached.";
      return { ok: false, status: 0, error: message };
    }
  }
  return last;
}

export function createWooClient(config: WooConfig, transport: WooTransport = defaultWooTransport): WooClient {
  return {
    async getOrder(orderNumber: string) {
      const clean = orderNumber.replace(/^#/, "").trim();
      if (!/^[A-Za-z0-9-]{1,32}$/.test(clean)) return { ok: true, data: null };
      if (/^\d+$/.test(clean)) {
        const byId = await requestJson<WooOrder>(config, transport, `orders/${encodeURIComponent(clean)}`);
        if (byId.ok && String(byId.data?.number ?? byId.data?.id) === clean) return { ok: true, data: byId.data };
        if (!byId.ok && byId.status !== 404) return byId;
      }
      const search = await requestJson<WooOrder[]>(config, transport, "orders", { search: clean, per_page: 10 });
      if (!search.ok) return search;
      const rows = Array.isArray(search.data) ? search.data : [];
      const match = rows.find((order) => String(order.number ?? order.id) === clean) ?? null;
      return { ok: true, data: match };
    },

    async ordersByEmail(email: string) {
      const wanted = email.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(wanted)) return { ok: true, data: [] };
      const res = await requestJson<WooOrder[]>(config, transport, "orders", {
        search: wanted,
        per_page: 10,
        orderby: "date",
        order: "desc",
      });
      if (!res.ok) return res;
      const rows = Array.isArray(res.data) ? res.data : [];
      return {
        ok: true,
        data: rows.filter((order) => String(order.billing?.email ?? "").trim().toLowerCase() === wanted).slice(0, 5),
      };
    },

    async searchProducts(query: string, limit = 4) {
      const keywords = query.trim().slice(0, 80);
      if (keywords.length < 2) return { ok: true, data: [] };
      const res = await requestJson<WooProduct[]>(config, transport, "products", {
        search: keywords,
        status: "publish",
        per_page: Math.min(Math.max(limit, 1), 6),
      });
      if (!res.ok) return res;
      return { ok: true, data: Array.isArray(res.data) ? res.data : [] };
    },

    async checkConnection() {
      const [orders, products] = await Promise.all([
        requestJson<unknown[]>(config, transport, "orders", { per_page: 1 }),
        requestJson<unknown[]>(config, transport, "products", { per_page: 1 }),
      ]);
      let currency: string | null = null;
      if (orders.ok || products.ok) {
        const current = await requestJson<{ code?: string }>(config, transport, "data/currencies/current");
        currency = current.ok && typeof current.data?.code === "string" ? current.data.code : null;
      }
      const error = !orders.ok ? orders.error : !products.ok ? products.error : null;
      return {
        ok: orders.ok && products.ok,
        canReadOrders: orders.ok,
        canReadProducts: products.ok,
        currency,
        error,
      };
    },
  };
}
