import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/middleware";
import {
  buildEditableSiteSettingsUpdate,
  getOrCreateSiteSettings,
} from "@/lib/site-settings.server";

function authErrorResponse(error: Error) {
  if (error.message === "Unauthorized" || error.message === "Forbidden") {
    return {
      status: error.message === "Unauthorized" ? 401 : 403,
      body: { error: error.message },
    };
  }
  return null;
}

export async function GET(request: NextRequest) {
  try {
    await requireSuperAdmin(request);
    const settings = await getOrCreateSiteSettings();
    return NextResponse.json(settings);
  } catch (error: any) {
    console.error("Error fetching settings:", error);
    const authError = authErrorResponse(error);
    if (authError) {
      return NextResponse.json(authError.body, { status: authError.status });
    }
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    await requireSuperAdmin(request);
    const body = await request.json();
    const settings = await getOrCreateSiteSettings();
    const updateData = buildEditableSiteSettingsUpdate(body);

    const updated = await prisma.siteSettings.update({
      where: { id: settings.id },
      data: updateData,
    });

    return NextResponse.json(updated);
  } catch (error: any) {
    console.error("Error updating settings:", error);
    const authError = authErrorResponse(error);
    if (authError) {
      return NextResponse.json(authError.body, { status: authError.status });
    }
    return NextResponse.json(
      { error: error?.message || "Internal server error" },
      { status: 500 }
    );
  }
}
