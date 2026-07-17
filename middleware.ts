import { NextRequest, NextResponse } from "next/server";

export default function middleware(request: NextRequest) {
  // Get real IP from socket (if available) or from trusted proxy headers
  // In Next.js, we need to access the underlying Node.js request
  // This is a workaround - we'll set a custom header with the real IP

  // Try to get real IP from various sources
  let realIp: string | null = null;

  // 1. Try CF-Connecting-IP (Cloudflare - trustworthy)
  const cfIp = request.headers.get("cf-connecting-ip");
  if (cfIp) {
    realIp = cfIp;
  }

  // 2. Try X-Real-IP (Nginx/other proxies - can be spoofed, but we'll use it if CF not available)
  if (!realIp) {
    const realIpHeader = request.headers.get("x-real-ip");
    if (realIpHeader) {
      realIp = realIpHeader;
    }
  }

  // 3. Try X-Forwarded-For (take first IP - original client)
  // Note: This can be spoofed, but in production behind a trusted proxy it's safe
  if (!realIp) {
    const forwarded = request.headers.get("x-forwarded-for");
    if (forwarded) {
      realIp = forwarded.split(",")[0].trim();
    }
  }

  // 4. If no proxy headers, we can't get real IP in Next.js without socket access
  // In this case, we'll use a fallback
  if (!realIp) {
    // In development or direct connection, IP might not be available
    // We'll use a hash of user-agent + other factors as fallback
    const ua = request.headers.get("user-agent") || "";
    const accept = request.headers.get("accept") || "";
    // Simple hash (not cryptographically secure, but good enough for rate limiting)
    const hash = Buffer.from(ua + accept).toString("base64").substring(0, 16);
    realIp = `fallback_${hash}`;
  }

  // Set custom header with real IP for API routes to use
  const response = NextResponse.next();
  response.headers.set("x-real-client-ip", realIp);

  return response;
}

export const config = {
  matcher: [
    "/api/:path*",
  ],
};




