import { safeFetch, UnsafeUrlError } from "@/lib/safe-fetch";
import type { WooConfig } from "@/lib/woocommerce";
import type { ActionOrder, WooWrite } from "@/lib/store-actions";

/**
 * The only code that writes to a store. Used by approved store actions alone.
 * HTTPS only, no redirects (the Authorization header never leaves the store's
 * host), and it can touch one thing: a single order and its notes.
 */

export type WooWriteResult<T> = { ok: true; data: T } | { ok: false; status: number; error: string };

function headers(config: WooConfig) {
  return {
    Accept: "application/json",
    "Content-Type": "application/json",
    Authorization: `Basic ${Buffer.from(`${config.username}:${config.password}`).toString("base64")}`,
    "User-Agent": "InstantChatSupport/1.0 (+https://instantchatsupport.com)",
  };
}

async function call<T>(config: WooConfig, method: "GET" | "PUT" | "POST", path: string, body?: unknown): Promise<WooWriteResult<T>> {
  const urls = [
    `${config.baseUrl}/wp-json/wc/v3/${path}`,
    `${config.baseUrl}/?rest_route=${encodeURIComponent(`/wc/v3/${path}`)}`,
  ];
  let last: WooWriteResult<T> = { ok: false, status: 0, error: "The store could not be reached." };
  for (const url of urls) {
    try {
      const res = await safeFetch(url, {
        method,
        headers: headers(config),
        body: body === undefined ? undefined : JSON.stringify(body),
        timeoutMs: 15_000,
        maxBytes: 2_000_000,
        httpsOnly: true,
        maxRedirects: 0,
      });
      if (res.status >= 300 && res.status < 400) return { ok: false, status: res.status, error: "The store URL redirects." };
      if (res.ok) {
        try {
          return { ok: true, data: JSON.parse(res.text) as T };
        } catch {
          return { ok: false, status: res.status, error: "The store did not return JSON." };
        }
      }
      const error =
        res.status === 401 || res.status === 403
          ? "The store refused the change. Check that the API user has the 'ICS order assistant' role."
          : res.status >= 500
            ? "The store returned a server error."
            : `The store could not make the change (${res.status}).`;
      last = { ok: false, status: res.status, error };
      // Only the pretty-permalink route can 404 for a missing route; anything else is final.
      if (res.status !== 404) return last;
    } catch (error) {
      return { ok: false, status: 0, error: error instanceof UnsafeUrlError ? "The store URL is not allowed." : "The store could not be reached." };
    }
  }
  return last;
}

export function getOrderById(config: WooConfig, orderId: number | string) {
  if (!/^\d{1,12}$/.test(String(orderId))) return Promise.resolve({ ok: false, status: 400, error: "Bad order id" } as const);
  return call<ActionOrder>(config, "GET", `orders/${orderId}`);
}

/** Applies the planned writes in order. Stops at the first failure and says how far it got. */
export async function applyWrites(
  config: WooConfig,
  orderId: number | string,
  writes: WooWrite[]
): Promise<{ ok: true; order: ActionOrder | null } | { ok: false; error: string; applied: number }> {
  if (!/^\d{1,12}$/.test(String(orderId))) return { ok: false, error: "Bad order id", applied: 0 };
  let order: ActionOrder | null = null;
  for (let i = 0; i < writes.length; i++) {
    const write = writes[i];
    const res =
      write.kind === "update"
        ? await call<ActionOrder>(config, "PUT", `orders/${orderId}`, write.body)
        : await call<unknown>(config, "POST", `orders/${orderId}/notes`, { note: write.note, customer_note: false });
    if (!res.ok) return { ok: false, error: res.error, applied: i };
    if (write.kind === "update") order = res.data as ActionOrder;
  }
  return { ok: true, order };
}
