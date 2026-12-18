export const PUBLIC_RETURN_PATH_KEY = "publicReturnPath";

/** Where a new account goes after it confirms its email (for example a trial it asked for). */
export const AFTER_CONFIRM_PATH_KEY = "afterConfirmPath";

/** New accounts land here after confirming email when they asked for nothing else. */
export const DEFAULT_AFTER_CONFIRM_PATH = "/dashboard?welcome=1";

const AUTH_PATH_PREFIXES = [
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
  "/confirm-email",
];

const APP_PATH_PREFIXES = ["/dashboard", "/super-admin", "/onboarding"];

/** Marketing pages guests can return to from auth flows */
export function isPublicMarketingPath(pathname: string): boolean {
  if (pathname === "/") return true;
  if (isAuthPath(pathname) || isAppPath(pathname)) return false;
  return (
    pathname.startsWith("/features") ||
    pathname.startsWith("/how-it-works") ||
    pathname.startsWith("/use-cases") ||
    pathname.startsWith("/pricing") ||
    pathname.startsWith("/contact") ||
    pathname.startsWith("/help") ||
    pathname.startsWith("/privacy-policy") ||
    pathname.startsWith("/terms-of-service") ||
    pathname.startsWith("/refund-policy")
  );
}

export function isAuthPath(pathname: string): boolean {
  return AUTH_PATH_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

export function isAppPath(pathname: string): boolean {
  return APP_PATH_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

const MAX_RETURN_PATH_LENGTH = 2048;

/**
 * Only same-site app paths may be replayed after login. Rejects absolute URLs,
 * protocol-relative `//host`, `/api`, and auth paths (which would loop).
 */
export function isSafeReturnPath(value: string | null | undefined): value is string {
  if (!value) return false;
  const path = value.trim();
  if (!path || path.length > MAX_RETURN_PATH_LENGTH) return false;
  if (!path.startsWith("/") || path.startsWith("//") || path.startsWith("/\\")) return false;

  const pathname = path.split("?")[0].split("#")[0];
  if (isAuthPath(pathname) || pathname.startsWith("/api/")) return false;
  return true;
}

export function buildLoginUrl(
  currentPath?: string | null,
  options?: { expired?: boolean }
): string {
  const params = new URLSearchParams();
  if (isSafeReturnPath(currentPath)) params.set("next", currentPath.trim());
  if (options?.expired) params.set("expired", "1");

  const query = params.toString();
  return query ? `/login?${query}` : "/login";
}

export function getPublicReturnPath(): string {
  if (typeof window === "undefined") return "/";

  const stored = sessionStorage.getItem(PUBLIC_RETURN_PATH_KEY);
  if (stored && isPublicMarketingPath(stored)) {
    return stored;
  }

  return "/";
}

export function recordPublicReturnPath(pathname: string): void {
  if (typeof window === "undefined") return;
  if (!isPublicMarketingPath(pathname)) return;
  sessionStorage.setItem(PUBLIC_RETURN_PATH_KEY, pathname);
}
