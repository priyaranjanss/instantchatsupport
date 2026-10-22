"use client";

import { useEffect } from "react";
import { clearSessionCache } from "@/lib/client-auth";
import { buildLoginUrl } from "@/lib/auth-navigation";

function requestUrl(input: RequestInfo | URL): string {
  if (typeof input === "string") return input;
  if (input instanceof URL) return input.href;
  return input.url;
}

/** Login/register/etc. return 401 for bad credentials — never treat those as session expiry */
function isPublicAuthRequest(url: string) {
  return /\/api\/auth\//.test(url);
}

const PROTECTED_PREFIXES = ["/dashboard", "/super-admin"];

export default function FetchAuthGuard() {
  useEffect(() => {
    const originalFetch = window.fetch.bind(window);

    window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;

      if (url.startsWith("/_next")) return originalFetch(input, init);

      const res = await originalFetch(input, init);

      if (res.status !== 401) return res;
      if (isPublicAuthRequest(requestUrl(input))) return res;

      clearSessionCache();

      const path = window.location.pathname;
      const onProtectedRoute = PROTECTED_PREFIXES.some(
        (prefix) => path === prefix || path.startsWith(`${prefix}/`)
      );
      if (!onProtectedRoute) return res;

      // The 401 already means the session is invalid — do not POST /api/auth/logout,
      // which bumps tokenVersion and revokes the user's other devices.
      window.location.replace(
        buildLoginUrl(`${path}${window.location.search}`, { expired: true })
      );

      return res;
    };

    return () => {
      window.fetch = originalFetch;
    };
  }, []);

  return null;
}
