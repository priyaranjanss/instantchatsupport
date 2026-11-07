/*
 * Which websites a chatbot's widget may run on. One rule, used by both the authorization check
 * (lib/widget-security.ts) and the CORS headers (lib/cors.ts), so they can never disagree.
 *
 *   Website field empty  -> any site.
 *   Website field set    -> that domain, its www. form and any subdomain (example.com allows
 *                           www.example.com and shop.example.com), plus any extra `domains`.
 *   The app's own domain is always allowed (dashboard preview).
 */

export interface ChatbotSites {
  websiteUrl?: string | null;
  domains?: string[] | null;
}

/** "https://www.Example.com/path" or "example.com" -> "example.com"; null if it isn't a host. */
export function hostOf(value?: string | null): string | null {
  const text = value?.trim();
  if (!text) return null;
  try {
    const url = new URL(/^[a-z][a-z\d+.-]*:\/\//i.test(text) ? text : `https://${text}`);
    return url.hostname.replace(/^www\./, "").toLowerCase() || null;
  } catch {
    return null;
  }
}

/** The `domains` list to store for a chatbot: derived from its Website field only. */
export function domainsForWebsite(websiteUrl?: string | null): string[] {
  const host = hostOf(websiteUrl);
  return host ? [host] : [];
}

const matches = (originHost: string, siteHost: string) =>
  originHost === siteHost || originHost.endsWith(`.${siteHost}`);

/** True when a request from `origin` (an Origin or Referer header value) may use this chatbot. */
export function isOriginAllowed(chatbot: ChatbotSites | null | undefined, origin: string | null | undefined): boolean {
  const originHost = hostOf(origin);
  if (!originHost) return false;

  const appHost = hostOf(process.env.NEXT_PUBLIC_APP_URL);
  if (appHost && originHost === appHost) return true;

  const siteHost = hostOf(chatbot?.websiteUrl);
  // The Website field is the switch: empty means "run anywhere", whatever older data says.
  if (!siteHost) return true;

  const allowed = [siteHost, ...(chatbot?.domains ?? []).map(hostOf).filter((h): h is string => Boolean(h))];
  return allowed.some((host) => matches(originHost, host));
}
