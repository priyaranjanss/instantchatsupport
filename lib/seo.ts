import type { Metadata } from "next";
import { getAppUrl } from "@/lib/app-url";

export const SITE_NAME = "Instant Chat Support";
const FALLBACK_ORIGIN = "https://www.instantchatsupport.com";

/** Absolute https origin used for canonicals, sitemap, and JSON-LD. */
export function siteOrigin(): string {
  let raw = FALLBACK_ORIGIN;
  try {
    raw = getAppUrl();
  } catch {
    // Metadata still needs an absolute origin when the env var is missing at build time.
  }
  try {
    const url = new URL(raw);
    const host = url.hostname;
    const local = host === "localhost" || host === "127.0.0.1" || host === "::1" || host.endsWith(".local");
    if (!local && url.protocol === "http:") url.protocol = "https:";
    return url.origin;
  } catch {
    return FALLBACK_ORIGIN;
  }
}

export function absoluteUrl(path: string): string {
  return path === "/" ? `${siteOrigin()}/` : `${siteOrigin()}${path}`;
}

export const OG_IMAGE = { url: "/opengraph-image", width: 1200, height: 630, alt: SITE_NAME };

type PageMetaInput = {
  /** Path of the page, e.g. "/pricing". Becomes the canonical URL. */
  path: string;
  /** Title without the brand suffix (the root template adds it). */
  title: string;
  description: string;
  /** Use the title as-is, without the "| Instant Chat Support" suffix. */
  absoluteTitle?: boolean;
  /** Keep the page out of search results but let crawlers follow its links. */
  noindex?: boolean;
};

/**
 * Metadata for one public page: canonical, Open Graph and Twitter tags all point at the same URL.
 * Page-level openGraph replaces the root one, so everything is set here.
 */
export function pageMetadata({ path, title, description, absoluteTitle, noindex }: PageMetaInput): Metadata {
  const fullTitle = absoluteTitle ? title : `${title} | ${SITE_NAME}`;
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      locale: "en_IN",
      url: path,
      title: fullTitle,
      description,
      images: [OG_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [OG_IMAGE.url],
    },
    ...(noindex ? { robots: { index: false, follow: true } } : {}),
  };
}

/** For account and utility screens that should never appear in search results. */
export function utilityMetadata(title: string, description: string): Metadata {
  return {
    title,
    description,
    alternates: { canonical: null },
    robots: { index: false, follow: false },
  };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function faqJsonLd(items: { question: string; answer: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: { "@type": "Answer", text: item.answer },
    })),
  };
}
