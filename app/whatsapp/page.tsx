import Link from "next/link";
import { CtaBand, FaqList, PageIntro, Section, SiteFrame } from "@/components/site/blocks";
import { JsonLd } from "@/components/site/json-ld";
import { getPublicSite } from "@/lib/public-data.server";
import { faqJsonLd, pageMetadata, webPageJsonLd } from "@/lib/seo";
import { siteContact } from "@/lib/site-contact";

export const revalidate = 300;

const LAST_VERIFIED = "3 December 2026";

const FAQ = [
  {
    question: "Does Instant Chat Support send WhatsApp messages?",
    answer:
      "No. There is no WhatsApp channel, broadcast list, template message, or click-to-WhatsApp button. If your customers write on WhatsApp, you need a WhatsApp product.",
  },
  {
    question: "Should I use Wati, Interakt, or Gallabox instead?",
    answer:
      "Use one of them when the conversation has to happen on WhatsApp. Instant Chat Support only adds a chat widget to a website. The two jobs are different, and this product does not replace those tools.",
  },
  {
    question: "Where are their prices?",
    answer:
      "Open each vendor's own pricing page before you buy. On 3 December 2026, Wati's public page listed Growth at $59, Pro at $119, and Business at $279 per month on annual billing, plus separate WhatsApp message charges. An India view of that page has shown rupee prices instead. Interakt and Gallabox prices were not copied here, because they were not re-read from their own pages on that date.",
  },
];

export const metadata = pageMetadata({
  path: "/whatsapp",
  absoluteTitle: true,
  title: "Instant Chat Support Does Not Offer WhatsApp",
  description:
    "Wati, Interakt, and Gallabox are WhatsApp tools. Instant Chat Support is a website chatbot only. It does not send WhatsApp messages.",
});

export default async function WhatsAppPage() {
  const site = await getPublicSite();

  return (
    <SiteFrame>
      <JsonLd
        data={[
          faqJsonLd(FAQ),
          webPageJsonLd({
            path: "/whatsapp",
            name: "WhatsApp",
            description: "Instant Chat Support does not offer WhatsApp. Wati, Interakt, and Gallabox do.",
            dateModified: "2026-12-03",
            type: "Article",
          }),
        ]}
      />
      <PageIntro
        breadcrumbs={[
          { name: "Home", path: "/" },
          { name: "WhatsApp", path: "/whatsapp" },
        ]}
        eyebrow="WhatsApp"
        title="We do not offer WhatsApp"
        description="Wati, Interakt, and Gallabox sell WhatsApp inboxes and broadcasts. Instant Chat Support does not. If that is the channel you need, use one of them."
        note={`Last verified: ${LAST_VERIFIED}`}
        actions={null}
      />

      <Section eyebrow="Short answer" title="Website chat and WhatsApp are different products">
        <div className="max-w-3xl space-y-4 text-base leading-7 text-muted-foreground">
          <p>
            Instant Chat Support puts a chat widget on your website. Visitors type on your pages. A person on your team
            can take over in the inbox. Nothing in the product sends a WhatsApp message, hosts a WhatsApp number, or
            bills Meta conversation fees.
          </p>
          <p>
            Wati, Interakt, and Gallabox are built for the WhatsApp Business API. People searching for those names are
            usually trying to message customers on WhatsApp. This site is the wrong product for that job.
          </p>
        </div>
      </Section>

      <Section tone="muted" eyebrow="Three WhatsApp tools" title="Who each one is for">
        <div className="grid gap-4 lg:grid-cols-3">
          <article className="rounded-lg border border-border bg-white p-6">
            <h3 className="text-base font-semibold">Wati</h3>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              WhatsApp inbox, broadcasts, and template messages. On {LAST_VERIFIED} the public pricing page listed
              annual prices in dollars (Growth $59, Pro $119, Business $279 per month) and said message charges are
              extra. Visitors in India have also been shown rupee prices. Confirm the currency on{" "}
              <a href="https://www.wati.io/pricing/" className="text-blue-600 hover:underline" rel="noopener noreferrer nofollow">
                wati.io/pricing
              </a>
              .
            </p>
          </article>
          <article className="rounded-lg border border-border bg-white p-6">
            <h3 className="text-base font-semibold">Interakt</h3>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              A WhatsApp Business API product, including shared inboxes and campaigns. No price is listed on this page,
              because Interakt&apos;s pricing page was not re-read on {LAST_VERIFIED}. Read their site before you compare
              a monthly bill.
            </p>
          </article>
          <article className="rounded-lg border border-border bg-white p-6">
            <h3 className="text-base font-semibold">Gallabox</h3>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              Also a WhatsApp tool for teams that message customers on WhatsApp. No price is listed here for the same
              reason: it was not copied from Gallabox&apos;s own page on {LAST_VERIFIED}.
            </p>
          </article>
        </div>
      </Section>

      <Section eyebrow="Verdict" title="Use them for WhatsApp. Use this for the website.">
        <div className="max-w-3xl space-y-4 text-base leading-7 text-muted-foreground">
          <p>
            If customers already message you on WhatsApp, keep Wati, Interakt, Gallabox, or another WhatsApp provider.
            Instant Chat Support will not take those chats.
          </p>
          <p>
            If the questions start on your website, the widget, the WordPress plugin, and the rupee plans on the{" "}
            <Link href="/pricing" className="text-blue-600 hover:underline">
              pricing page
            </Link>{" "}
            are the product. You can run both. They do not replace each other.
          </p>
        </div>
        <div className="mt-8">
          <FaqList email={siteContact.email} items={FAQ} title="WhatsApp questions" />
        </div>
      </Section>

      <CtaBand trialDays={site.trialDays} trialEnabled={site.trialEnabled} title="Start with website chat" />
    </SiteFrame>
  );
}
