import Link from "next/link";
import { Button } from "@/components/ui/button";
import { CtaBand, PageIntro, SiteFrame } from "@/components/site/blocks";
import { useCases } from "@/lib/use-cases-content";
import { getPublicSite } from "@/lib/public-data.server";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 300;
export const metadata = pageMetadata({
  path: "/use-cases",
  title: "AI Chatbot Use Cases by Industry",
  description:
    "How Indian shops, schools, clinics, and agencies use a website chatbot to answer repeat questions and capture leads.",
});

export default async function UseCasesPage() {
  const site = await getPublicSite();

  return (
    <SiteFrame>
      <PageIntro
        breadcrumbs={[
          { name: "Home", path: "/" },
          { name: "Use cases", path: "/use-cases" },
        ]}
        eyebrow="Use cases"
        title="Where a small team uses it"
        description="Same product. The difference is the pages you add. Longer guides: schools, coaching, and real-estate project sites."
      />

      <div className="sticky top-16 z-30 border-b border-border bg-white/90 backdrop-blur">
        <nav aria-label="Industries" className="site-container scroll-thin flex gap-2 overflow-x-auto py-3">
          {useCases.map((useCase) => {
            return (
              <a
                key={useCase.id}
                href={`#${useCase.id}`}
                className="flex h-8 shrink-0 items-center rounded-md border border-border bg-white px-3 text-sm text-muted-foreground transition-colors hover:border-slate-300 hover:text-foreground"
              >
                {useCase.title}
              </a>
            );
          })}
        </nav>
      </div>

      <div className="site-container divide-y divide-border">
        {useCases.map((useCase) => {
          return (
            <section key={useCase.id} id={useCase.id} className="grid scroll-mt-32 gap-8 py-14 lg:grid-cols-[1fr_2fr]">
              <div data-reveal>
                <h2 className="text-xl font-semibold">{useCase.title}</h2>
                <p className="mt-3 text-sm leading-6 text-muted-foreground">{useCase.description}</p>
              </div>
              <ul className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
                {useCase.items.map((item, itemIndex) => (
                  <li key={item.title} data-reveal={itemIndex} className="relative pl-4">
                    <span aria-hidden className="absolute inset-y-0 left-0 w-0.5 rounded-full bg-blue-600" />
                    <h3 className="text-sm font-semibold">{item.title}</h3>
                    <p className="mt-1 text-sm leading-6 text-muted-foreground">{item.description}</p>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>

      <section className="border-t border-border">
        <div className="site-container grid gap-4 py-10 sm:grid-cols-2">
          <Link href="/industries/education" className="rounded-lg border border-border p-5">
            <h2 className="text-base font-semibold">Schools and coaching institutes</h2>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">Fee and admission questions from your own pages. Not a student portal.</p>
          </Link>
          <Link href="/industries/real-estate" className="rounded-lg border border-border p-5">
            <h2 className="text-base font-semibold">Real-estate project sites</h2>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">Brochure answers and site-visit leads. No portal sync.</p>
          </Link>
          <Link href="/industries/clinics" className="rounded-lg border border-border p-5">
            <h2 className="text-base font-semibold">Clinic and hospital websites</h2>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">Timings, doctors, and fees from your pages. Not a medical tool.</p>
          </Link>
          <Link href="/industries/agencies" className="rounded-lg border border-border p-5">
            <h2 className="text-base font-semibold">Web design agencies</h2>
            <p className="mt-1 text-sm leading-6 text-muted-foreground">One chatbot per client site, with a WordPress plugin for each.</p>
          </Link>
        </div>
      </section>

      <section className="border-t border-border bg-canvas">
        <div className="site-container flex flex-col items-start justify-between gap-4 py-10 sm:flex-row sm:items-center">
          <p className="text-base font-medium">Not sure it fits your business?</p>
          <Button asChild variant="outline" className="bg-white">
            <Link href="/contact">Ask our team</Link>
          </Button>
        </div>
      </section>

      <CtaBand trialDays={site.trialDays} trialEnabled={site.trialEnabled} />
    </SiteFrame>
  );
}
