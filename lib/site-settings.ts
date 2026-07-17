import { prisma } from "@/lib/prisma";
import { cache } from "react";
import { getDefaultSiteName, resolveSiteName } from "@/lib/brand";

export interface SiteSettings {
  siteName: string;
  siteDescription: string;
  keywords: string;
  googleAnalyticsId: string | null;
  logoUrl: string | null;
  faviconUrl: string | null;
  copyright: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  contactAddress: string | null;
  contactWebsite: string | null;
  appBaseUrl: string | null;
  socialMedia?: {
    facebook?: string;
    twitter?: string;
    instagram?: string;
    linkedin?: string;
    youtube?: string;
    github?: string;
  } | null;
  trialEnabled?: boolean;
  trialDays?: number;
  homepageContent?: HomepageContent;
}

export interface CTA {
  text: string;
  url: string;
  variant?: 'primary' | 'outline' | 'ghost';
  openInNewTab?: boolean;
}

export interface CommonSection {
  enabled: boolean;
  title: string;
  description?: string;
  tagline?: string;
}

export interface HomepageContent {
  hero: CommonSection & {
    badgeText?: string;
    ctaPrimary: CTA;
    ctaSecondary: CTA;
    trustIndicators: { id: string; text: string }[];
    heroImage?: string;
  };
  features: CommonSection & {
    items: { id: string; icon: string; title: string; desc: string }[];
  };
  stats: CommonSection & {
    items: { id: string; label: string; value: string; suffix?: string }[];
  };
  testimonials: CommonSection & {
    items: { id: string; name: string; role: string; content: string; avatar?: string }[];
  };
  cta: CommonSection & {
    buttonText?: string;
    buttonUrl?: string;
  };
  legal?: {
    privacyPolicy?: string;
    termsOfService?: string;
  };
  contact?: CommonSection & {
    tagline?: string;
    email?: string;
    socialLink?: string;
    socialLabel?: string;
  };
}

// Default settings fallback
const defaultSettings: SiteSettings = {
  siteName: getDefaultSiteName(),
  siteDescription: "AI-powered customer support platform",
  keywords: "",
  googleAnalyticsId: null,
  logoUrl: null,
  faviconUrl: null,
  copyright: null,
  contactEmail: null,
  contactPhone: null,
  contactAddress: null,
  contactWebsite: null,
  appBaseUrl: null,
  socialMedia: null,
  trialEnabled: true,
  trialDays: 14,
};

// Fetch server-side site settings - returns from cache if called again within the same request via cache()
export const getSiteSettings = cache(async (): Promise<SiteSettings> => {
  try {
    // Get the first/oldest settings record (singleton pattern)
    const settings = await prisma.siteSettings.findFirst({
      orderBy: { createdAt: 'asc' }
    });

    if (!settings) {
      return defaultSettings;
    }

    return {
      siteName: resolveSiteName(settings.siteName),
      siteDescription: settings.siteDescription || "",
      keywords: settings.keywords || "",
      googleAnalyticsId: ((settings as any).googleAnalyticsId as string | null) || null,
      logoUrl: settings.logoUrl || null,
      faviconUrl: settings.faviconUrl || null,
      copyright: settings.copyright || null,
      contactEmail: settings.contactEmail || null,
      contactPhone: settings.contactPhone || null,
      contactAddress: settings.contactAddress || null,
      contactWebsite: settings.contactWebsite || null,
      appBaseUrl: settings.appBaseUrl || null,
      socialMedia: (settings.socialMedia as {
        facebook?: string;
        twitter?: string;
        instagram?: string;
        linkedin?: string;
        youtube?: string;
        github?: string;
      } | null) || null,
      trialEnabled: settings.trialEnabled ?? true,
      trialDays: settings.trialDays ?? 14,
      homepageContent: (settings as any).homepageContent || undefined,
    };
  } catch (error) {
    console.error("Error fetching site settings:", error);
    // Return default settings on error to prevent app crash
    return defaultSettings;
  }
});
