import { NextRequest, NextResponse } from "next/server";

export const AUTH_COOKIE_NAME = "auth_token";
const AUTH_COOKIE_MAX_AGE = 7 * 24 * 60 * 60;

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: AUTH_COOKIE_MAX_AGE,
};

export function getTokenFromRequest(request: NextRequest): string | null {
  const authHeader = request.headers.get("authorization");
  if (authHeader?.startsWith("Bearer ")) {
    return authHeader.substring(7);
  }

  return request.cookies.get(AUTH_COOKIE_NAME)?.value ?? null;
}

export function attachAuthCookie(response: NextResponse, token: string): NextResponse {
  response.cookies.set(AUTH_COOKIE_NAME, token, cookieOptions);
  return response;
}

export function clearAuthCookie(response: NextResponse): NextResponse {
  response.cookies.set(AUTH_COOKIE_NAME, "", {
    ...cookieOptions,
    maxAge: 0,
  });
  return response;
}

export function jsonWithAuthCookie<T extends Record<string, unknown>>(
  body: T,
  init?: ResponseInit
): NextResponse {
  const response = NextResponse.json(body, init);
  const token = typeof body.token === "string" ? body.token : null;
  if (token) {
    attachAuthCookie(response, token);
  }
  return response;
}
