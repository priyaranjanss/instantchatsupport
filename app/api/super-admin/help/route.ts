import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin } from "@/lib/middleware";
import { jsonError, routeError } from "@/lib/api-route";
import { ensureStarterHelpArticles, isHelpSlug, slugifyHelpTitle } from "@/lib/help-center";

export async function GET(request: NextRequest) {
  try {
    await requireSuperAdmin(request);
    const articles = await prisma.helpArticle.findMany({
      orderBy: [{ category: "asc" }, { sortOrder: "asc" }, { title: "asc" }],
    });
    return NextResponse.json(articles);
  } catch (error) {
    return routeError("Help articles fetch error:", error, "Failed to load help articles");
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireSuperAdmin(request);
    const body = await request.json().catch(() => null);
    if (body?.seed === true) {
      const created = await ensureStarterHelpArticles();
      return NextResponse.json({ created });
    }

    const title = typeof body?.title === "string" ? body.title.trim() : "";
    const category = typeof body?.category === "string" ? body.category.trim() : "";
    const articleBody = typeof body?.body === "string" ? body.body.trim() : "";
    const slugInput = typeof body?.slug === "string" && body.slug.trim() ? body.slug.trim() : slugifyHelpTitle(title);
    const sortOrder = Number.isFinite(Number(body?.sortOrder)) ? Number(body.sortOrder) : 0;
    const published = body?.published === true;

    if (!title || !category || !articleBody) {
      return jsonError("Title, category, and body are required.", 400);
    }
    if (!isHelpSlug(slugInput)) {
      return jsonError("Use a slug of lowercase letters, numbers, and hyphens.", 400);
    }

    const article = await prisma.helpArticle.create({
      data: { title, slug: slugInput, category, body: articleBody, published, sortOrder },
    });
    return NextResponse.json(article);
  } catch (error) {
    if (error instanceof Error && error.message.includes("Unique constraint")) {
      return jsonError("That slug is already used.", 409);
    }
    return routeError("Help article create error:", error, "Failed to create the article");
  }
}
