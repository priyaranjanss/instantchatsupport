"use client";

import { useEffect } from "react";

function requestUrl(input: RequestInfo | URL): string {
  if (typeof input === "string") return input;
  if (input instanceof URL) return input.href;
  return input.url;
}

/** Login/register/etc. return 401 for bad credentials — never treat those as session expiry */
function isPublicAuthRequest(url: string) {
  return /\/api\/auth\//.test(url);
}

export default function FetchAuthGuard() {
  useEffect(() => {
    const originalFetch = window.fetch.bind(window);

    window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;

      if (url.startsWith("/_next")) return originalFetch(input, init);

      const res = await originalFetch(input, init);

      if (res.status !== 401) return res;
      if (isPublicAuthRequest(requestUrl(input))) return res;
      if (!localStorage.getItem("token")) return res;

      // Deleted / invalid session: clear token + cookie, then leave protected pages
      localStorage.removeItem("token");
      try {
        await originalFetch("/api/auth/logout", {
          method: "POST",
          credentials: "same-origin",
        });
      } catch {
        /* ignore */
      }

      const path = window.location.pathname;
      if (!path.startsWith("/login") && !path.startsWith("/register")) {
        window.location.replace("/login");
      }

      return res;
    };

    return () => {
      window.fetch = originalFetch;
    };
  }, []);

  return null;
}
