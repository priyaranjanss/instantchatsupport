import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CtaBand, FaqList, PageIntro, Section, SiteFrame } from "@/components/site/blocks";
import { JsonLd } from "@/components/site/json-ld";
import { getPublicSite } from "@/lib/public-data.server";
import { faqJsonLd, pageMetadata } from "@/lib/seo";
import { siteContact } from "@/lib/site-contact";

export const revalidate = 300;
export const metadata = pageMetadata({
  path: "/integrations",
  absoluteTitle: true,
  title: "How to Add a Chatbot to Your Website (HTML, WordPress, Wix, Shopify)",
  description:
    "How to add an AI chatbot to any website for free: one script tag for HTML sites, a plugin for WordPress, and exact steps for Wix, Shopify, Webflow, Squarespace, and React.",
});

const SNIPPET = `<script>
  (function () {
    var script = document.createElement('script');
    script.src = 'https://www.instantchatsupport.com/widget.js';
    script.setAttribute('data-chatbot-id', 'YOUR_CHATBOT_ID');
    document.body.appendChild(script);
  })();
</script>`;

const PLATFORMS = [
  {
    id: "wordpress",
    name: "WordPress",
    steps:
      "Use the plugin instead of pasting code. Download it from Integrations in your dashboard; it arrives with your chatbot ID already filled in.",
    href: "/integrations/wordpress",
  },
  {
    id: "shopify",
    name: "Shopify",
    steps:
      "Online Store → Themes → ⋯ → Edit code → open layout/theme.liquid and paste the snippet just above </body>. Save.",
  },
  {
    id: "wix",
    name: "Wix",
    steps:
      "Settings → Custom code → Add custom code. Paste the snippet, apply it to all pages, and place it in Body – end. Wix only allows custom code on sites with a connected domain and a paid plan.",
  },
  {
    id: "webflow",
    name: "Webflow",
    steps:
      "Site settings → Custom code → Footer code. Paste the snippet, save, and publish the site. Custom code needs a paid Webflow site plan.",
  },
  {
    id: "squarespace",
    name: "Squarespace",
    steps:
      "Settings → Advanced → Code injection → Footer. Paste the snippet and save. Code injection is limited to some Squarespace plans.",
  },
  {
    id: "react",
    name: "React, Next.js and other apps",
    steps:
      "Load widget.js once, after the page has rendered: with next/script in Next.js (strategy=\"afterInteractive\"), or from a useEffect in plain React. Set data-chatbot-id on the script element.",
  },
  {
    id: "html",
    name: "Plain HTML or any CMS",
    steps:
      "Paste the snippet before the closing </body> tag of every page, or in your CMS's site-wide footer or \"custom scripts\" field.",
  },
];

const FAQ = [
  {
    question: "Will the widget slow down my site?",
    answer:
      "The snippet adds the widget script to the page after your own content, so it does not block the page from rendering.",
  },
  {
    question: "Can I stop other sites from using my chatbot ID?",
    answer:
      "Yes. In the chatbot's settings you can restrict the widget to approved website URLs, so it only runs on domains you allow.",
  },
  {
    question: "Can I use one chatbot on several websites?",
    answer:
      "Yes, paste the same snippet on each site and add each domain to the allowed list. If the sites need different answers, create a separate chatbot for each one; plans include more than one chatbot.",
  },
  {
    question: "Do I need a developer?",
    answer:
      "No. If you can paste text into your site builder's footer or custom code field, you can install the widget. On WordPress there is nothing to paste at all.",
  },
];

export default async function IntegrationsPage() {
  const site = await getPublicSite();

  return (
    <SiteFrame>
      <JsonLd data={faqJsonLd(FAQ)} />
      <PageIntro
        breadcrumbs={[
          { name: "Home", path: "/" },
          { name: "Integrations", path: "/integrations" },
        ]}
        eyebrow="Integrations"
        title={
          <>
            How to add a chatbot to <span className="text-gradient">your website</span>
          </>
        }
        description="One script tag works on every site builder and framework. WordPress gets a ready-made plugin. Either way, there is no API key to set up and the chatbot answers from the content you trained it on."
        actions={
          <>
            <Button asChild size="lg">
              <Link href="/register">Create a free chatbot</Link>
            </Button>
            <Button asChild size="lg" variant="outline-dark">
              <Link href="/integrations/wordpress">WordPress plugin</Link>
            </Button>
          </>
        }
      />

      <Section id="website" eyebrow="Any website" title="Install with one script tag">
        <div className="grid gap-10 lg:grid-cols-[1fr_1.2fr]">
          <ol className="space-y-5 text-sm leading-6">
            {[
              "Create a chatbot and add your content: PDFs, text, or a web page URL.",
              "Open Integrations in your dashboard, pick the chatbot, and copy its snippet. It already contains your chatbot ID.",
              "Paste it before the closing </body> tag on every page, or in your site builder's footer code field.",
              "Reload your site. The chat launcher appears in the corner, and conversations show up in your inbox.",
            ].map((step, index) => (
              <li key={step} className="flex gap-4">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-blue-50 text-sm font-semibold tabular-nums text-blue-700">
                  {index + 1}
                </span>
                <span className="pt-0.5">{step}</span>
              </li>
            ))}
          </ol>
          <div>
            <p className="mb-2 text-sm font-medium">The snippet looks like this</p>
            <pre className="overflow-x-auto rounded-lg border border-border bg-slate-950 p-5 text-xs leading-6 text-slate-100">
              <code>{SNIPPET}</code>
            </pre>
            <p className="mt-2 text-xs text-muted-foreground">
              Copy your own from the dashboard rather than this example, so the chatbot ID is right.
            </p>
          </div>
        </div>
      </Section>

      <Section tone="muted" eyebrow="Step by step" title="Where to paste it on popular platforms">
        <div className="grid gap-4 sm:grid-cols-2">
          {PLATFORMS.map((platform) => (
            <div key={platform.id} id={platform.id} className="scroll-mt-24 rounded-lg border border-border bg-white p-6">
              <h3 className="text-base font-semibold">{platform.name}</h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{platform.steps}</p>
              {platform.href ? (
                <Link href={platform.href} className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-blue-600 hover:underline">
                  WordPress chatbot plugin guide
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ) : null}
            </div>
          ))}
        </div>
        <p className="mt-6 text-sm text-muted-foreground">
          Menu names change from time to time on these platforms. If a step doesn&apos;t match what you see, look for
          the site-wide &ldquo;footer code&rdquo; or &ldquo;custom code&rdquo; setting.
        </p>
      </Section>

      <Section>
        <FaqList email={siteContact.email} items={FAQ} title="Installation questions" />
      </Section>

      <CtaBand trialDays={site.trialDays} trialEnabled={site.trialEnabled} />
    </SiteFrame>
  );
}
