import { HELP_ARTICLES, type HelpArticle } from "@/lib/help-articles";

export type { HelpArticle };

export function helpExcerpt(body: string): string {
  const plain = body.replace(/[#>*_`\[\]()]/g, " ").replace(/\s+/g, " ").trim();
  return plain.length > 160 ? `${plain.slice(0, 157)}...` : plain;
}

/** Articles sorted by category, then sortOrder, then title, optionally filtered by a search query. */
export function listHelpArticles(query?: string) {
  const q = query?.trim().slice(0, 100).toLowerCase();
  return HELP_ARTICLES.filter(
    (article) =>
      !q ||
      article.title.toLowerCase().includes(q) ||
      article.body.toLowerCase().includes(q) ||
      article.category.toLowerCase().includes(q)
  )
    .slice()
    .sort(
      (a, b) =>
        a.category.localeCompare(b.category) || a.sortOrder - b.sortOrder || a.title.localeCompare(b.title)
    )
    .map((article) => ({
      title: article.title,
      slug: article.slug,
      category: article.category,
      updated: article.updated,
      excerpt: helpExcerpt(article.body),
    }));
}

export function getHelpArticle(slug: string): HelpArticle | null {
  return HELP_ARTICLES.find((article) => article.slug === slug) ?? null;
}

/** "2026-11-28" → "28 November 2026". */
export function formatHelpDate(value: string): string {
  return new Date(`${value}T00:00:00Z`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}
