import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getDefaultSiteName, resolveSiteName } from "@/lib/brand";
import { requireSuperAdmin } from "@/lib/middleware";

// Public endpoint - returns non-sensitive site settings
export async function GET() {
  try {
    const settings = await prisma.siteSettings.findFirst({
      orderBy: { createdAt: "asc" },
    });

    if (!settings) {
      return NextResponse.json({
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
        socialMedia: null,
        trialEnabled: true,
        trialDays: 14,
      });
    }

    // Public plan info — Stripe Price IDs are client-facing (used by Checkout)
    const publicSubscriptionPlans = settings.subscriptionPlans
      ? Object.entries(settings.subscriptionPlans as Record<string, any>).reduce(
          (acc, [key, value]) => {
            acc[key] = {
              name: value?.name || key,
              price: value?.price || 0,
              features: value?.features || [],
              description: value?.description || null,
              limits: value?.limits || null,
            };
            return acc;
          },
          {} as Record<string, any>
        )
      : null;

    let stripePriceIds = settings.stripePriceIds as Record<string, string> | null;

    if (!stripePriceIds && settings.subscriptionPlans) {
      stripePriceIds = {};
      const plans = settings.subscriptionPlans as Record<string, any>;
      if (plans.STARTER?.stripePriceId) stripePriceIds.STARTER = plans.STARTER.stripePriceId;
      if (plans.PROFESSIONAL?.stripePriceId) stripePriceIds.PROFESSIONAL = plans.PROFESSIONAL.stripePriceId;
      if (plans.ENTERPRISE?.stripePriceId) stripePriceIds.ENTERPRISE = plans.ENTERPRISE.stripePriceId;
    }

    return NextResponse.json({
      siteName: resolveSiteName(settings.siteName),
      siteDescription: settings.siteDescription || "",
      keywords: settings.keywords || "",
      googleAnalyticsId: settings.googleAnalyticsId || null,
      logoUrl: settings.logoUrl || null,
      faviconUrl: settings.faviconUrl || null,
      copyright: settings.copyright || null,
      contactEmail: settings.contactEmail || null,
      contactPhone: settings.contactPhone || null,
      contactAddress: settings.contactAddress || null,
      contactWebsite: settings.contactWebsite || null,
      socialMedia: settings.socialMedia || null,
      subscriptionPlans: publicSubscriptionPlans,
      stripePriceIds: stripePriceIds || null,
      trialEnabled: settings.trialEnabled,
      trialDays: settings.trialDays,
      homepageContent: settings.homepageContent || null,
    });
  } catch (error) {
    console.error("Error fetching site settings:", error);
    return NextResponse.json({
      siteName: getDefaultSiteName(),
      siteDescription: "AI-powered customer support platform",
      keywords: "",
      logoUrl: null,
      faviconUrl: null,
      copyright: null,
      contactEmail: null,
      contactPhone: null,
      contactAddress: null,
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
          siteName: body.siteName,
          siteDescription: body.siteDescription,
        },
      });
    } else {
      settings = await prisma.siteSettings.create({
        data: {
          homepageContent: body.homepageContent,
          siteName: body.siteName || getDefaultSiteName(),
        },
      });
    }

    return NextResponse.json({ success: true, settings });
  } catch (error: any) {
    if (error?.message === "Unauthorized") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (error?.message === "Forbidden") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    console.error("Error updating site settings:", error);
    return NextResponse.json(
      { error: "Failed to update settings" },
      { status: 500 }
    );
  }
}
