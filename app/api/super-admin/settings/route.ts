import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/middleware";
import { routeError } from "@/lib/api-route";
import {
  buildEditableSiteSettingsUpdate,
  getOrCreateSiteSettings,
} from "@/lib/site-settings.server";

function withoutSecrets(settings: Awaited<ReturnType<typeof getOrCreateSiteSettings>>) {
  const {
    razorpayKeySecret: _s1,
    openaiApiKey: _s2,
    geminiApiKey: _s3,
    otherApiKeys: _s4,
    ...safe
  } = settings as typeof settings & {
    razorpayKeySecret?: string | null;
    openaiApiKey?: string | null;
    geminiApiKey?: string | null;
    otherApiKeys?: unknown;
  };
  return { ...safe, razorpayKeyId: settings.razorpayKeyId ? "set" : null };
}

export async function GET(request: NextRequest) {
  try {
    await requireSuperAdmin(request);
    return NextResponse.json(withoutSecrets(await getOrCreateSiteSettings()));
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

    return NextResponse.json(withoutSecrets(updated));
  } catch (error) {
    return routeError("Error updating settings:", error);
  }
}
