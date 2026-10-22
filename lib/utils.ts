import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export {
  toUserMessage as getErrorMessage,
  getApiErrorMessage,
  parseApiResponse,
  requestJson,
} from "@/lib/api-errors";

export function formatDate(date: Date | string): string {
  return new Date(date).toLocaleDateString("en-US", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

export function formatDateTime(date: Date | string): string {
  return new Date(date).toLocaleDateString("en-US", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Hostname without the `www.` prefix; unparseable input is treated as a bare domain. */
export function extractDomainFromUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const urlObj = new URL(/^https?:\/\//.test(url) ? url : `https://${url}`);
    return urlObj.hostname.replace(/^www\./, '');
  } catch {
    return url.replace(/^www\./, '').replace(/^https?:\/\//, '');
  }
}

/** Adds the websiteUrl domain to `existingDomains` unless an equivalent entry is already present. */
export function mergeDomains(websiteUrl: string | null | undefined, existingDomains: string[] = []): string[] {
  const domainFromUrl = extractDomainFromUrl(websiteUrl);
  if (!domainFromUrl) return existingDomains;

  const normalizedExisting = existingDomains.map(d => {
    try {
      if (/^https?:\/\//.test(d)) return new URL(d).hostname.replace(/^www\./, '');
      return d.replace(/^www\./, '');
    } catch {
      return d.replace(/^www\./, '');
    }
  });

  return normalizedExisting.includes(domainFromUrl)
    ? existingDomains
    : [...existingDomains, domainFromUrl];
}

/** Only http(s) or same-origin paths; anything else (javascript:, data:) is dropped. */
export function safeHref(url: string | null | undefined): string | undefined {
  if (!url) return undefined;
  const value = url.trim();
  if (/^https?:\/\//i.test(value) || /^\/(?!\/)/.test(value)) return value;
  return undefined;
}
