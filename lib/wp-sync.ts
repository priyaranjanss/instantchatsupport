/** Pure helpers for the WordPress plugin's publish pings. */

function hostOf(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value.startsWith("http") ? value : `https://${value}`);
    return url.hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return null;
  }
}

/** True when the page is on one of the chatbot's own sites (www. ignored). */
export function isOnSite(pageUrl: string, siteUrls: Array<string | null | undefined>): boolean {
  const host = hostOf(pageUrl);
  if (!host) return false;
  return siteUrls.some((site) => hostOf(site) === host);
}

/** A failed fetch that means the page is gone, not that the site is down. */
export function pageIsGone(errorMessage: string): boolean {
  return /\(Status: (404|410)\)/.test(errorMessage);
}

export function normalizePageUrl(raw: string): string | null {
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    url.hash = "";
    return url.toString();
  } catch {
    return null;
  }
}
