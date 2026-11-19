import type { NextRequest } from "next/server";

/** Longest email address allowed by RFC 5321. */
export const EMAIL_MAX_LENGTH = 254;

/**
 * Reads a JSON request body and returns it only when it is a plain object.
 * Invalid JSON, an empty body, `null`, arrays and form-encoded bodies all give `null`,
 * so a route can answer 400 instead of crashing into a 500.
 */
export async function readJsonObject(request: NextRequest | Request): Promise<Record<string, unknown> | null> {
  try {
    const body: unknown = await request.json();
    return body && typeof body === "object" && !Array.isArray(body) ? (body as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export const INVALID_BODY_MESSAGE = "Send a JSON object in the request body.";
