import { NextRequest, NextResponse } from "next/server";
import { verifyHs256Jwt } from "@/lib/edge-jwt";
import { buildLoginUrl } from "@/lib/auth-navigation";

let warnedNoFallbackSalt = false;

function resolveClientIp(request: NextRequest): string {
  const trustProxyHeaders = process.env.TRUST_PROXY_HEADERS === "true";
  const depth = parseInt(process.env.TRUSTED_PROXY_DEPTH || "0", 10) || 0;

  // Only trusted when the deployment declares it sits behind Cloudflare/nginx
  // that sets (and overwrites) these headers; otherwise they are client-supplied.
  if (trustProxyHeaders) {
    const cfIp = request.headers.get("cf-connecting-ip");
    if (cfIp) return cfIp;
    const realIpHeader = request.headers.get("x-real-ip");
    if (realIpHeader) return realIpHeader;
  }

  // TRUSTED_PROXY_DEPTH = number of trusted proxies prepending XFF hops.
  // Take the hop appended by our own proxy (depth-from-right); entries further
  // left are attacker-controlled. With depth 0, XFF is ignored entirely.
  if (depth > 0) {
    const forwarded = request.headers.get("x-forwarded-for");
    if (forwarded) {
      const hops = forwarded.split(",").map((hop) => hop.trim()).filter(Boolean);
      if (hops.length >= depth) return hops[hops.length - depth];
    }
  }

  const ua = request.headers.get("user-agent") || "";
  const accept = request.headers.get("accept") || "";
  const salt = process.env.IP_FALLBACK_SALT || "";
  if (!salt && !warnedNoFallbackSalt) {
    warnedNoFallbackSalt = true;
    console.warn(
      "[middleware] No trusted proxy configured (TRUST_PROXY_HEADERS/TRUSTED_PROXY_DEPTH) and IP_FALLBACK_SALT is unset — rate-limit fallback buckets are attacker-rotatable."
    );
  }
  const hash = btoa(salt + ua + accept).substring(0, 16);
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

  // IndexNow key file. The build also writes public/<key>.txt when INDEXNOW_KEY is set.
  const indexNowKey = process.env.INDEXNOW_KEY?.trim();
  if (indexNowKey && pathname === `/${indexNowKey}.txt`) {
    return new NextResponse(indexNowKey, {
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }

  if (pathname.startsWith("/api/")) {
    // Overwrite on the forwarded request so route handlers never see a client-supplied value.
    const headers = new Headers(request.headers);
    headers.set("x-real-client-ip", resolveClientIp(request));
    return NextResponse.next({ request: { headers } });
  }

  const session = await getSession(request);
  const intendedPath = `${pathname}${request.nextUrl.search}`;

  // Client navigation treats /onboarding as an app path. The live step is /plans.
  if (pathname === "/onboarding" || pathname.startsWith("/onboarding/")) {
    if (!session) {
      return NextResponse.redirect(new URL(buildLoginUrl(intendedPath), request.url));
    }
    return NextResponse.redirect(new URL("/plans", request.url));
  }

  if (pathname.startsWith("/dashboard")) {
    if (!session) {
      return NextResponse.redirect(new URL(buildLoginUrl(intendedPath), request.url));
    }
    if (session.role === "SUPER_ADMIN") {
      return NextResponse.redirect(new URL("/super-admin", request.url));
    }
  }

  if (pathname.startsWith("/super-admin")) {
    if (!session) {
      return NextResponse.redirect(new URL(buildLoginUrl(intendedPath), request.url));
    }
    if (session.role !== "SUPER_ADMIN") {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    // /api/ai/chat is left out. Middleware on a route handler buffers the body,
    // so Netlify delivered the first token and the finished reply together.
    "/api/((?!ai/chat$).*)",
    "/onboarding",
    "/onboarding/:path*",
    "/dashboard",
    "/dashboard/:path*",
    "/super-admin",
    "/super-admin/:path*",
    "/:indexNowKey.txt",
  ],
};
