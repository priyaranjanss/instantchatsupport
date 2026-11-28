import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { SiteFrame } from "@/components/site/blocks";
import { HELP_ARTICLES } from "@/lib/help-articles";
import { formatHelpDate, getHelpArticle } from "@/lib/help-center";
import { pageMetadata } from "@/lib/seo";

export const dynamicParams = false;

export function generateStaticParams() {
  return HELP_ARTICLES.map((article) => ({ slug: article.slug }));
}

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const article = getHelpArticle(slug);
  if (!article) return { title: "Article not found", robots: { index: false, follow: true } };
  const description = article.body.replace(/[#>*_`]/g, " ").replace(/\s+/g, " ").trim().slice(0, 160);
  return pageMetadata({ path: `/help/${article.slug}`, title: `${article.title} · Help`, description });
}

export default async function HelpArticlePage({ params }: Params) {
  const { slug } = await params;
  const article = getHelpArticle(slug);
  if (!article) notFound();

  return (
    <SiteFrame>
      <article className="site-container max-w-3xl py-10 sm:py-14">
        <p className="text-sm text-muted-foreground">
          <Link href="/help" className="hover:underline">
            Help center
          </Link>
          <span aria-hidden> · </span>
          {article.category}
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">{article.title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Updated {formatHelpDate(article.updated)}
        </p>
        <div className="prose prose-slate mt-8 max-w-none prose-headings:font-semibold prose-a:text-primary">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{article.body}</ReactMarkdown>
        </div>
      </article>
    </SiteFrame>
  );
}
