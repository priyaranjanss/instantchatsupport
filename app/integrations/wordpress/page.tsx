import Link from "next/link";
import { Button } from "@/components/ui/button";
import { CtaBand, FaqList, PageIntro, Section, SiteFrame } from "@/components/site/blocks";
import { JsonLd } from "@/components/site/json-ld";
import { getPublicSite } from "@/lib/public-data.server";
import { faqJsonLd, pageMetadata } from "@/lib/seo";
import { siteContact } from "@/lib/site-contact";

export const revalidate = 300;
export const metadata = pageMetadata({
  path: "/integrations/wordpress",
  absoluteTitle: true,
  title: "WordPress AI Chatbot Plugin (No API Key) | Instant Chat Support",
  description:
    "Add an AI chatbot trained on your own pages and PDFs to WordPress. Download a plugin with your chatbot ID already filled in, activate it, done. No OpenAI key, no code. Free plan available.",
});

const STEPS = [
  {
    title: "Create and train a chatbot",
    body: "Sign up, create a chatbot, and add your content: upload PDFs or text, import your WordPress pages by URL, or write answers by hand.",
  },
  {
    title: "Download its plugin",
    body: "In your dashboard open Integrations, pick the chatbot, and open the WordPress plugin tab. The ZIP you download already contains that chatbot's ID.",
  },
  {
    title: "Upload and activate",
    body: "In WordPress go to Plugins → Add New → Upload Plugin, choose the ZIP, then Install Now and Activate.",
  },
  {
    title: "Check it on your site",
    body: "The chat button appears on every page. Settings → Instant Chat Support lets you switch it off or change the chatbot ID later.",
  },
];

const COMPARISON = [
  {
    label: "Where answers come from",
    byok: "Your OpenAI or other AI account, billed separately",
    ours: "Included in your plan, with no AI account to manage",
  },
  {
    label: "Setup",
    byok: "Create an API key, paste it, pick a model, watch spend",
    ours: "Upload one ZIP and activate it",
  },
  {
    label: "Where content is processed",
    byok: "Usually inside your WordPress database and server",
    ours: "On our servers, so your WordPress site does no AI work",
  },
  {
    label: "When the bot can't help",
    byok: "Varies; often a contact form",
    ours: "Inbox with human takeover, tickets, and lead capture",
  },
  {
    label: "Page speed",
    byok: "Often loads its scripts with the page",
    ours: "Loads after your page, so it does not slow the first view",
  },
  {
    label: "When you edit a page",
    byok: "Re-import or re-train by hand",
    ours: "The bot re-reads the page as soon as you update it",
  },
  {
    label: "Billing",
    byok: "Plugin licence plus usage-based AI charges, usually in USD",
    ours: "One monthly plan in INR, with a free plan to start",
  },
];

const FAQ = [
  {
    question: "Do I need an OpenAI API key for the WordPress plugin?",
    answer:
      "No. The plugin only places the chat widget on your site. The AI runs on our platform and is included in your plan, so there is no key to create or monthly AI bill to watch.",
  },
  {
    question: "Which WordPress and PHP versions does it support?",
    answer: "WordPress 5.0 or later and PHP 7.4 or later.",
  },
  {
    question: "Can I train the chatbot on my existing WordPress pages?",
    answer:
      "Yes. Import a page by its URL and its text is added to the chatbot's knowledge base. You can also upload PDFs, such as price lists or policies, and add your own question-and-answer entries.",
  },
  {
    question: "Does the chatbot learn when I change a page?",
    answer:
      "Yes. When you update a page the bot already uses, the plugin tells us and the bot re-reads it. Delete a page and it is removed from the bot's knowledge. You can also have new pages added automatically from your dashboard.",
  },
  {
    question: "Will it slow down my site?",
    answer:
      "No. The chat script loads after your page has finished loading, or when the visitor first scrolls or taps.",
  },
  {
    question: "Can I show the chatbot on only some pages?",
    answer:
      "Not yet. The plugin shows the widget on every page of the site. If you need it on specific pages only, use the script snippet and add it where you want it.",
  },
  {
    question: "Does it work with page builders like Elementor or Divi?",
    answer:
      "Yes. The plugin adds the widget in the site footer, outside the page content, so it works the same whichever theme or page builder you use.",
  },
  {
    question: "Is the plugin in the WordPress.org directory?",
    answer:
      "Not yet. For now, download it from your dashboard, where it comes with your chatbot ID filled in, and install it with Plugins → Add New → Upload Plugin.",
  },
];

