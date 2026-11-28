import Link from "next/link";
import { ArrowRight, Check, Globe, LayoutTemplate, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CtaBand, FaqList, PricingGrid, Section, SiteFrame } from "@/components/site/blocks";
import HeroDemo from "@/components/site/hero-demo";
import { featureCategories } from "@/lib/features-page-content";
import { howItWorksPhases } from "@/lib/how-it-works-content";
import { useCases } from "@/lib/use-cases-content";
import { getPublicPlans, getPublicSite } from "@/lib/public-data.server";
import { formatPrice } from "@/lib/pricing-utils";
import { stripHtml } from "@/lib/safe-html";
import { siteContact, siteSocial } from "@/lib/site-contact";
import { JsonLd } from "@/components/site/json-ld";
import { SITE_NAME, absoluteUrl, faqJsonLd, pageMetadata, siteOrigin } from "@/lib/seo";
import { faqContent } from "@/lib/faq-content";
import { SOLUTION_LINKS } from "@/components/site/landing";

export const revalidate = 300;
export const metadata = pageMetadata({
  path: "/",
  absoluteTitle: true,
  title: "AI Chatbot for Your Website | Instant Chat Support",
  description:
    "Put an AI chatbot trained on your PDFs and web pages on your site in minutes, with a shared inbox for human handoff, lead capture, and ticketing. Free plan, INR pricing.",
});

const CHANNELS: { title: string; href?: string; body: string; icon: typeof Globe }[] = [
  {
    title: "Any website",
    href: "/integrations#website",
    body: "Paste one script tag before </body>. Works with every stack.",
    icon: Globe,
  },
  {
    title: "WordPress chatbot",
    href: "/integrations/wordpress",
    body: "Download a ready-made plugin for each chatbot and activate it.",
    icon: LayoutTemplate,
  },
  {
    title: "WooCommerce",
    body: "Connect your store so the assistant can look up products and orders.",
    icon: ShoppingBag,
  },
];

