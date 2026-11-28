import type { MetadataRoute } from "next";
import { absoluteUrl } from "@/lib/seo";
import { listPublishedHelpArticles } from "@/lib/help-center";

export const revalidate = 3600;

/** Indexable public pages. Account, checkout, and ticket screens are noindex and stay out. */
const PUBLIC_PAGES: { path: string; priority: number; changeFrequency: "weekly" | "monthly" | "yearly" }[] = [
  { path: "/", priority: 1, changeFrequency: "weekly" },
  { path: "/features", priority: 0.8, changeFrequency: "monthly" },
  { path: "/pricing", priority: 0.9, changeFrequency: "monthly" },
  { path: "/integrations", priority: 0.8, changeFrequency: "monthly" },
  { path: "/integrations/wordpress", priority: 0.8, changeFrequency: "monthly" },
  { path: "/chatbot-cost-in-india", priority: 0.8, changeFrequency: "monthly" },
  { path: "/customer-support-software", priority: 0.9, changeFrequency: "monthly" },
  { path: "/live-chat", priority: 0.8, changeFrequency: "monthly" },
  { path: "/help-desk-ticketing", priority: 0.8, changeFrequency: "monthly" },
  { path: "/enquiry-management", priority: 0.8, changeFrequency: "monthly" },
  { path: "/ai-chatbot-trained-on-your-data", priority: 0.8, changeFrequency: "monthly" },
  { path: "/how-it-works", priority: 0.7, changeFrequency: "monthly" },
  { path: "/use-cases", priority: 0.7, changeFrequency: "monthly" },
  { path: "/help", priority: 0.6, changeFrequency: "weekly" },
  { path: "/contact", priority: 0.5, changeFrequency: "yearly" },
  { path: "/register", priority: 0.5, changeFrequency: "yearly" },
  { path: "/privacy-policy", priority: 0.2, changeFrequency: "yearly" },
  { path: "/terms-of-service", priority: 0.2, changeFrequency: "yearly" },
  { path: "/refund-policy", priority: 0.2, changeFrequency: "yearly" },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages: MetadataRoute.Sitemap = PUBLIC_PAGES.map(({ path, priority, changeFrequency }) => ({
    url: absoluteUrl(path),
    changeFrequency,
    priority,
  }));

  // Help articles live in the database; the static pages still ship if it is unreachable.
  let articles: MetadataRoute.Sitemap = [];
  try {
    const published = await listPublishedHelpArticles();
    articles = published.map((article) => ({
      url: absoluteUrl(`/help/${article.slug}`),
      lastModified: article.updatedAt,
      changeFrequency: "monthly" as const,
      priority: 0.5,
    }));
  } catch (error) {
    console.error("Sitemap: help articles unavailable", error);
  }

  return [...pages, ...articles];
}
