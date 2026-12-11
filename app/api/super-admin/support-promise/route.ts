import { NextRequest, NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/middleware";
import { jsonError, routeError } from "@/lib/api-route";
import { getOrCreateSiteSettings } from "@/lib/site-settings.server";
import { validateSupportPromise } from "@/lib/support-promise";
import { SUPPORT_PROMISE_TAG } from "@/lib/support-promise.server";

export async function GET(request: NextRequest) {
  try {
    await requireSuperAdmin(request);
    const settings = await getOrCreateSiteSettings();
    return NextResponse.json({ promise: (settings as { supportPromise?: unknown }).supportPromise ?? null });
  } catch (error) {
    return routeError("Support promise read error:", error);
  }
}

export async function PUT(request: NextRequest) {
  try {
    await requireSuperAdmin(request);
    const result = validateSupportPromise(await request.json().catch(() => null));
    if (!result.ok) return jsonError(result.error, 400);
    const settings = await getOrCreateSiteSettings();
    await prisma.siteSettings.update({ where: { id: settings.id }, data: { supportPromise: result.value } });
    revalidateTag(SUPPORT_PROMISE_TAG, { expire: 0 });
    revalidatePath("/support-promise");
    return NextResponse.json({ promise: result.value });
  } catch (error) {
    return routeError("Support promise save error:", error);
  }
}
