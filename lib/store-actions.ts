import { createHash } from "crypto";

/**
 * Store actions (pilot). Three reversible changes to a WooCommerce order, each
 * planned here without side effects so it can be previewed (dry run), approved
 * by the owner ("Ask me first"), executed once (idempotency key) and undone.
 */

export const ACTION_TYPES = ["confirm_cod", "hold_order", "update_shipping_address"] as const;
export type ActionType = (typeof ACTION_TYPES)[number];

export type ActionMode = "off" | "ask";

export const ACTION_LABELS: Record<ActionType, { title: string; description: string }> = {
  confirm_cod: {
    title: "Confirm a cash-on-delivery order",
    description: "Adds an order note and a 'COD confirmed' field. Undo removes the field.",
  },
  hold_order: {
    title: "Put an order on hold",
    description: "Moves a pending or processing order to On hold. Undo restores the previous status.",
  },
  update_shipping_address: {
    title: "Change the delivery address before shipping",
    description: "Replaces the shipping address on an order that has not shipped. Undo restores the old address.",
  },
};

export const COD_META_KEY = "_ics_cod_confirmed";

export type ShippingAddress = {
  first_name: string;
  last_name: string;
  company?: string;
  address_1: string;
  address_2?: string;
  city: string;
  state: string;
  postcode: string;
  country: string;
  phone?: string;
};

/** The fields of a WooCommerce order that the actions read. */
export type ActionOrder = {
  id: number;
  number?: string;
  status?: string;
  payment_method?: string;
  shipping?: Partial<ShippingAddress> | null;
  meta_data?: Array<{ key?: string; value?: unknown }>;
};

export type WooWrite =
  | { kind: "update"; body: Record<string, unknown> }
  | { kind: "note"; note: string };

export type ActionPlan =
  | { ok: false; reason: string }
  | {
      ok: true;
      summary: string;
      before: Record<string, unknown>;
      after: Record<string, unknown>;
      writes: WooWrite[];
    };

const NOTE_PREFIX = "Instant Chat Support:";

function orderLabel(order: ActionOrder) {
  return `#${order.number ?? order.id}`;
}

function metaValue(order: ActionOrder, key: string): unknown {
  return order.meta_data?.find((m) => m.key === key)?.value;
}

/** Any non-empty tracking field means the parcel may already be on its way. */
export function hasTracking(order: ActionOrder): boolean {
  return Boolean(
    order.meta_data?.some((m) => /tracking/i.test(String(m.key ?? "")) && m.value !== "" && m.value !== null && m.value !== undefined &&
      !(Array.isArray(m.value) && m.value.length === 0))
  );
}

const ADDRESS_FIELDS: Array<keyof ShippingAddress> = [
  "first_name", "last_name", "company", "address_1", "address_2", "city", "state", "postcode", "country", "phone",
];

export function validateAddress(input: unknown): { ok: true; value: ShippingAddress } | { ok: false; error: string } {
  const raw = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const value = {} as ShippingAddress;
  for (const field of ADDRESS_FIELDS) {
    const v = typeof raw[field] === "string" ? (raw[field] as string).replace(/\s+/g, " ").trim().slice(0, 120) : "";
    (value as Record<string, string>)[field] = v;
  }
  value.country = (value.country || "IN").toUpperCase();
  if (!value.first_name) return { ok: false, error: "First name is required" };
  if (!value.address_1) return { ok: false, error: "Address line 1 is required" };
  if (!value.city) return { ok: false, error: "City is required" };
  if (!value.state) return { ok: false, error: "State is required" };
  if (!/^[A-Z]{2}$/.test(value.country)) return { ok: false, error: "Country must be a 2-letter code" };
  if (value.country === "IN" && !/^[1-9]\d{5}$/.test(value.postcode)) return { ok: false, error: "PIN code must be 6 digits" };
  if (!value.postcode) return { ok: false, error: "Postcode is required" };
  if (value.phone && !/^[+\d][\d\s-]{6,18}$/.test(value.phone)) return { ok: false, error: "Phone number looks wrong" };
  return { ok: true, value };
}

function pickAddress(shipping: Partial<ShippingAddress> | null | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  for (const field of ADDRESS_FIELDS) out[field] = String(shipping?.[field] ?? "");
  return out;
}

