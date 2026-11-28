import type { MetadataRoute } from "next";
import { siteOrigin } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Private app areas. Account and checkout pages carry noindex instead, so crawlers can read that tag.
      disallow: ["/dashboard", "/super-admin", "/api/"],
    },
    sitemap: `${siteOrigin()}/sitemap.xml`,
  };
}
