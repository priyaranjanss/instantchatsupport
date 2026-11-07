import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/middleware";
import { routeError } from "@/lib/api-route";
import { mergeSubscriptionPlans } from "@/lib/subscription-plan-defaults";
import { siteContact } from "@/lib/site-contact";

// Public endpoint - returns non-sensitive site settings
export async function GET() {
  try {
    const settings = await prisma.siteSettings.findFirst({
      orderBy: { createdAt: "asc" },
    });

    if (!settings) {
      return NextResponse.json({
        siteName: "ICS",
        siteDescription: "AI-powered customer support platform",
        keywords: "",
        googleAnalyticsId: null,
        logoUrl: null,
        faviconUrl: null,
        copyright: null,
        contactEmail: siteContact.email,
        contactPhone: siteContact.phone,
        contactAddress: siteContact.address,
        contactWebsite: null,
        socialMedia: null,
        trialEnabled: true,
        trialDays: 14,
      });
    }

    // Public plan info, merged with defaults so prices match what checkout charges
    const publicSubscriptionPlans = settings.subscriptionPlans
      ? Object.entries(mergeSubscriptionPlans(settings.subscriptionPlans)).reduce(
          (acc, [key, value]) => {
            acc[key] = {
              name: value.name || key,
              price: value.price,
              features: value.features || [],
              description: value.description || null,
              limits: value.limits || null,
              isCustom: !!value.isCustom,
            };
            return acc;
          },
          {} as Record<string, any>
        )
      : null;

    return NextResponse.json({
      siteName: "ICS",
      siteDescription: settings.siteDescription || "",
      keywords: settings.keywords || "",
      googleAnalyticsId: settings.googleAnalyticsId || null,
      logoUrl: settings.logoUrl || null,
      faviconUrl: settings.faviconUrl || null,
      copyright: settings.copyright || null,
      contactEmail: siteContact.email,
      contactPhone: siteContact.phone,
      contactAddress: siteContact.address,
      contactWebsite: settings.contactWebsite || null,
      socialMedia: settings.socialMedia || null,
      subscriptionPlans: publicSubscriptionPlans,
      trialEnabled: settings.trialEnabled,
      trialDays: settings.trialDays,
      homepageContent: settings.homepageContent || null,
    });
  } catch (error) {
    console.error("Error fetching site settings:", error);
    return NextResponse.json({
      siteName: "ICS",
      siteDescription: "AI-powered customer support platform",
      keywords: "",
      logoUrl: null,
      faviconUrl: null,
      copyright: null,
      contactEmail: siteContact.email,
      contactPhone: siteContact.phone,
      contactAddress: siteContact.address,
      contactWebsite: null,
      socialMedia: null,
    });
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireSuperAdmin(request);

    const body = await request.json();

    let settings = await prisma.siteSettings.findFirst({
      orderBy: { createdAt: "asc" },
    });

    if (settings) {
      settings = await prisma.siteSettings.update({
        where: { id: settings.id },
        data: {
          homepageContent: body.homepageContent,
          siteName: "ICS",
          siteDescription: body.siteDescription,
        },
      });
    } else {
      settings = await prisma.siteSettings.create({
        data: {
          homepageContent: body.homepageContent,
          siteName: "ICS",
        },
      });
    }

    return NextResponse.json({ success: true, settings });
  } catch (error) {
    return routeError("Error updating site settings:", error, "Failed to update settings");
  }
}
