import { EMAIL_MAX_LENGTH } from "@/lib/request-body";

export const LEAD_STATUSES = ["NEW", "CONTACTED", "QUALIFIED", "NEGOTIATING", "WON", "LOST"] as const;
export const LEAD_SOURCES = ["CHATBOT", "WEBSITE", "EMAIL", "PHONE", "SOCIAL_MEDIA", "REFERRAL", "OTHER"] as const;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const TEXT_LIMITS = {
  name: 200,
  phone: 40,
  company: 200,
  position: 200,
  notes: 5000,
  keyInformation: 5000,
} as const;

type LeadInputResult = { data: Record<string, unknown>; error?: undefined } | { error: string; data?: undefined };

function isBlank(value: unknown) {
  return value === undefined || value === null || (typeof value === "string" && value.trim() === "");
}

function stringList(value: unknown, label: string): string[] | string {
  if (!Array.isArray(value) || value.length > 50 || value.some((v) => typeof v !== "string" || v.length > 100)) {
    return `${label} must be a list of up to 50 short text items.`;
  }
  return value.map((v) => (v as string).trim()).filter(Boolean);
}

/**
 * Validates the editable lead fields of a request body.
 * With `partial` (PATCH) only fields that are present are checked; without it (POST) `name` is required.
 * Returns clean values ready for Prisma, or a single user-facing error message.
 */
export function parseLeadInput(body: Record<string, unknown>, partial: boolean): LeadInputResult {
  const data: Record<string, unknown> = {};

  if (!partial || body.name !== undefined) {
    if (typeof body.name !== "string" || !body.name.trim()) return { error: "Name is required." };
    const name = body.name.trim();
    if (name.length > TEXT_LIMITS.name) return { error: `Name must be at most ${TEXT_LIMITS.name} characters.` };
    data.name = name;
  }

  if (body.email !== undefined) {
    if (isBlank(body.email)) data.email = null;
    else {
      const email = typeof body.email === "string" ? body.email.trim() : "";
      if (!email || email.length > EMAIL_MAX_LENGTH || !EMAIL_RE.test(email)) return { error: "Enter a valid email address." };
      data.email = email;
    }
  }

  for (const key of ["phone", "company", "position", "notes", "keyInformation"] as const) {
    if (body[key] === undefined) continue;
    if (isBlank(body[key])) {
      data[key] = null;
      continue;
    }
    const value = body[key];
    if (typeof value !== "string") return { error: `${key} must be text.` };
    if (value.length > TEXT_LIMITS[key]) return { error: `${key} must be at most ${TEXT_LIMITS[key]} characters.` };
    data[key] = value.trim();
  }

  if (body.status !== undefined) {
    if (!(LEAD_STATUSES as readonly unknown[]).includes(body.status)) {
      return { error: `Status must be one of: ${LEAD_STATUSES.join(", ")}.` };
    }
    data.status = body.status;
  }

  if (body.source !== undefined) {
    if (!(LEAD_SOURCES as readonly unknown[]).includes(body.source)) {
      return { error: `Source must be one of: ${LEAD_SOURCES.join(", ")}.` };
    }
    data.source = body.source;
  }

  if (body.value !== undefined) {
    if (body.value === null || body.value === "") data.value = null;
    else if (typeof body.value !== "number" || !Number.isFinite(body.value) || body.value < 0) {
      return { error: "Value must be a number of 0 or more." };
    } else data.value = body.value;
  }

  if (body.probability !== undefined) {
    if (body.probability === null || body.probability === "") data.probability = null;
    else if (typeof body.probability !== "number" || !Number.isInteger(body.probability) || body.probability < 0 || body.probability > 100) {
      return { error: "Probability must be a whole number from 0 to 100." };
    } else data.probability = body.probability;
  }

  for (const key of ["interests", "tags"] as const) {
    if (body[key] === undefined) continue;
    const list = stringList(body[key], key === "tags" ? "Tags" : "Interests");
    if (typeof list === "string") return { error: list };
    data[key] = list;
  }

  for (const key of ["lastContactedAt", "expectedCloseDate"] as const) {
    if (body[key] === undefined) continue;
    if (!body[key]) {
      data[key] = null;
      continue;
    }
    const date = typeof body[key] === "string" || typeof body[key] === "number" ? new Date(body[key] as string | number) : null;
    if (!date || Number.isNaN(date.getTime())) return { error: `${key} must be a valid date.` };
    data[key] = date;
  }

  return { data };
}
