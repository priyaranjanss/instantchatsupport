import type { MetadataRoute } from "next";
import { siteOrigin } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Googlebot, Bingbot, OAI-SearchBot, and PerplexityBot use this same group.
      // Do not add a stricter user-agent rule for them. Private areas stay disallowed.
      disallow: ["/dashboard", "/super-admin", "/api/", "/payment", "/widget-preview"],
    },
    sitemap: `${siteOrigin()}/sitemap.xml`,
  };
}
