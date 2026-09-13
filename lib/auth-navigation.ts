export const PUBLIC_RETURN_PATH_KEY = "publicReturnPath";

const AUTH_PATH_PREFIXES = [
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
  "/verification",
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
    pathname.startsWith("/privacy-policy") ||
    pathname.startsWith("/terms-of-service")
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
