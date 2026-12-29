import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo";
import { HELP_ARTICLES } from "@/lib/help-articles";
import { ALTERNATIVES } from "@/lib/alternative-pages";
import { INDUSTRIES } from "@/lib/industry-pages";
import { LEGAL_LAST_UPDATED, PRIVACY_LAST_UPDATED } from "@/lib/legal";

/** ISO dates. Google uses lastmod and ignores changefreq and priority. */
const CONTENT_UPDATED = "2026-12-03";
/** Pages added or rewritten in the December 2026 search update. */
const SEO_UPDATED = "2026-12-14";
/** Pages added or changed in the December 2026 visibility rounds. */
const ROUND_UPDATED = "2026-12-27";
const ROUND_PATHS = new Set(["/alternatives/chatbase", "/alternatives/crisp", "/alternatives", "/chatbot-cost-in-india"]);
const UPDATED_PATHS = new Set(["/use-cases", "/alternatives", "/pricing", "/chatbot-cost-in-india", "/industries/agencies", "/industries/clinics", "/alternatives/zoho-salesiq"]);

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
  { path: "/whatsapp", lastModified: CONTENT_UPDATED },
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
  // Comparison and industry pages come from their data files, so a new page is never left out.
  const generated = [
    ...ALTERNATIVES.map((page) => `/alternatives/${page.slug}`),
    ...INDUSTRIES.map((page) => `/industries/${page.slug}`),
  ].map((path) => ({ path, lastModified: CONTENT_UPDATED }));

  const pages: MetadataRoute.Sitemap = [...PUBLIC_PAGES, ...generated].map(({ path, lastModified }) => ({
    url: absoluteUrl(path),
    lastModified: isoDate(ROUND_PATHS.has(path) ? ROUND_UPDATED : UPDATED_PATHS.has(path) ? SEO_UPDATED : lastModified),
  }));

  const articles: MetadataRoute.Sitemap = HELP_ARTICLES.map((article) => ({
    url: absoluteUrl(`/help/${article.slug}`),
    lastModified: isoDate(article.updated),
  }));

  return [...pages, ...articles];
}
