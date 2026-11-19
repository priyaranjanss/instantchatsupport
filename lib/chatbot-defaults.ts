import { brand } from "@/tailwind.config";

export const DEFAULT_CHATBOT_PRIMARY_COLOR = brand.blue;

export const CHATBOT_NAME_MAX_LENGTH = 80;

/** Trimmed chatbot name, or an error message when it is empty or too long. */
export function normalizeChatbotName(value: unknown): { name: string } | { error: string } {
  if (typeof value !== "string" || !value.trim()) return { error: "Name is required" };
  const name = value.trim();
  if (name.length > CHATBOT_NAME_MAX_LENGTH) {
    return { error: `Name must be ${CHATBOT_NAME_MAX_LENGTH} characters or fewer` };
  }
  return { name };
}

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
