const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1"]);

/**
 * Public links must not inherit an http:// production origin. Local dev stays on http.
 * Also set NEXT_PUBLIC_APP_URL to the https origin in the host environment.
 */
function preferHttps(url: string): string {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.replace(/^\[|\]$/g, "");
    const local = LOCAL_HOSTS.has(host) || host.endsWith(".localhost") || host.endsWith(".local");
    if (!local && parsed.protocol === "http:") parsed.protocol = "https:";
    return parsed.origin;
  } catch {
    return url;
  }
}

export function getAppUrl(): string {
  const url = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/+$/, "");
  if (!url) {
    throw new Error(
      "NEXT_PUBLIC_APP_URL is not set. Add it to .env as a full origin, e.g. http://localhost:3000"
    );
  }
  return preferHttps(url);
}
