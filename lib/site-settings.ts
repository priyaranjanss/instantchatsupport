import { getDefaultSiteName } from "@/lib/brand";
import {
  mergeSubscriptionPlans,
  type SubscriptionPlansConfig,
} from "@/lib/subscription-plan-defaults";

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
  variant?: "primary" | "outline" | "ghost";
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

export type EditableSiteSettings = {
  contactEmail: string | null;
  contactPhone: string | null;
  contactAddress: string | null;
  appBaseUrl: string | null;
  subscriptionPlans: SubscriptionPlansConfig;
  trialEnabled: boolean;
  trialDays: number;
  trialReminderDays: number;
  trialReminderEnabled: boolean;
};

export const defaultSiteSettings: SiteSettings = {
  siteName: getDefaultSiteName(),
  siteDescription: "AI-powered customer support platform that helps businesses grow and succeed.",
  keywords: "",
  googleAnalyticsId: null,
  logoUrl: null,
  faviconUrl: null,
  copyright: null,
  contactEmail: "support@laconai.com",
  contactPhone: "+1 (555) 123-4567",
  contactAddress: "123 Innovation Drive, Suite 100\nSan Francisco, CA 94105",
  contactWebsite: null,
  appBaseUrl: null,
  socialMedia: {
    facebook: "https://facebook.com/laconai",
    twitter: "https://twitter.com/laconai",
    instagram: "https://instagram.com/laconai",
    linkedin: "https://linkedin.com/company/laconai",
  },
  trialEnabled: true,
  trialDays: 14,
};

/** Static client-side fallback when DB settings are unavailable. */
export const siteConfig = {
  siteName: defaultSiteSettings.siteName,
  siteDescription: defaultSiteSettings.siteDescription,
  logoUrl: defaultSiteSettings.logoUrl,
  contactEmail: defaultSiteSettings.contactEmail,
  contactPhone: defaultSiteSettings.contactPhone,
  contactAddress: defaultSiteSettings.contactAddress,
  copyright: defaultSiteSettings.copyright,
  socialMedia: defaultSiteSettings.socialMedia,
  homepageContent: null as HomepageContent | null,
  trialEnabled: defaultSiteSettings.trialEnabled,
  trialDays: defaultSiteSettings.trialDays,
};

export function mapEditableSiteSettings(data: unknown): EditableSiteSettings {
  const source = (data ?? {}) as Partial<EditableSiteSettings>;
  return {
    contactEmail: source.contactEmail ?? null,
    contactPhone: source.contactPhone ?? null,
    contactAddress: source.contactAddress ?? null,
    appBaseUrl: source.appBaseUrl ?? null,
    subscriptionPlans: mergeSubscriptionPlans(source.subscriptionPlans),
    trialEnabled: source.trialEnabled ?? true,
    trialDays: source.trialDays ?? 14,
    trialReminderDays: source.trialReminderDays ?? 3,
    trialReminderEnabled: source.trialReminderEnabled ?? true,
  };
}

export function serializeEditableSiteSettings(settings: EditableSiteSettings) {
  return {
    contactEmail: settings.contactEmail?.trim() || null,
    contactPhone: settings.contactPhone?.trim() || null,
    contactAddress: settings.contactAddress?.trim() || null,
    appBaseUrl: settings.appBaseUrl?.trim() || null,
    subscriptionPlans: settings.subscriptionPlans,
    trialEnabled: settings.trialEnabled,
    trialDays: settings.trialDays,
    trialReminderDays: settings.trialReminderDays,
    trialReminderEnabled: settings.trialReminderEnabled,
  };
}
