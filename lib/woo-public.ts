import { formatInr } from "./money";
import type { WooOrder, WooProduct } from "./woocommerce";

/** Visitor-facing cards. Billing email, phone and PIN are never copied onto these. */

export type PublicOrderItem = {
  name: string;
  quantity: string;
  price: string;
  unitPrice: string;
  image: string | null;
  sku: string | null;
};

export type PublicOrderCard = {
  number: string;
  status: string;
  date: string;
  total: string;
  payment: string | null;
  tracking: string | null;
  delivery: null;
  items: PublicOrderItem[];
};

export type PublicProductCard = {
  name: string;
  image: string;
  price: string;
  stock: string;
  description: string;
  link: string;
};

const STATUS_LABELS: Record<string, string> = {
  pending: "Payment pending",
  processing: "Processing",
  "on-hold": "On hold",
  completed: "Completed",
  cancelled: "Cancelled",
  refunded: "Refunded",
  failed: "Failed",
};

export function formatStoreMoney(amount: string | number | null | undefined, currency?: string | null): string {
  const raw = String(amount ?? "").replace(/,/g, "").trim();
  if (!raw) return "";
  const value = Number(raw);
  if (!Number.isFinite(value)) return "";
  const code = String(currency || "INR").trim().toUpperCase();
  if (code === "INR" || code === "RS" || code === "₹") return formatInr(value);
  return `${code} ${value.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
}

function plainText(value: string | null | undefined, max = 160): string {
  return String(value ?? "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

function trackingNumber(order: WooOrder): string | null {
  const metas = [
    ...(order.meta_data || []),
    ...(order.shipping_lines || []).flatMap((line) => line.meta_data || []),
  ];
  const hit = metas.find((meta) => /tracking/i.test(String(meta.key || "")));
  const value = hit ? plainText(String(hit.value ?? ""), 80) : "";
  return value || null;
}

export function toPublicOrder(order: WooOrder): PublicOrderCard {
  const currency = order.currency || "INR";
  const placed = order.date_created ? new Date(order.date_created) : null;
  const date = placed && !Number.isNaN(placed.getTime())
    ? placed.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })
    : "";
  const statusKey = String(order.status || "").toLowerCase();
  return {
    number: String(order.number ?? order.id ?? ""),
    status: STATUS_LABELS[statusKey] || "In progress",
    date,
    total: formatStoreMoney(order.total, currency),
    payment: plainText(order.payment_method_title, 40) || null,
    tracking: trackingNumber(order),
    delivery: null,
    items: (order.line_items || []).slice(0, 12).map((item) => ({
      name: plainText(item.name, 120) || "Item",
      quantity: String(item.quantity ?? 1),
      price: formatStoreMoney(item.total, currency),
      unitPrice: formatStoreMoney(item.price, currency),
      image: item.image?.src || null,
      sku: plainText(item.sku, 40) || null,
    })),
  };
}

export function toPublicProduct(product: WooProduct): PublicProductCard | null {
  const name = plainText(product.name, 160);
  if (!name) return null;
  const inStock = product.stock_status !== "outofstock";
  return {
    name,
    image: product.images?.find((image) => image.src)?.src || "No image",
    price: formatStoreMoney(product.price, "INR"),
    stock: inStock ? "In Stock" : "Out of Stock",
    description: plainText(product.short_description, 160),
    link: plainText(product.permalink, 300),
  };
}

/** Model context after verification. Only the public card fields are included. */
export function orderNoteForModel(cards: PublicOrderCard[]): string {
  const lines = cards.map((card) => {
    const items = card.items.map((item) => `${item.name} × ${item.quantity} (${item.price})`).join("; ");
    return [
      `Order ${card.number}`,
      card.status,
      card.total ? `total ${card.total}` : "",
      card.date ? `placed ${card.date}` : "",
      card.payment ? `paid by ${card.payment}` : "",
      card.tracking ? `tracking ${card.tracking}` : "",
      items ? `items: ${items}` : "",
    ].filter(Boolean).join(", ");
  });
  return [
    "ORDER INFORMATION",
    "The visitor is verified. Describe only the orders listed here.",
    "Do not add a delivery date, address, phone, email, or any figure that is not written below.",
    ...lines,
  ].join("\n");
}
