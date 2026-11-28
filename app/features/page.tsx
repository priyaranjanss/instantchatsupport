import Link from "next/link";
import { Button } from "@/components/ui/button";
import { CtaBand, PageIntro, SiteFrame } from "@/components/site/blocks";
import { featureCategories } from "@/lib/features-page-content";
import { getPublicSite } from "@/lib/public-data.server";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 300;
export const metadata = pageMetadata({
  path: "/features",
  absoluteTitle: true,
  title: "AI Chatbot Features: Knowledge Base, Inbox, Handoff & Leads",
  description:
    "Train an AI chatbot on PDFs, text, and web pages, answer with hybrid search, hand chats to a person from a shared inbox, and capture leads and tickets. Every feature, explained.",
});

export default async function FeaturesPage() {
  const site = await getPublicSite();
  const total = featureCategories.reduce((sum, category) => sum + category.features.length, 0);

  return (
    <SiteFrame>
      <PageIntro
        eyebrow="Features"
        title={
          <>
            Everything your support team needs, <span className="text-gradient">in one place</span>
          </>
        }
        description={`${featureCategories.length} areas and ${total} capabilities, from AI answers and a shared inbox to lead capture, ticketing and billing.`}
        actions={
          <>
            <Button asChild size="lg">
              <Link href="/register">Start free</Link>
            </Button>
            <Button asChild size="lg" variant="outline-dark">
              <Link href="/pricing">Compare plans</Link>
            </Button>
          </>
        }
      />

      <div className="site-container grid gap-12 py-16 lg:grid-cols-[220px_1fr] lg:py-20">
        <nav aria-label="Feature areas" className="hidden lg:block">
          <ul className="sticky top-24 space-y-0.5 border-l border-border">
            {featureCategories.map((category) => (
              <li key={category.id}>
                <a
                  href={`#${category.id}`}
                  className="-ml-px block border-l-2 border-transparent py-1.5 pl-4 text-sm text-muted-foreground transition-colors hover:border-primary hover:text-foreground"
                >
                  {category.title}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="space-y-16">
          {featureCategories.map((category, index) => {
            return (
              <section key={category.id} id={category.id} className="scroll-mt-24">
                <div data-reveal>
                  <p className="text-xs font-semibold tabular-nums text-blue-600">
                    {String(index + 1).padStart(2, "0")}
                  </p>
                  <h2 className="text-xl font-semibold">{category.title}</h2>
                </div>
                <p data-reveal className="mt-3 max-w-2xl text-base leading-7 text-muted-foreground">
                  {category.description}
                </p>
                <dl
                  data-reveal="1"
                  className="mt-6 grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-2"
                >
                  {category.features.map((feature) => (
                    <div key={feature.title} className="bg-white p-5 transition-colors hover:bg-slate-50">
                      <dt className="text-sm font-semibold">
                        {feature.title}
                      </dt>
                      <dd className="mt-1.5 text-sm leading-6 text-muted-foreground">{feature.description}</dd>
                    </div>
                  ))}
                  {category.features.length % 2 === 1 ? <div className="hidden bg-white sm:block" /> : null}
                </dl>
              </section>
            );
          })}
        </div>
      </div>

      <CtaBand trialDays={site.trialDays} trialEnabled={site.trialEnabled} />
    </SiteFrame>
  );
}
