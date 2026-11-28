import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { SiteFrame } from "@/components/site/blocks";
import { getPublishedHelpArticle } from "@/lib/help-center";
import { pageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const article = await getPublishedHelpArticle(slug);
  if (!article) return { title: "Article not found", robots: { index: false, follow: true } };
  const description = article.body.replace(/[#>*_`]/g, " ").replace(/\s+/g, " ").trim().slice(0, 160);
  return pageMetadata({ path: `/help/${article.slug}`, title: `${article.title} · Help`, description });
}

export default async function HelpArticlePage({ params }: Params) {
  const { slug } = await params;
  const article = await getPublishedHelpArticle(slug);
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
          Updated {article.updatedAt.toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" })}
        </p>
        <div className="prose prose-slate mt-8 max-w-none prose-headings:font-semibold prose-a:text-primary">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{article.body}</ReactMarkdown>
        </div>
      </article>
    </SiteFrame>
  );
}
