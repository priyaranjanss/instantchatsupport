import { notFound } from "next/navigation";
import { LandingPage, pickLinks, type LandingContent } from "@/components/site/landing";
import { getIndustry, INDUSTRIES } from "@/lib/industry-pages";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 300;

export function generateStaticParams() {
  return INDUSTRIES.map((page) => ({ slug: page.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = getIndustry(slug);
  if (!page) return {};
  return pageMetadata({
    path: `/industries/${page.slug}`,
    absoluteTitle: true,
    title: page.metaTitle,
    description: page.metaDescription,
  });
}

export default async function IndustryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = getIndustry(slug);
  if (!page) notFound();

  const content: LandingContent = {
    path: `/industries/${page.slug}`,
    breadcrumb: page.breadcrumb,
    eyebrow: page.eyebrow,
    title: page.headline,
    description: page.description,
    answer: { title: page.answerTitle, paragraphs: page.paragraphs },
    cards: { eyebrow: "Fit", title: "Where it helps", items: page.cards },
    steps: { title: "How a team sets it up", items: page.steps },
    faq: { title: "Questions", items: page.faq },
    related: pickLinks(...page.related),
  };

  return <LandingPage content={content} />;
}