export default async function WordPressIntegrationPage() {
  const site = await getPublicSite();

  return (
    <SiteFrame>
      <JsonLd data={faqJsonLd(FAQ)} />
      <PageIntro
        breadcrumbs={[
          { name: "Home", path: "/" },
          { name: "Integrations", path: "/integrations" },
          { name: "WordPress", path: "/integrations/wordpress" },
        ]}
        eyebrow="WordPress plugin"
        title={
          <>
            An AI chatbot for WordPress, <span className="text-gradient">without an API key</span>
          </>
        }
        description="Train a chatbot on your pages and PDFs, then add it to your site with a plugin that already knows which chatbot to load. No code, no OpenAI account, and a person can step in from your inbox when the bot can't help."
        actions={
          <>
            <Button asChild size="lg">
              <Link href="/register">Create a free chatbot</Link>
            </Button>
            <Button asChild size="lg" variant="outline-dark">
              <Link href="/pricing">See pricing in INR</Link>
            </Button>
          </>
        }
      />

      <Section eyebrow="Setup" title="Live on your WordPress site in four steps">
        <ol className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, index) => (
            <li key={step.title} className="border-t border-border pt-5">
              <span className="text-sm font-semibold tabular-nums text-blue-600">{String(index + 1).padStart(2, "0")}</span>
              <h3 className="mt-2 text-base font-semibold">{step.title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{step.body}</p>
            </li>
          ))}
        </ol>
      </Section>

      <Section
        tone="muted"
        eyebrow="Compared"
        title="Hosted chatbot vs. a bring-your-own-key plugin"
        description="Many WordPress AI chatbot plugins ask you to paste your own OpenAI key. That works, but you then manage the AI account, the model, and the bill yourself. Here is how the two approaches differ."
      >
        <div className="overflow-x-auto rounded-lg border border-border bg-white">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-border">
                <th scope="col" className="px-5 py-4 font-medium text-muted-foreground"></th>
                <th scope="col" className="px-5 py-4 font-semibold">Typical bring-your-own-key plugin</th>
                <th scope="col" className="px-5 py-4 font-semibold">Instant Chat Support plugin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {COMPARISON.map((row) => (
                <tr key={row.label}>
                  <th scope="row" className="px-5 py-3.5 font-medium text-muted-foreground">{row.label}</th>
                  <td className="px-5 py-3.5">{row.byok}</td>
                  <td className="px-5 py-3.5 font-medium">{row.ours}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section eyebrow="Beyond the widget" title="What your WordPress chatbot can do">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            ["Answers from your content", "Replies are grounded in your knowledge base, found with keyword and semantic search together."],
            ["Human takeover", "Conversations arrive in your inbox. Reply yourself and switch the AI off for that visitor."],
            ["Lead capture", "Names, emails, phone numbers, and companies mentioned in chat are saved as leads you can filter and export to CSV."],
            ["Tickets", "Visitors open a ticket from the widget and track it later with an access code."],
            ["Visitor ratings", "Visitors rate each chat, and the score shows on the conversation in your inbox."],
            ["WooCommerce", "The same plugin runs on a WooCommerce store. With the store connection on, it can show a shopper their own order after they confirm who they are."],
          ].map(([title, body]) => (
            <div key={title} className="rounded-lg border border-border bg-white p-6">
              <h3 className="text-base font-semibold">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{body}</p>
            </div>
          ))}
        </div>
        <p className="mt-6 text-sm text-muted-foreground">
          Selling with WooCommerce? Read the{" "}
          <Link href="/woocommerce-chatbot" className="text-blue-600 hover:underline">
            WooCommerce chatbot guide
          </Link>
          . Not on WordPress? The same chatbot installs on{" "}
          <Link href="/integrations" className="text-blue-600 hover:underline">
            any website with one script tag
          </Link>
          . See every capability on the{" "}
          <Link href="/features" className="text-blue-600 hover:underline">
            features page
          </Link>
          .
        </p>
      </Section>

      <Section tone="muted">
        <FaqList email={siteContact.email} items={FAQ} title="WordPress plugin questions" />
      </Section>

      <CtaBand trialDays={site.trialDays} trialEnabled={site.trialEnabled} />
    </SiteFrame>
  );
}
