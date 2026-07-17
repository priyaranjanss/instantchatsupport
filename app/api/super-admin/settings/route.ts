import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/middleware";
import { getDefaultSiteName } from "@/lib/brand";
import { brand } from "@/tailwind.config";

// GET - Fetch site settings
export async function GET(request: NextRequest) {
  try {
    requireSuperAdmin(request);

    // Get settings from database (ensure only one record)
    let settings = await prisma.siteSettings.findFirst({
      orderBy: { createdAt: 'asc' } // Get the first/oldest one
    });

    // If multiple records exist, clean them up
    if (settings) {
      const allSettings = await prisma.siteSettings.findMany({
        orderBy: { createdAt: 'asc' }
      });

      if (allSettings.length > 1) {
        // Delete all except the first one
        const idsToDelete = allSettings.slice(1).map(s => s.id);
        await prisma.siteSettings.deleteMany({
          where: { id: { in: idsToDelete } }
        });
        settings = allSettings[0];
      }
    }

    if (!settings) {
      // Create default settings if not exists
      settings = await prisma.siteSettings.create({
        data: {
          siteName: getDefaultSiteName(),
          primaryColor: brand.blue,
          secondaryColor: brand.violet,
          trialEnabled: true,
          trialDays: 14,
          trialReminderDays: 3,
          trialReminderEnabled: true,
        },
      });
    }

    return NextResponse.json(settings);
  } catch (error: any) {
    console.error("Error fetching settings:", error);
    if (error.message === "Unauthorized" || error.message === "Forbidden") {
      return NextResponse.json(
        { error: error.message },
        { status: error.message === "Unauthorized" ? 401 : 403 }
      );
    }
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// PUT - Update site settings
export async function PUT(request: NextRequest) {
  try {
    requireSuperAdmin(request);

    const body = await request.json();

    // Validate site name
    const trimmedSiteName = typeof body.siteName === 'string' ? body.siteName.trim() : '';
    if (!trimmedSiteName) {
      return NextResponse.json(
        { error: "Site Name is required and cannot be empty" },
        { status: 400 }
      );
    }

    // Get or create settings (ensure only one record exists)
    let settings = await prisma.siteSettings.findFirst({
      orderBy: { createdAt: 'asc' } // Get the first/oldest one
    });

    // If multiple records exist, delete extras and keep only the first one
    if (settings) {
      const allSettings = await prisma.siteSettings.findMany({
        orderBy: { createdAt: 'asc' }
      });

      if (allSettings.length > 1) {
        // Delete all except the first one
        const idsToDelete = allSettings.slice(1).map(s => s.id);
        await prisma.siteSettings.deleteMany({
          where: { id: { in: idsToDelete } }
        });
        settings = allSettings[0];
      }
    }

    // Build complete update data - include all fields from body
    const updateData: any = {
      siteName: trimmedSiteName,
      siteDescription: typeof body.siteDescription === 'string'
        ? (body.siteDescription.trim() || null)
        : null,
      keywords: typeof body.keywords === 'string'
        ? (body.keywords.trim() || null)
        : null,
      googleAnalyticsId: typeof body.googleAnalyticsId === 'string'
        ? (body.googleAnalyticsId.trim() || null)
        : null,
      logoUrl: typeof body.logoUrl === 'string'
        ? (body.logoUrl.trim() || null)
        : null,
      copyright: typeof body.copyright === 'string'
        ? (body.copyright.trim() || null)
        : null,
      contactEmail: typeof body.contactEmail === 'string'
        ? (body.contactEmail.trim() || null)
        : null,
      contactPhone: typeof body.contactPhone === 'string'
        ? (body.contactPhone.trim() || null)
        : null,
      contactAddress: typeof body.contactAddress === 'string'
        ? (body.contactAddress.trim() || null)
        : null,
      contactWebsite: typeof body.contactWebsite === 'string'
        ? (body.contactWebsite.trim() || null)
        : null,
      appBaseUrl: typeof body.appBaseUrl === 'string'
        ? (body.appBaseUrl.trim() || null)
        : null,
      socialMedia: body.socialMedia || null,
      subscriptionPlans: body.subscriptionPlans || null,
      // Trial settings
      trialEnabled: typeof body.trialEnabled === 'boolean' ? body.trialEnabled : undefined,
      trialDays: typeof body.trialDays === 'number' ? body.trialDays : undefined,
      trialReminderDays: typeof body.trialReminderDays === 'number' ? body.trialReminderDays : undefined,
      trialReminderEnabled: typeof body.trialReminderEnabled === 'boolean' ? body.trialReminderEnabled : undefined,
    };

    // Update or create settings using upsert
    if (settings) {
      settings = await prisma.siteSettings.update({
        where: { id: settings.id },
        data: updateData,
      });
    } else {
      settings = await prisma.siteSettings.create({
        data: {
          ...updateData,
          primaryColor: brand.blue,
          secondaryColor: brand.violet,
        },
      });
    }

    return NextResponse.json(settings);
  } catch (error: any) {
    console.error("Error updating settings:", error);
    if (error.message === "Unauthorized" || error.message === "Forbidden") {
      return NextResponse.json(
        { error: error.message },
        { status: error.message === "Unauthorized" ? 401 : 403 }
      );
    }
    return NextResponse.json(
      {
        error: error?.message || "Internal server error"
      },
      { status: 500 }
    );
  }
}




