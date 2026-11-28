/*
 * Colour language for the signed-in console.
 *
 * Rules (WCAG + "never colour alone"):
 *  - A colour always travels with a text label (and usually a dot), never on its own.
 *  - Tinted surfaces use -50 backgrounds with -700 text, which clears 4.5:1 contrast.
 *  - Each colour keeps one meaning across the product:
 *      blue    new / open / informational      violet  contacted / waiting on customer
 *      cyan    qualified / in review           amber   in progress / pending / medium
 *      orange  high priority                   emerald won / resolved / active / paid
 *      red     lost / failed / urgent          slate   closed / paused / low / unknown
 *
 * Chart steps (dot/bar) were checked with the dataviz palette validator in pipeline order
 * blue-500, violet-700, cyan-500, amber-500, emerald-600, red-500: passes colour-blind separation;
 * cyan and amber sit below 3:1 on white, so they always ship with a text label or legend.
 *
 * Full class strings are written out so Tailwind keeps them.
 */

export type ToneName = "blue" | "violet" | "cyan" | "amber" | "orange" | "emerald" | "red" | "slate" | "navy";

export interface Tone {
  /** Badge / chip: tinted background, dark text, matching border. */
  badge: string;
  /** Small solid dot. */
  dot: string;
  /** Solid fill for bars, progress and column markers. */
  bar: string;
  /** Coloured text on white. */
  text: string;
  /** Icon tile: tinted square with coloured icon. */
  tile: string;
  /** Very light row/column wash. */
  wash: string;
}

export const TONES: Record<ToneName, Tone> = {
  blue: {
    badge: "border-blue-200 bg-blue-50 text-blue-700",
    dot: "bg-blue-500",
    bar: "bg-blue-500",
    text: "text-blue-700",
    tile: "bg-blue-50 text-blue-600 ring-blue-100",
    wash: "bg-blue-50/40",
  },
  violet: {
    badge: "border-violet-200 bg-violet-50 text-violet-700",
    dot: "bg-violet-700",
    bar: "bg-violet-700",
    text: "text-violet-700",
    tile: "bg-violet-50 text-violet-600 ring-violet-100",
    wash: "bg-violet-50/40",
  },
  cyan: {
    badge: "border-cyan-200 bg-cyan-50 text-cyan-800",
    dot: "bg-cyan-500",
    bar: "bg-cyan-500",
    text: "text-cyan-800",
    tile: "bg-cyan-50 text-cyan-700 ring-cyan-100",
    wash: "bg-cyan-50/40",
  },
  amber: {
    badge: "border-amber-200 bg-amber-50 text-amber-800",
    dot: "bg-amber-500",
    bar: "bg-amber-500",
    text: "text-amber-800",
    tile: "bg-amber-50 text-amber-700 ring-amber-100",
    wash: "bg-amber-50/40",
  },
  orange: {
    badge: "border-orange-200 bg-orange-50 text-orange-800",
    dot: "bg-orange-500",
    bar: "bg-orange-500",
    text: "text-orange-800",
    tile: "bg-orange-50 text-orange-700 ring-orange-100",
    wash: "bg-orange-50/40",
  },
  emerald: {
    badge: "border-emerald-200 bg-emerald-50 text-emerald-700",
    dot: "bg-emerald-600",
    bar: "bg-emerald-600",
    text: "text-emerald-700",
    tile: "bg-emerald-50 text-emerald-600 ring-emerald-100",
    wash: "bg-emerald-50/40",
  },
  red: {
    badge: "border-red-200 bg-red-50 text-red-700",
    dot: "bg-red-500",
    bar: "bg-red-500",
    text: "text-red-700",
    tile: "bg-red-50 text-red-600 ring-red-100",
    wash: "bg-red-50/40",
  },
  slate: {
    badge: "border-slate-200 bg-slate-50 text-slate-600",
    dot: "bg-slate-400",
    bar: "bg-slate-400",
    text: "text-slate-600",
    tile: "bg-slate-100 text-slate-600 ring-slate-200",
    wash: "bg-slate-50",
  },
  navy: {
    badge: "border-navy/15 bg-navy/5 text-navy",
    dot: "bg-navy",
    bar: "bg-navy",
    text: "text-navy",
    tile: "bg-navy/5 text-navy ring-navy/10",
    wash: "bg-navy/[0.03]",
  },
};

/** Status / stage / priority keyword → colour. One table for leads, tickets, chatbots, invoices and accounts. */
const STATUS_TONE: Record<string, ToneName> = {
  // Lead pipeline (each stage distinct so it can be recognised at a glance)
  NEW: "blue",
  CONTACTED: "violet",
  QUALIFIED: "cyan",
  NEGOTIATING: "amber",
  PROPOSAL: "amber",
  WON: "emerald",
  CONVERTED: "emerald",
  LOST: "red",
  // Tickets
  OPEN: "blue",
  IN_PROGRESS: "amber",
  PENDING: "amber",
  WAITING: "violet",
  WAITING_ON_CUSTOMER: "violet",
  WAITING_RESPONSE: "violet",
  WAITING_CUSTOMER: "violet",
  WAITING_FOR_HUMAN: "violet",
  PAST_DUE: "red",
  ON_HOLD: "violet",
  RESOLVED: "emerald",
  CLOSED: "slate",
  // Priority
  LOW: "slate",
  MEDIUM: "amber",
  NORMAL: "amber",
  HIGH: "orange",
  URGENT: "red",
  CRITICAL: "red",
  // Chatbots, accounts, subscriptions, payments
  ACTIVE: "emerald",
  ONLINE: "emerald",
  LIVE: "emerald",
  ENABLED: "emerald",
  VERIFIED: "emerald",
  PAID: "emerald",
  SUCCESS: "emerald",
  COMPLETED: "emerald",
  CAPTURED: "emerald",
  TRIAL: "violet",
  TRIALING: "violet",
  PROCESSING: "amber",
  INACTIVE: "slate",
  PAUSED: "slate",
  DISABLED: "slate",
  DRAFT: "slate",
  OFFLINE: "slate",
  UNVERIFIED: "amber",
  FAILED: "red",
  EXPIRED: "red",
  CANCELLED: "red",
  CANCELED: "red",
  SUSPENDED: "red",
  BLOCKED: "red",
  REFUNDED: "slate",
  // Conversation states
  AI: "blue",
  BOT: "blue",
  HUMAN: "violet",
  AGENT: "violet",
  HANDOFF: "violet",
};

export function statusToneName(status?: string | null): ToneName {
  const key = (status || "").toUpperCase().replace(/[\s-]+/g, "_");
  return STATUS_TONE[key] ?? "slate";
}

export function statusTone(status?: string | null): Tone {
  return TONES[statusToneName(status)];
}
