import { PrismaClient } from "@prisma/client";
import { STARTER_HELP_ARTICLES } from "../lib/help-starter.ts";

const prisma = new PrismaClient();

async function main() {
  let created = 0;
  for (const article of STARTER_HELP_ARTICLES) {
    const existing = await prisma.helpArticle.findUnique({
      where: { slug: article.slug },
      select: { id: true },
    });
    if (existing) continue;
    await prisma.helpArticle.create({ data: { ...article, published: true } });
    created += 1;
    console.log("Created help article:", article.slug);
  }
  console.log(`Help starter articles ready. Created ${created}.`);
}

main()
  .catch((error) => {
    console.error("Failed to seed help articles:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
