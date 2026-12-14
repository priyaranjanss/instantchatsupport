import Link from "next/link";
import { CtaBand, PageIntro, Section, SiteFrame } from "@/components/site/blocks";
import { getPublicPlans, getPublicSite } from "@/lib/public-data.server";
import { formatPrice } from "@/lib/pricing-utils";
import { pageMetadata } from "@/lib/seo";
import { siteContact } from "@/lib/site-contact";

export const revalidate = 300;
export const metadata = pageMetadata({
  path: "/about",
  absoluteTitle: true,
  title: "About Instant Chat Support",
  description:
    "Instant Chat Support is a website chatbot for small businesses in India. The app runs in Mumbai and plans are billed in rupees.",
});

export default async function AboutPage() {
  const [site, plans] = await Promise.all([getPublicSite(), getPublicPlans()]);
  const paid = plans.filter((plan) => plan.price > 0 && !plan.isCustom);

  return (
    <SiteFrame>
      <PageIntro
        breadcrumbs={[
          { name: "Home", path: "/" },
          { name: "About", path: "/about" },
        ]}
        eyebrow="About"
        title="A website chatbot for small businesses in India"
        description="Instant Chat Support answers customers from your own pages, then lets a person take over. It is built for shops and teams that want a rupee price and a simple install."
      />

      <Section eyebrow="The product" title="What we run">
        <div className="max-w-3xl space-y-4 text-base leading-7 text-muted-foreground">
          <p>
            The app is hosted in Mumbai (Vercel region bom1). Account data is stored in MongoDB Atlas in Mumbai.
            Chat replies are generated through OpenRouter, which is not an India-only service. Email for support
            goes out through Hostinger. Payments go through Razorpay.
          </p>
          <p>
            Plans are listed in rupees: Free
            {paid.map((plan) => `, ${plan.name} at ₹${formatPrice(plan.price)} a month`)}. You pay the price shown.
            If you add a GSTIN, the invoice splits GST out of that amount.
          </p>
          <p>
            {siteContact.email ? `Email ${siteContact.email}. ` : ""}
            A street address, a company phone number, and company social profiles are not published on this page yet.
            There is no public customer count, and we do not publish reviews we did not collect.
          </p>
        </div>
      </Section>

      <Section tone="muted" eyebrow="Plain limits" title="What this product is not">
        <ul className="grid gap-4 sm:grid-cols-2">
          {[
            ["Not WhatsApp", "There is no WhatsApp inbox, broadcast, or click-to-chat. Wati, Interakt, and Gallabox are WhatsApp products. This one is not."],
            ["No Shopify order lookup", "On WooCommerce it can find products and show a shopper their own order after they confirm who they are. Shopify stores get answers from your content, without order lookup."],
            ["Not a model picker", "Every workspace uses the same chat model."],
            ["Not a help center on your domain", "Your content trains the bot. We do not host a public knowledge base on your website."],
          ].map(([title, body]) => (
            <li key={title} className="rounded-lg border border-border bg-white p-6">
              <h3 className="text-base font-semibold">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{body}</p>
            </li>
          ))}
        </ul>
        <p className="mt-8 text-sm text-muted-foreground">
          Read the{" "}
          <Link href="/features" className="text-blue-600 hover:underline">
            feature list
          </Link>
          , the{" "}
          <Link href="/pricing" className="text-blue-600 hover:underline">
            prices
          </Link>
          , or{" "}
          <Link href="/contact" className="text-blue-600 hover:underline">
            contact the team
          </Link>
          .
        </p>
      </Section>

      <CtaBand trialDays={site.trialDays} trialEnabled={site.trialEnabled} />
    </SiteFrame>
  );
}
