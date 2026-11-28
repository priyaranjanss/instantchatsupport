import type { MetadataRoute } from "next";
import { getAppUrl } from "@/lib/app-url";

const PUBLIC_PATHS = [
  "/",
  "/features",
  "/how-it-works",
  "/use-cases",
  "/pricing",
  "/contact",
  "/help",
  "/privacy-policy",
  "/terms-of-service",
  "/refund-policy",
  "/login",
  "/register",
];

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = getAppUrl();
  return PUBLIC_PATHS.map((path) => ({
    url: path === "/" ? `${origin}/` : `${origin}${path}`,
    changeFrequency: path === "/" ? "weekly" : "monthly",
    priority: path === "/" ? 1 : 0.7,
  }));
}
