"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { AuthBackLink } from "@/components/auth-back-link";
import { getClientPostLoginPath } from "@/lib/client-auth";
import { getPublicReturnPath } from "@/lib/auth-navigation";

const HIDE_BACK_PATHS = ["/plans", "/login", "/register"];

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
  const pathname = usePathname();
  const showBack = !HIDE_BACK_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`)
  );

  useSeedAuthReturnHistory();

  return (
    <>
      {showBack && (
        <div className="fixed top-4 left-4 z-50 lg:left-8">
          <AuthBackLink />
        </div>
      )}
      {children}
    </>
  );
}
