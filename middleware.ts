import { NextRequest, NextResponse } from "next/server";
import { verifyHs256Jwt } from "@/lib/edge-jwt";

function resolveClientIp(request: NextRequest): string {
  const cfIp = request.headers.get("cf-connecting-ip");
  if (cfIp) return cfIp;

  const realIpHeader = request.headers.get("x-real-ip");
  if (realIpHeader) return realIpHeader;

  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();

  const ua = request.headers.get("user-agent") || "";
  const accept = request.headers.get("accept") || "";
  const hash = btoa(ua + accept).substring(0, 16);
  return `fallback_${hash}`;
}

async function getSession(request: NextRequest) {
  const token = request.cookies.get("auth_token")?.value;
  const secret = process.env.JWT_SECRET;
  if (!token || !secret) return null;
  return verifyHs256Jwt(token, secret);
}

export default async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/api/")) {
    const response = NextResponse.next();
    response.headers.set("x-real-client-ip", resolveClientIp(request));
    return response;
  }

  const session = await getSession(request);

  if (pathname.startsWith("/dashboard")) {
    if (!session) {
      return NextResponse.redirect(new URL("/login", request.url));
    }
    if (session.role === "SUPER_ADMIN") {
      return NextResponse.redirect(new URL("/super-admin", request.url));
    }
  }

  if (pathname.startsWith("/super-admin")) {
    if (!session) {
      return NextResponse.redirect(new URL("/login", request.url));
    }
    if (session.role !== "SUPER_ADMIN") {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/api/:path*",
    "/dashboard",
    "/dashboard/:path*",
    "/super-admin",
    "/super-admin/:path*",
  ],
};
