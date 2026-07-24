import { NextResponse } from "next/server";

const DEV_NOISE =
  /__TURBOPACK__|invocation in|\.next[\\/]|Invalid `prisma\.|prisma\.\w+\.\w+/i;

/** Map known Prisma / DB errors to short user-facing text. */
function mapKnownError(raw: string, error: unknown): string | null {
  const code =
    error && typeof error === "object" && "code" in error
      ? String((error as { code?: unknown }).code)
      : "";

  if (code === "P2002" || /unique constraint failed/i.test(raw)) {
    return "This account could not be set up because of a data conflict. Please try again or contact support.";
  }
  if (code === "P2025" || /record to (update|delete) does not exist/i.test(raw)) {
    return "The requested record was not found.";
  }
  if (/userrole/i.test(raw)) {
    return "Account setup issue. Please try again or contact support.";
  }
  return null;
}

/** Convert any error into a short, user-safe message. */
export function toUserMessage(error: unknown, fallback: string): string {
  const raw =
    error instanceof Error
      ? error.message.trim()
      : typeof error === "string"
        ? error.trim()
        : "";

  if (!raw) return fallback;

  const known = mapKnownError(raw, error);
  if (known) return known;

  if (raw.length > 200 || DEV_NOISE.test(raw)) {
    return fallback;
  }
  return raw;
}

type ApiErrorBody = {
  error?: unknown;
  message?: unknown;
  details?: unknown;
  errors?: unknown;
};

export function getApiErrorMessage(
  data: ApiErrorBody | null | undefined,
  fallback: string
): string {
  if (!data) return fallback;

  for (const key of ["error", "message", "details"] as const) {
    const value = data[key];
    if (typeof value === "string" && value.trim()) {
      return toUserMessage(value, fallback);
    }
  }

  if (Array.isArray(data.errors) && data.errors.length > 0) {
    const first = data.errors[0];
    if (typeof first === "string" && first.trim()) {
      return toUserMessage(first, fallback);
    }
    if (first && typeof first === "object" && "message" in first) {
      return toUserMessage((first as { message?: unknown }).message, fallback);
    }
  }

  return fallback;
}

export async function parseApiResponse<T = Record<string, unknown>>(
  response: Response,
  fallback: string
): Promise<{ data: T | null; error: string | null }> {
  const data = (await response.json().catch(() => null)) as T | null;

  if (!response.ok) {
    return {
      data,
      error: getApiErrorMessage(data as ApiErrorBody | null, fallback),
    };
  }

  return { data, error: null };
}

export async function requestJson<T = Record<string, unknown>>(
  url: string,
  init: RequestInit,
  fallback: string
): Promise<{ data: T | null; error: string | null }> {
  try {
    const response = await fetch(url, {
      ...init,
      credentials: init.credentials ?? "include",
    });
    return parseApiResponse<T>(response, fallback);
  } catch {
    return { data: null, error: "Network error. Please check your connection and try again." };
  }
}

export function apiErrorResponse(error: unknown, fallback: string, status = 500) {
  console.error(fallback, error);
  return NextResponse.json({ error: toUserMessage(error, fallback) }, { status });
}