export function planAction(action: ActionType, order: ActionOrder, params: Record<string, unknown> = {}): ActionPlan {
  const status = String(order.status ?? "");
  const label = orderLabel(order);

  if (action === "confirm_cod") {
    if (order.payment_method !== "cod") return { ok: false, reason: `Order ${label} is not cash on delivery.` };
    if (!["pending", "processing", "on-hold"].includes(status)) {
      return { ok: false, reason: `Order ${label} is ${status || "in an unknown state"}, so it cannot be confirmed now.` };
    }
    if (metaValue(order, COD_META_KEY)) return { ok: false, reason: `Order ${label} is already confirmed.` };
    const at = new Date().toISOString();
    return {
      ok: true,
      summary: `Mark cash on delivery as confirmed on order ${label}.`,
      before: { [COD_META_KEY]: "" },
      after: { [COD_META_KEY]: at },
      writes: [
        { kind: "update", body: { meta_data: [{ key: COD_META_KEY, value: at }] } },
        { kind: "note", note: `${NOTE_PREFIX} the customer confirmed this cash-on-delivery order in chat.` },
      ],
    };
  }

  if (action === "hold_order") {
    if (!["pending", "processing"].includes(status)) {
      return { ok: false, reason: `Order ${label} is ${status || "in an unknown state"}; only pending or processing orders can be put on hold.` };
    }
    return {
      ok: true,
      summary: `Move order ${label} from ${status} to on hold.`,
      before: { status },
      after: { status: "on-hold" },
      writes: [
        { kind: "update", body: { status: "on-hold" } },
        { kind: "note", note: `${NOTE_PREFIX} put on hold at the customer's request in chat.` },
      ],
    };
  }

  // update_shipping_address
  if (!["pending", "processing", "on-hold"].includes(status)) {
    return { ok: false, reason: `Order ${label} is ${status || "in an unknown state"}, so the address can no longer be changed here.` };
  }
  if (hasTracking(order)) return { ok: false, reason: `Order ${label} has tracking details, so it may have shipped.` };
  const address = validateAddress(params.address);
  if (!address.ok) return { ok: false, reason: address.error };
  const before = pickAddress(order.shipping);
  const after = pickAddress(address.value);
  if (JSON.stringify(before) === JSON.stringify(after)) return { ok: false, reason: "The new address is the same as the current one." };
  return {
    ok: true,
    summary: `Change the delivery address of order ${label} to ${[after.address_1, after.city, after.postcode].filter(Boolean).join(", ")}.`,
    before: { shipping: before },
    after: { shipping: after },
    writes: [
      { kind: "update", body: { shipping: after } },
      { kind: "note", note: `${NOTE_PREFIX} delivery address changed at the customer's request (was: ${[before.address_1, before.city, before.postcode].filter(Boolean).join(", ") || "empty"}).` },
    ],
  };
}

/** The writes that put an executed action back. */
export function planUndo(action: ActionType, before: Record<string, unknown>, current: ActionOrder): ActionPlan {
  const label = orderLabel(current);
  if (action === "confirm_cod") {
    return {
      ok: true,
      summary: `Remove the COD confirmation from order ${label}.`,
      before: { [COD_META_KEY]: metaValue(current, COD_META_KEY) ?? "" },
      after: { [COD_META_KEY]: "" },
      writes: [
        { kind: "update", body: { meta_data: [{ key: COD_META_KEY, value: "" }] } },
        { kind: "note", note: `${NOTE_PREFIX} COD confirmation undone by the shop.` },
      ],
    };
  }
  if (action === "hold_order") {
    const previous = typeof before.status === "string" ? before.status : "";
    if (!previous) return { ok: false, reason: "The previous status was not recorded." };
    if (current.status !== "on-hold") {
      return { ok: false, reason: `Order ${label} is now ${current.status}; it was changed after the hold, so it was not touched.` };
    }
    return {
      ok: true,
      summary: `Move order ${label} back to ${previous}.`,
      before: { status: current.status },
      after: { status: previous },
      writes: [
        { kind: "update", body: { status: previous } },
        { kind: "note", note: `${NOTE_PREFIX} hold undone by the shop.` },
      ],
    };
  }
  const shipping = before.shipping && typeof before.shipping === "object" ? (before.shipping as Record<string, string>) : null;
  if (!shipping) return { ok: false, reason: "The previous address was not recorded." };
  if (hasTracking(current)) return { ok: false, reason: `Order ${label} has tracking details now, so the address was not changed back.` };
  return {
    ok: true,
    summary: `Restore the previous delivery address on order ${label}.`,
    before: { shipping: pickAddress(current.shipping) },
    after: { shipping },
    writes: [
      { kind: "update", body: { shipping } },
      { kind: "note", note: `${NOTE_PREFIX} address change undone by the shop.` },
    ],
  };
}

function stable(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stable).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.keys(value as Record<string, unknown>)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${stable((value as Record<string, unknown>)[k])}`)
      .join(",")}}`;
  }
  return JSON.stringify(value ?? null);
}

/** Same chatbot, action, order and parameters → same key, so a repeat request never runs twice. */
export function idempotencyKey(chatbotId: string, action: ActionType, orderId: number | string, params: Record<string, unknown>): string {
  return createHash("sha256").update(`${chatbotId}|${action}|${orderId}|${stable(params)}`).digest("hex");
}

const CONFIRM_COD =
  /\b(confirm|confirmed|yes|haan|ha|han|ok|okay|theek)\b[\s\S]{0,40}\b(cod|cash on delivery)\b|\b(cod|cash on delivery)\b[\s\S]{0,40}\b(confirm|confirmed|pakka|chahiye|theek hai)\b/i;
const HOLD_ORDER =
  /\b(hold|pause)\b[\s\S]{0,30}\b(order|it)\b|\border\b[\s\S]{0,30}\b(hold|pause|rok(o|na|iye|ein)?|mat bhejo|abhi mat)\b|\b(don'?t|do not)\s+(ship|dispatch|send)\b/i;

/** Requests the AI may pass on for approval. Address changes go through the team. */
export function detectActionIntent(message: string): ActionType | null {
  const text = (message || "").slice(0, 500);
  if (HOLD_ORDER.test(text)) return "hold_order";
  // "ok, is COD available?" is a question, not a confirmation.
  if (CONFIRM_COD.test(text) && (!text.includes("?") || /\bconfirm/i.test(text))) return "confirm_cod";
  return null;
}

export function isActionType(value: unknown): value is ActionType {
  return typeof value === "string" && (ACTION_TYPES as readonly string[]).includes(value);
}
