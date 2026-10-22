import { brand } from "@/tailwind.config";

export const DEFAULT_CHATBOT_PRIMARY_COLOR = brand.blue;

// Widget palettes shipped before the ICS rebrand; a chatbot still storing one
// renders with the current brand color instead.
export const LEGACY_CHAT_COLORS = ["#173d4d", "#0f2b37", "#122f3c", "#0e2a35"];

export function resolveChatAccent(stored?: string | null): string {
  const c = (stored || "").trim().toLowerCase();
  if (!/^#[0-9a-f]{6}$/.test(c)) return DEFAULT_CHATBOT_PRIMARY_COLOR;
  return LEGACY_CHAT_COLORS.includes(c) ? DEFAULT_CHATBOT_PRIMARY_COLOR : c;
}

export const DEFAULT_CHATBOT_APPEARANCE: Record<string, string | number> = {
  primaryColor: DEFAULT_CHATBOT_PRIMARY_COLOR,
  fontFamily: '"Plus Jakarta Sans", "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  fontSize: 13.5,
  buttonStyle: "solid",
  position: "bottom-right",
};
