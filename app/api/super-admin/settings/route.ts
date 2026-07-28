import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/middleware";
import { routeError } from "@/lib/api-route";
import {
  buildEditableSiteSettingsUpdate,
  getOrCreateSiteSettings,
} from "@/lib/site-settings.server";

export async function GET(request: NextRequest) {
  try {
    await requireSuperAdmin(request);
    const settings = await getOrCreateSiteSettings();
    return NextResponse.json(settings);
  } catch (error) {
    return routeError("Error fetching settings:", error);
  }
}

export async function PUT(request: NextRequest) {
  try {
    await requireSuperAdmin(request);
    const body = await request.json();
    const settings = await getOrCreateSiteSettings();

    const updated = await prisma.siteSettings.update({
      where: { id: settings.id },
      data: buildEditableSiteSettingsUpdate(body),
    });

    return NextResponse.json(updated);
  } catch (error) {
    return routeError("Error updating settings:", error);
  }
}
