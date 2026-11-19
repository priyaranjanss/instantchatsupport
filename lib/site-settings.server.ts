import { prisma } from "@/lib/prisma";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { brand } from "@/tailwind.config";
import {
  defaultSiteSettings,
  type HomepageContent,
  type SiteSettings,
} from "@/lib/site-settings";
import type { SiteSettings as SiteSettingsRecord } from "@prisma/client";
import { siteContact } from "@/lib/site-contact";

function mapDbSettings(settings: SiteSettingsRecord): SiteSettings {
  return {
    siteName: "ICS",
    siteDescription: settings.siteDescription || "",
    keywords: settings.keywords || "",
    googleAnalyticsId: settings.googleAnalyticsId || null,
    logoUrl: settings.logoUrl || null,
    faviconUrl: settings.faviconUrl || null,
    copyright: settings.copyright || null,
    // Contact details live in lib/site-contact.ts.
    contactEmail: siteContact.email,
    contactPhone: siteContact.phone,
    contactAddress: siteContact.address,
    contactWebsite: settings.contactWebsite || null,
    socialMedia: (settings.socialMedia as SiteSettings["socialMedia"]) || null,
    trialEnabled: settings.trialEnabled ?? true,
    trialDays: settings.trialDays ?? 14,
    homepageContent: (settings as SiteSettingsRecord & { homepageContent?: HomepageContent })
      .homepageContent,
  };
}

function publicSettingsFallback(): SiteSettings {
  return {
    ...defaultSiteSettings,
    contactEmail: siteContact.email,
    contactPhone: siteContact.phone,
    contactAddress: siteContact.address,
  };
}

export const getSiteSettings = cache(async (): Promise<SiteSettings> => {
  try {
    const settings = await getOrCreateSiteSettings();
    return mapDbSettings(settings);
  } catch (error) {
    console.error("Error fetching site settings:", error);
    return publicSettingsFallback();
  }
});

/**
 * Read-only settings for marketing pages. Cached so the public layout does not
 * read cookies or write on each request. Admin screens keep getSiteSettings().
 */
export const getCachedSiteSettings = unstable_cache(
  async (): Promise<SiteSettings> => {
    try {
      const settings = await prisma.siteSettings.findFirst({ orderBy: { createdAt: "asc" } });
      return settings ? mapDbSettings(settings) : publicSettingsFallback();
    } catch (error) {
      console.error("Error fetching cached site settings:", error);
      return publicSettingsFallback();
    }
  },
  ["public-site-settings"],
  { revalidate: 300 }
);

const defaultCreateData = {
  siteName: "ICS",
  primaryColor: brand.blue,
  secondaryColor: brand.violet,
  trialEnabled: true,
  trialDays: 14,
  trialReminderDays: 3,
  trialReminderEnabled: true,
};

export async function getOrCreateSiteSettings(): Promise<SiteSettingsRecord> {
  const all = await prisma.siteSettings.findMany({ orderBy: { createdAt: "asc" } });

  if (all.length > 1) {
    await prisma.siteSettings.deleteMany({
      where: { id: { in: all.slice(1).map((s) => s.id) } },
    });
  }

  const existing = all[0];
  if (existing) {
    if (existing.siteName !== "ICS") {
      try {
        const updated = await prisma.siteSettings.update({
          where: { id: existing.id },
          data: { siteName: "ICS" },
        });
        return updated;
      } catch (err) {
        console.error("Failed to update site name:", err);
      }
    }
    return existing;
  }

  return prisma.siteSettings.create({ data: defaultCreateData });
}

function trimOrNull(value: unknown): string | null {
  return typeof value === "string" ? value.trim() || null : null;
}

export function buildEditableSiteSettingsUpdate(body: Record<string, unknown>) {
  return {
    contactEmail: trimOrNull(body.contactEmail),
    contactPhone: trimOrNull(body.contactPhone),
    contactAddress: trimOrNull(body.contactAddress),
    subscriptionPlans: body.subscriptionPlans ?? undefined,
    trialEnabled: typeof body.trialEnabled === "boolean" ? body.trialEnabled : undefined,
    trialDays: typeof body.trialDays === "number" ? body.trialDays : undefined,
    trialReminderDays:
      typeof body.trialReminderDays === "number" ? body.trialReminderDays : undefined,
    trialReminderEnabled:
      typeof body.trialReminderEnabled === "boolean" ? body.trialReminderEnabled : undefined,
  };
}
