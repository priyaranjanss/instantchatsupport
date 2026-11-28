import { prisma } from "@/lib/prisma";
import { STARTER_HELP_ARTICLES, slugifyHelpTitle } from "@/lib/help-starter";

export { slugifyHelpTitle };

export function isHelpSlug(value: string): boolean {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) && value.length <= 80;
}

export function helpExcerpt(body: string): string {
  const plain = body.replace(/[#>*_`\[\]()]/g, " ").replace(/\s+/g, " ").trim();
  return plain.length > 160 ? `${plain.slice(0, 157)}...` : plain;
}

export async function listPublishedHelpArticles(query?: string) {
  const q = query?.trim().slice(0, 100);
  const articles = await prisma.helpArticle.findMany({
    where: {
      published: true,
      ...(q
        ? {
            OR: [
              { title: { contains: q, mode: "insensitive" } },
              { body: { contains: q, mode: "insensitive" } },
              { category: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy: [{ category: "asc" }, { sortOrder: "asc" }, { title: "asc" }],
    select: { title: true, slug: true, category: true, body: true, updatedAt: true },
  });
  return articles.map((article) => ({
    title: article.title,
    slug: article.slug,
    category: article.category,
    updatedAt: article.updatedAt,
    excerpt: helpExcerpt(article.body),
  }));
}

export async function getPublishedHelpArticle(slug: string) {
  return prisma.helpArticle.findFirst({
    where: { slug, published: true },
  });
}

/** Inserts starter articles that are not already stored. Existing slugs are left as edited. */
export async function ensureStarterHelpArticles() {
  const created: string[] = [];
  for (const article of STARTER_HELP_ARTICLES) {
    const existing = await prisma.helpArticle.findUnique({ where: { slug: article.slug }, select: { id: true } });
    if (existing) continue;
    await prisma.helpArticle.create({
      data: { ...article, published: true },
    });
    created.push(article.slug);
  }
  return created;
}
