import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CtaBand, FaqList, PageIntro, Section, SiteFrame } from "@/components/site/blocks";
import { JsonLd } from "@/components/site/json-ld";
import { getPublicSite } from "@/lib/public-data.server";
import { faqJsonLd } from "@/lib/seo";
import { siteContact } from "@/lib/site-contact";

/* Shared layout for search landing pages (live chat, ticketing, enquiries, …). Content lives in each page. */

export type LandingCard = { title: string; body: string };
export type LandingLink = { href: string; label: string; body: string };

export type LandingContent = {
  path: string;
  breadcrumb: string;
  eyebrow: string;
  title: ReactNode;
  description: string;
  /** Two or three short paragraphs that answer the search directly, before any sales copy. */
  answer?: { title: string; paragraphs: ReactNode[] };
  steps?: { title: string; items: LandingCard[] };
  cards?: { eyebrow: string; title: string; description?: string; items: LandingCard[] };
  table?: { eyebrow: string; title: string; description?: string; columns: [string, string, string]; rows: [string, string, string][] };
  extra?: ReactNode;
  faq: { title: string; items: { question: string; answer: string }[] };
  related: LandingLink[];
};

export async function LandingPage({ content }: { content: LandingContent }) {
  const site = await getPublicSite();
  const { answer, steps, cards, table } = content;

  return (
    <SiteFrame>
      <JsonLd data={faqJsonLd(content.faq.items)} />
      <PageIntro
        breadcrumbs={[
          { name: "Home", path: "/" },
          { name: content.breadcrumb, path: content.path },
        ]}
        eyebrow={content.eyebrow}
        title={content.title}
        description={content.description}
        actions={
          <>
            <Button asChild size="lg">
              <Link href="/register">Start free</Link>
            </Button>
            <Button asChild size="lg" variant="outline-dark">
              <Link href="/pricing">See pricing in INR</Link>
            </Button>
          </>
        }
      />

      {answer ? (
        <Section eyebrow="Short answer" title={answer.title}>
          <div className="max-w-3xl space-y-4 text-base leading-7 text-muted-foreground">
            {answer.paragraphs.map((paragraph, index) => (
              <p key={index}>{paragraph}</p>
            ))}
          </div>
        </Section>
      ) : null}

      {cards ? (
        <Section tone="muted" eyebrow={cards.eyebrow} title={cards.title} description={cards.description}>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {cards.items.map((item) => (
              <div key={item.title} className="rounded-lg border border-border bg-white p-6">
                <h3 className="text-base font-semibold">{item.title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{item.body}</p>
              </div>
            ))}
          </div>
        </Section>
      ) : null}

      {steps ? (
        <Section eyebrow="Setup" title={steps.title}>
          <ol className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {steps.items.map((step, index) => (
              <li key={step.title} className="border-t border-border pt-5">
                <span className="text-sm font-semibold tabular-nums text-blue-600">{String(index + 1).padStart(2, "0")}</span>
                <h3 className="mt-2 text-base font-semibold">{step.title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{step.body}</p>
              </li>
            ))}
          </ol>
        </Section>
      ) : null}

      {table ? (
        <Section tone="muted" eyebrow={table.eyebrow} title={table.title} description={table.description}>
          <div className="overflow-x-auto rounded-lg border border-border bg-white">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-border">
                  {table.columns.map((column, index) => (
                    <th key={index} scope="col" className="px-5 py-4 font-semibold">{column}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {table.rows.map((row) => (
                  <tr key={row[0]}>
                    <th scope="row" className="px-5 py-3.5 font-medium text-muted-foreground">{row[0]}</th>
                    <td className="px-5 py-3.5">{row[1]}</td>
                    <td className="px-5 py-3.5 font-medium">{row[2]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      ) : null}

      {content.extra}

      <Section>
        <FaqList email={siteContact.email} items={content.faq.items} title={content.faq.title} />
      </Section>

      <Section tone="muted" eyebrow="Related" title="Keep exploring">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {content.related.map((link) => (
            <Link key={link.href} href={link.href} className="lift group flex flex-col rounded-lg border border-border bg-white p-5">
              <span className="text-base font-semibold">{link.label}</span>
              <span className="mt-1.5 flex-1 text-sm leading-6 text-muted-foreground">{link.body}</span>
              <span className="mt-4 flex items-center gap-1 text-sm font-medium text-blue-600">
                Read more
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          ))}
        </div>
      </Section>

      <CtaBand trialDays={site.trialDays} trialEnabled={site.trialEnabled} />
    </SiteFrame>
  );
}

/** Links shared by every landing page; each page filters out itself. */
export const SOLUTION_LINKS: LandingLink[] = [
  { href: "/customer-support-software", label: "Customer support software", body: "AI answers, live chat, tickets and leads in one place for small teams." },
  { href: "/live-chat", label: "Live chat for your website", body: "A chat widget where AI replies first and your team takes over." },
  { href: "/help-desk-ticketing", label: "Help desk ticketing", body: "Turn chats and complaints into tickets customers can track." },
  { href: "/enquiry-management", label: "Website enquiry management", body: "Capture every website enquiry as a lead with the full conversation." },
  { href: "/ai-chatbot-trained-on-your-data", label: "Train a chatbot on your own data", body: "Answer from your PDFs, pages and FAQs, not the open internet." },
  { href: "/chatbot-cost-in-india", label: "Chatbot cost in India", body: "Monthly prices compared in ₹ and $, plus a cost calculator." },
  { href: "/integrations", label: "Add a chatbot to any website", body: "One script tag for HTML, Wix, Shopify, Webflow and more." },
  { href: "/integrations/wordpress", label: "WordPress chatbot plugin", body: "Install with a ready-made plugin. No API key needed." },
];

export function pickLinks(...hrefs: string[]): LandingLink[] {
  return hrefs
    .map((href) => SOLUTION_LINKS.find((link) => link.href === href))
    .filter((link): link is LandingLink => Boolean(link));
}
