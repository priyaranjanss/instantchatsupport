import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo";
import { HELP_ARTICLES } from "@/lib/help-articles";
import { LEGAL_LAST_UPDATED, PRIVACY_LAST_UPDATED } from "@/lib/legal";

/** ISO dates. Google uses lastmod and ignores changefreq and priority. */
const CONTENT_UPDATED = "2026-12-03";

function isoDate(value: string): Date {
  const parsed = value.includes("-") && value.length === 10 ? value : "";
  if (parsed) return new Date(`${parsed}T00:00:00.000Z`);
  const named = Date.parse(value);
  return new Date(Number.isNaN(named) ? `${CONTENT_UPDATED}T00:00:00.000Z` : named);
}

/** Indexable public pages. Account, checkout, and ticket screens are noindex and stay out. */
const PUBLIC_PAGES: { path: string; lastModified: string }[] = [
  { path: "/", lastModified: CONTENT_UPDATED },
  { path: "/features", lastModified: CONTENT_UPDATED },
  { path: "/pricing", lastModified: CONTENT_UPDATED },
  { path: "/integrations", lastModified: CONTENT_UPDATED },
  { path: "/integrations/wordpress", lastModified: CONTENT_UPDATED },
  { path: "/chatbot-cost-in-india", lastModified: CONTENT_UPDATED },
  { path: "/woocommerce-chatbot", lastModified: CONTENT_UPDATED },
  { path: "/alternatives", lastModified: CONTENT_UPDATED },
  { path: "/alternatives/tidio", lastModified: CONTENT_UPDATED },
  { path: "/alternatives/intercom", lastModified: CONTENT_UPDATED },
  { path: "/alternatives/freshchat", lastModified: CONTENT_UPDATED },
  { path: "/whatsapp", lastModified: CONTENT_UPDATED },
  { path: "/industries/education", lastModified: CONTENT_UPDATED },
  { path: "/industries/real-estate", lastModified: CONTENT_UPDATED },
  { path: "/about", lastModified: CONTENT_UPDATED },
  { path: "/customer-support-software", lastModified: CONTENT_UPDATED },
  { path: "/live-chat", lastModified: CONTENT_UPDATED },
  { path: "/help-desk-ticketing", lastModified: CONTENT_UPDATED },
  { path: "/enquiry-management", lastModified: CONTENT_UPDATED },
  { path: "/ai-chatbot-trained-on-your-data", lastModified: CONTENT_UPDATED },
  { path: "/how-it-works", lastModified: CONTENT_UPDATED },
  { path: "/use-cases", lastModified: CONTENT_UPDATED },
  { path: "/help", lastModified: CONTENT_UPDATED },
  { path: "/contact", lastModified: CONTENT_UPDATED },
  { path: "/register", lastModified: "2026-11-28" },
  { path: "/privacy-policy", lastModified: PRIVACY_LAST_UPDATED },
  { path: "/terms-of-service", lastModified: LEGAL_LAST_UPDATED },
  { path: "/refund-policy", lastModified: LEGAL_LAST_UPDATED },
];

export default function sitemap(): MetadataRoute.Sitemap {
  const pages: MetadataRoute.Sitemap = PUBLIC_PAGES.map(({ path, lastModified }) => ({
    url: absoluteUrl(path),
    lastModified: isoDate(lastModified),
  }));

  const articles: MetadataRoute.Sitemap = HELP_ARTICLES.map((article) => ({
    url: absoluteUrl(`/help/${article.slug}`),
    lastModified: isoDate(article.updated),
  }));

  return [...pages, ...articles];
}
