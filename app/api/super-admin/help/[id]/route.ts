import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/middleware";
import { jsonError, routeError } from "@/lib/api-route";
import { isHelpSlug } from "@/lib/help-center";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(request: NextRequest, { params }: Params) {
  try {
    await requireSuperAdmin(request);
    const { id } = await params;
    const body = await request.json().catch(() => null);
    const existing = await prisma.helpArticle.findUnique({ where: { id } });
    if (!existing) return jsonError("Article not found", 404);

    const data: {
      title?: string;
      slug?: string;
      category?: string;
      body?: string;
      published?: boolean;
      sortOrder?: number;
    } = {};
    if (typeof body?.title === "string" && body.title.trim()) data.title = body.title.trim();
    if (typeof body?.category === "string" && body.category.trim()) data.category = body.category.trim();
    if (typeof body?.body === "string" && body.body.trim()) data.body = body.body.trim();
    if (typeof body?.slug === "string" && body.slug.trim()) {
      if (!isHelpSlug(body.slug.trim())) return jsonError("Use a slug of lowercase letters, numbers, and hyphens.", 400);
      data.slug = body.slug.trim();
    }
    if (typeof body?.published === "boolean") data.published = body.published;
    if (Number.isFinite(Number(body?.sortOrder))) data.sortOrder = Number(body.sortOrder);

    const article = await prisma.helpArticle.update({ where: { id }, data });
    return NextResponse.json(article);
  } catch (error) {
    if (error instanceof Error && error.message.includes("Unique constraint")) {
      return jsonError("That slug is already used.", 409);
    }
    return routeError("Help article update error:", error, "Failed to update the article");
  }
}
