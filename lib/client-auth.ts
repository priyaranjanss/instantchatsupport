import type { JWTPayload } from "@/lib/auth";
import { getPostLoginPath } from "@/lib/roles";

export function getClientAuthPayload(): JWTPayload | null {
  if (typeof window === "undefined") return null;

  const token = localStorage.getItem("token");
  if (!token) return null;

  try {
    const payload = JSON.parse(atob(token.split(".")[1])) as JWTPayload & { exp?: number };
    if (payload.exp && payload.exp * 1000 < Date.now()) {
      localStorage.removeItem("token");
      return null;
    }
    return payload;
  } catch {
    localStorage.removeItem("token");
    return null;
  }
}

export function getClientPostLoginPath(): string | null {
  const payload = getClientAuthPayload();
  if (!payload) return null;
  return getPostLoginPath(payload.role);
}

export function isClientDemoUser(): boolean {
  return false;
}

export function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("token");
}

export function authHeaders(extra?: HeadersInit): HeadersInit {
  const token = getAuthToken();
  return {
    ...extra,
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}