export default async function HomePage() {
  const [site, plans] = await Promise.all([getPublicSite(), getPublicPlans()]);
  const hero = site.homepage?.hero;
  const lowestPaid = plans.filter((p) => p.price > 0 && !p.isCustom).sort((a, b) => a.price - b.price)[0];

  const heroTitle = hero?.enabled !== false && hero?.title ? stripHtml(hero.title) : null;
  const heroDescription =
    hero?.enabled !== false && hero?.description
      ? hero.description
      : "Train an AI assistant on your own content, put it on your website in minutes, and step in from a shared inbox whenever a customer needs a person.";

  const origin = siteOrigin();
  const structuredData = [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      "@id": `${origin}/#organization`,
      name: SITE_NAME,
      url: absoluteUrl("/"),
      logo: absoluteUrl("/favicon/web-app-manifest-512x512.png"),
      ...(siteContact.email ? { email: siteContact.email } : {}),
      ...(siteSocial.length ? { sameAs: siteSocial.map((profile) => profile.url) } : {}),
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "@id": `${origin}/#website`,
      name: SITE_NAME,
      url: absoluteUrl("/"),
      publisher: { "@id": `${origin}/#organization` },
      inLanguage: "en-IN",
    },
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: SITE_NAME,
      url: absoluteUrl("/"),
      applicationCategory: "BusinessApplication",
      applicationSubCategory: "AI chatbot and customer support software",
      operatingSystem: "Web",
      description:
        "AI chatbot trained on your own content, with an embeddable website widget, a WordPress plugin, shared inbox, human handoff, lead capture, and ticketing.",
      publisher: { "@id": `${origin}/#organization` },
      offers: plans
        .filter((plan) => !plan.isCustom)
        .map((plan) => ({
          "@type": "Offer",
          name: plan.name,
          price: String(plan.price),
          priceCurrency: "INR",
          url: absoluteUrl("/pricing"),
        })),
    },
    faqJsonLd(faqContent.items),
  ];

  return (
    <SiteFrame>
      <JsonLd data={structuredData} />
      {/* Hero */}
      <section className="site-glow">
        <div className="site-container grid gap-14 py-16 sm:py-20 lg:grid-cols-[1fr_1.05fr] lg:items-center lg:gap-16">
          <div>
            <p
              data-reveal
              className="eyebrow inline-flex items-center gap-2 rounded-md border border-primary-yellow/30 bg-white/5 px-2.5 py-1 text-primary-yellow"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-primary-yellow" />
              AI customer support platform
            </p>
            <h1
              data-reveal="1"
              className="mt-5 text-4xl font-semibold tracking-tight text-balance sm:text-5xl sm:leading-[1.06]"
            >
              {heroTitle ?? (
                <>
                  Answer every customer instantly, with an AI chatbot that knows{" "}
                  <span className="text-gradient">your business</span>.
                </>
              )}
            </h1>
            <p data-reveal="2" className="mt-6 max-w-xl text-base leading-7 text-white/70">
              {heroDescription}
            </p>
            <div data-reveal="3" className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link href={hero?.ctaPrimary?.url || "/register"}>
                  {hero?.ctaPrimary?.text || "Start free"}
                  <ArrowRight />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline-dark">
                <Link href="/how-it-works">See how it works</Link>
              </Button>
            </div>
            <ul data-reveal="4" className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/70">
              {[
                site.trialEnabled ? `${site.trialDays}-day free trial` : "Free plan available",
                "No credit card to start",
                lowestPaid ? `Paid plans from ₹${formatPrice(lowestPaid.price)}/month` : "Live in under 10 minutes",
              ].map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <span className="grid h-4 w-4 place-items-center rounded-full bg-primary-yellow text-navy">
                    <Check className="h-3 w-3" />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div data-reveal="2">
            <HeroDemo />
          </div>
        </div>
      </section>

      {/* Channels */}
      <section className="border-b border-border bg-white">
        <div className="site-container grid gap-4 py-10 sm:grid-cols-3">
          {CHANNELS.map((channel, index) => {
            const Icon = channel.icon;
            return (
              <div key={channel.title} data-reveal={index} className="flex items-start gap-4">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-blue-50 text-blue-600">
                  <Icon className="h-5 w-5" />
                </span>
                <div>
                  {channel.href ? (
                    <Link href={channel.href} className="text-sm font-semibold hover:text-blue-700 hover:underline">
                      {channel.title}
                    </Link>
                  ) : (
                    <p className="text-sm font-semibold">{channel.title}</p>
                  )}
                  <p className="mt-1 text-sm leading-6 text-muted-foreground">{channel.body}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Features */}
      <Section
        tone="muted"
        eyebrow="Platform"
        title="One workspace for automated and human support"
        description="Everything below ships in the product today, from the knowledge base to billing."
        action={
          <Button asChild variant="outline" className="bg-white">
            <Link href="/features">All features</Link>
          </Button>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {featureCategories.slice(0, 6).map((category, index) => {
            return (
              <Link
                key={category.id}
                href={`/features#${category.id}`}
                data-reveal={index % 3}
                className="lift group relative overflow-hidden rounded-lg border border-border bg-white p-6"
              >
                <span
                  aria-hidden
                  className="absolute inset-x-0 top-0 h-0.5 origin-left scale-x-0 bg-blue-600 transition-transform duration-300 group-hover:scale-x-100"
                />
                <h3 className="text-base font-semibold">{category.title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{category.description}</p>
                <ul className="mt-4 space-y-1.5">
                  {category.features.slice(0, 3).map((feature) => (
                    <li key={feature.title} className="flex items-center gap-2 text-sm">
                      <span aria-hidden className="h-1 w-1 shrink-0 rounded-full bg-blue-600" />
                      {feature.title}
                    </li>
                  ))}
                </ul>
              </Link>
            );
          })}
        </div>
      </Section>

      {/* Process */}
      <Section
        tone="navy"
        eyebrow="How it works"
        title="From sign-up to first answered question"
        action={
          <Button asChild variant="outline-dark">
            <Link href="/how-it-works">Full walkthrough</Link>
          </Button>
        }
      >
        <ol className="grid gap-8 sm:grid-cols-2 lg:grid-cols-5 lg:gap-6">
          {howItWorksPhases.map((phase, index) => (
            <li key={phase.id} data-reveal={index} className="border-t border-white/15 pt-5">
              <span className="text-sm font-semibold tabular-nums text-primary-yellow">
                {String(index + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-2 text-base font-semibold text-white">{phase.title}</h3>
              <p className="mt-2 text-sm leading-6 text-white/65">{phase.description}</p>
            </li>
          ))}
        </ol>
      </Section>

      {/* Use cases */}
      <Section
        eyebrow="Use cases"
        title="Built for teams that answer the same questions every day"
        action={
          <Button asChild variant="outline">
            <Link href="/use-cases">Explore use cases</Link>
          </Button>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {useCases.map((useCase, index) => {
            return (
              <Link
                key={useCase.id}
                href={`/use-cases#${useCase.id}`}
                data-reveal={index % 4}
                className="lift group flex flex-col rounded-lg border border-border bg-white p-5"
              >
                <h3 className="text-base font-semibold">{useCase.title}</h3>
                <p className="mt-1.5 line-clamp-3 flex-1 text-sm leading-6 text-muted-foreground">{useCase.description}</p>
                <span className="mt-4 flex items-center gap-1 text-sm font-medium text-blue-600">
                  Learn more
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            );
          })}
        </div>
      </Section>

      {/* Solutions */}
      <Section
        tone="muted"
        eyebrow="Solutions"
        title="Customer support, live chat and enquiries in one tool"
        description="Pick the job you need done first. Every one of these runs in the same workspace."
      >
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SOLUTION_LINKS.map((link) => (
            <Link key={link.href} href={link.href} className="lift group flex flex-col rounded-lg border border-border bg-white p-5">
              <h3 className="text-base font-semibold">{link.label}</h3>
              <p className="mt-1.5 flex-1 text-sm leading-6 text-muted-foreground">{link.body}</p>
              <span className="mt-4 flex items-center gap-1 text-sm font-medium text-blue-600">
                Learn more
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          ))}
        </div>
      </Section>

      {/* Pricing */}
      <Section
        id="pricing"
        eyebrow="Pricing"
        title="Simple monthly plans"
        description="Prices are billed in INR through Razorpay. Change or cancel any time from your settings."
      >
        <PricingGrid site={site} />
      </Section>

      <Section>
        <FaqList email={siteContact.email} />
      </Section>

      <CtaBand trialDays={site.trialDays} trialEnabled={site.trialEnabled} />
    </SiteFrame>
  );
}
