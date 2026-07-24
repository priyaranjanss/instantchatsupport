import { NextRequest, NextResponse } from "next/server";

function resolveClientIp(request: NextRequest): string {
  const cfIp = request.headers.get("cf-connecting-ip");
  if (cfIp) return cfIp;

  const realIpHeader = request.headers.get("x-real-ip");
  if (realIpHeader) return realIpHeader;

  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();

  const ua = request.headers.get("user-agent") || "";
  const accept = request.headers.get("accept") || "";
  const hash = Buffer.from(ua + accept).toString("base64").substring(0, 16);
  return `fallback_${hash}`;
}

/** IP header only — page auth is handled by client layouts + API Bearer tokens. */
export default function middleware(request: NextRequest) {
  const response = NextResponse.next();
  response.headers.set("x-real-client-ip", resolveClientIp(request));
  return response;
}

export const config = {
  matcher: ["/api/:path*"],
};
