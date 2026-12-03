import Link from "next/link";
import { Button } from "@/components/ui/button";
import { CtaBand, PageIntro, SiteFrame } from "@/components/site/blocks";
import { howItWorksPhases } from "@/lib/how-it-works-content";
import { getPublicSite } from "@/lib/public-data.server";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 300;
export const metadata = pageMetadata({
  path: "/how-it-works",
  absoluteTitle: true,
  title: "How to Create an AI Chatbot for Your Website",
  description:
    "Create a chatbot, train it on your own PDFs and pages, install it with one script tag or the WordPress plugin, and hand off to a person whenever a visitor asks. A step-by-step walkthrough.",
});

export default async function HowItWorksPage() {
  const site = await getPublicSite();
  const total = howItWorksPhases.length;

  return (
    <SiteFrame>
      <PageIntro
        breadcrumbs={[
          { name: "Home", path: "/" },
          { name: "How it works", path: "/how-it-works" },
        ]}
        eyebrow="How it works"
        title={
          <>
            From sign-up to a chatbot that <span className="text-gradient">answers from your content</span>
          </>
        }
        description="You add pages and documents. You do not train a model. Each step below is a screen in the dashboard."
        actions={
          <Button asChild size="lg">
            <Link href="/register">Start phase one</Link>
          </Button>
        }
      />

      <div className="site-container py-16 lg:py-20">
        <ol className="space-y-16">
          {howItWorksPhases.map((phase, index) => {
            return (
              <li key={phase.id} id={phase.id} className="grid scroll-mt-24 gap-8 lg:grid-cols-[280px_1fr]">
                <div data-reveal className="lg:sticky lg:top-24 lg:self-start">
                  <div className="flex items-center gap-3">
                    <span className="grid h-10 w-10 place-items-center rounded-md bg-navy text-sm font-semibold tabular-nums text-white">
                      {index + 1}
                    </span>
                    <p className="text-sm font-medium text-blue-600">
                      Phase {index + 1} of {total}
                    </p>
                  </div>
                  <div className="mt-4 h-1 overflow-hidden rounded-full bg-muted">
                    <div className="h-full rounded-full bg-blue-600" style={{ width: `${((index + 1) / total) * 100}%` }} />
                  </div>
                  <h2 className="mt-4 text-xl font-semibold">{phase.title}</h2>
                  <p className="mt-3 text-sm leading-6 text-muted-foreground">{phase.description}</p>
                </div>

                <div className="space-y-4">
                  {phase.steps.map((step, stepIndex) => (
                    <article
                      key={step.title}
                      data-reveal={stepIndex}
                      className="lift rounded-lg border border-border bg-white p-6"
                    >
                      <div className="flex items-baseline gap-3">
                        <span className="text-sm font-semibold tabular-nums text-blue-600">{step.number}</span>
                        <h3 className="text-base font-semibold">{step.title}</h3>
                      </div>
                      <p className="mt-2 text-sm leading-6 text-muted-foreground">{step.description}</p>
                      <ul className="mt-4 grid gap-2 border-t border-border pt-4 sm:grid-cols-2">
                        {step.details.map((detail) => (
                          <li key={detail} className="flex items-start gap-2 text-sm">
                            <span aria-hidden className="mt-2 h-1 w-1 shrink-0 rounded-full bg-blue-600" />
                            {detail}
                          </li>
                        ))}
                      </ul>
                    </article>
                  ))}
                </div>
              </li>
            );
          })}
        </ol>
      </div>

      <CtaBand trialDays={site.trialDays} trialEnabled={site.trialEnabled} />
    </SiteFrame>
  );
}
