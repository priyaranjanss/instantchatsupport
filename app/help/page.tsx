import type { Metadata } from "next";
import Link from "next/link";
import { PageIntro, SiteFrame } from "@/components/site/blocks";
import { listHelpArticles } from "@/lib/help-center";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  path: "/help",
  title: "Help Center",
  description: "Guides for installing the chat widget, training the chatbot, the inbox, tickets, billing, and account security.",
});

export default async function HelpPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const query = typeof q === "string" ? q.trim() : "";
  const articles = listHelpArticles(query);
  const categories = new Map<string, typeof articles>();
  for (const article of articles) {
    const group = categories.get(article.category) || [];
    group.push(article);
    categories.set(article.category, group);
  }

  return (
    <SiteFrame>
      <PageIntro
        breadcrumbs={[
          { name: "Home", path: "/" },
          { name: "Help", path: "/help" },
        ]}
        eyebrow="Help center"
        title="How Instant Chat Support works"
        description="Install the widget, train the bot, hand a chat to a person, and manage tickets and billing."
      />
      <div className="site-container py-10 sm:py-14">
        <form action="/help" className="flex flex-col gap-2 sm:flex-row">
          <label className="sr-only" htmlFor="help-search">
            Search help articles
          </label>
          <input
            id="help-search"
            name="q"
            defaultValue={query}
            placeholder="Search titles and articles"
            className="h-11 flex-1 rounded-md border border-border bg-white px-3 text-sm outline-none focus:border-primary"
          />
          <button type="submit" className="h-11 rounded-md bg-navy px-4 text-sm font-medium text-white">
            Search
          </button>
        </form>

        {query ? (
          <p className="mt-4 text-sm text-muted-foreground">
            {articles.length} {articles.length === 1 ? "article" : "articles"} for “{query}”.{" "}
            <Link href="/help" className="text-primary hover:underline">
              Clear search
            </Link>
          </p>
        ) : null}

        {articles.length === 0 ? (
          <p className="mt-10 text-sm text-muted-foreground">
            {query ? "Nothing matched that search." : "No articles are published yet."}
          </p>
        ) : (
          <div className="mt-10 space-y-10">
            {[...categories.entries()].map(([category, items]) => (
              <section key={category}>
                <h2 className="text-lg font-semibold tracking-tight">{category}</h2>
                <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                  {items.map((article) => (
                    <li key={article.slug}>
                      <Link
                        href={`/help/${article.slug}`}
                        className="block h-full rounded-lg border border-border bg-white p-4 transition-colors hover:border-primary/40"
                      >
                        <p className="font-medium">{article.title}</p>
                        <p className="mt-1 text-sm leading-6 text-muted-foreground">{article.excerpt}</p>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>
    </SiteFrame>
  );
}
