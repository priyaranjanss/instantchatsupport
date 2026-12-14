import { notFound } from "next/navigation";
import { LandingPage, pickLinks, type LandingContent } from "@/components/site/landing";
import { ALTERNATIVES, PRICE_CHECK, getAlternative } from "@/lib/alternative-pages";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 300;

export function generateStaticParams() {
  return ALTERNATIVES.map((page) => ({ slug: page.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = getAlternative(slug);
  if (!page) return {};
  return pageMetadata({
    path: `/alternatives/${page.slug}`,
    absoluteTitle: true,
    title: page.metaTitle,
    description: page.metaDescription,
  });
}

export default async function AlternativePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = getAlternative(slug);
  if (!page) notFound();

  const content: LandingContent = {
    path: `/alternatives/${page.slug}`,
    breadcrumb: page.name,
    eyebrow: page.eyebrow,
    title: page.headline,
    description: page.description,
    lastVerified: page.lastVerified ?? PRICE_CHECK.recent,
    answer: { title: page.answerTitle, paragraphs: page.paragraphs },
    cards: {
      eyebrow: "On this product",
      title: "What you actually get",
      items: page.cards,
    },
    table: {
      eyebrow: "Compared",
      title: `${page.name} and Instant Chat Support`,
      description: "Prices and features are from the vendor's own page on the date named in the answer above. Open that page before you buy.",
      columns: page.columns,
      rows: page.rows,
    },
    extra: (
      <section className="border-t border-border bg-white py-16 sm:py-24">
        <div className="site-container">
          <h2 className="text-3xl font-semibold tracking-tight">Verdict</h2>
          <p className="mt-4 max-w-3xl text-base leading-7 text-muted-foreground">{page.verdict}</p>
          <h2 className="mt-12 text-3xl font-semibold tracking-tight">Stay with {page.name} if</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {page.stayIf.map((item) => (
              <div key={item.title} className="rounded-lg border border-border p-6">
                <h3 className="text-base font-semibold">{item.title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    ),
    faq: { title: `${page.name} questions`, items: page.faq },
    related: pickLinks(...page.related),
  };

  return <LandingPage content={content} />;
}
