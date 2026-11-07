"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { getClientPostLoginPath } from "@/lib/client-auth";
import { getPublicReturnPath } from "@/lib/auth-navigation";

/**
 * When a guest opens an auth URL directly, seed history so the browser back
 * button returns to the last marketing page (or home) instead of leaving the site.
 */
function useSeedAuthReturnHistory() {
  const pathname = usePathname();

  useEffect(() => {
    let cancelled = false;
    getClientPostLoginPath().then((dest) => {
      if (cancelled || dest) return;

      const returnPath = getPublicReturnPath();
      const currentPath = `${pathname}${window.location.search}`;

      if (window.history.length <= 1 && returnPath !== currentPath) {
        window.history.replaceState({ seededReturn: true }, "", returnPath);
        window.history.pushState({ authPage: true }, "", currentPath);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [pathname]);
}

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  useSeedAuthReturnHistory();
  return <>{children}</>;
}
