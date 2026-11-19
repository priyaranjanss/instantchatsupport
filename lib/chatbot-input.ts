export const CHATBOT_MODES = ["auto", "manual"] as const;
export const CHATBOT_RESPONSE_STYLES = ["strict", "balanced", "creative"] as const;

const LIMITS = { welcomeMessage: 500, aiInstructions: 5000, websiteUrl: 2048 } as const;

/**
 * Checks the type and allowed values of the editable chatbot settings in a request body.
 * Only fields that are present are checked. Returns a user-facing message for the first problem, or null.
 */
export function validateChatbotSettings(data: Record<string, unknown>): string | null {
  for (const key of ["aiEnabled", "isActive"] as const) {
    if (data[key] !== undefined && typeof data[key] !== "boolean") return `${key} must be true or false.`;
  }
  for (const key of ["welcomeMessage", "aiInstructions"] as const) {
    const value = data[key];
    if (value === undefined) continue;
    if (typeof value !== "string") return `${key} must be text.`;
    if (value.length > LIMITS[key]) return `${key} must be at most ${LIMITS[key]} characters.`;
  }
  if (data.websiteUrl !== undefined && data.websiteUrl !== null) {
    if (typeof data.websiteUrl !== "string") return "websiteUrl must be text.";
    if (data.websiteUrl.length > LIMITS.websiteUrl) return `websiteUrl must be at most ${LIMITS.websiteUrl} characters.`;
  }
  if (data.mode !== undefined && !(CHATBOT_MODES as readonly unknown[]).includes(data.mode)) {
    return `mode must be one of: ${CHATBOT_MODES.join(", ")}.`;
  }
  if (data.responseStyle !== undefined && !(CHATBOT_RESPONSE_STYLES as readonly unknown[]).includes(data.responseStyle)) {
    return `responseStyle must be one of: ${CHATBOT_RESPONSE_STYLES.join(", ")}.`;
  }
  return null;
}
