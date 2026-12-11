import { getSupportPromise } from "@/lib/support-promise.server";
import type { ReactNode } from "react";
import Link from "next/link";
import SiteHeader from "@/components/site/site-header";
import SiteFooter from "@/components/site/site-footer";
import RevealRoot from "@/components/site/reveal-root";
import PlanCard from "@/components/plan-card";
import { Button } from "@/components/ui/button";
import { faqContent } from "@/lib/faq-content";
import { FaqAccordion } from "@/components/site/faq-accordion";
import {
  compactNumber,
  getPublicPlans,
  getPublicSite,
  getPublicStats,
  type PublicSite,
} from "@/lib/public-data.server";
import { cn } from "@/lib/utils";
import { JsonLd } from "@/components/site/json-ld";
import { SITE_NAME, absoluteUrl, breadcrumbJsonLd, siteOrigin } from "@/lib/seo";
import { siteContact } from "@/lib/site-contact";

/* Public-site layout blocks (server components). */

export async function SiteFrame({ children }: { children: ReactNode }) {
  const [site, supportPromise] = await Promise.all([getPublicSite(), getSupportPromise()]);
  const origin = siteOrigin();
  const siteJsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      "@id": `${origin}/#organization`,
      name: SITE_NAME,
      url: absoluteUrl("/"),
      logo: absoluteUrl("/favicon/web-app-manifest-512x512.png"),
      ...(siteContact.email ? { email: siteContact.email } : {}),
      areaServed: { "@type": "Country", name: "India" },
      // TODO(owner): street address. Do not invent one.
      // TODO(owner): +91 company phone. Do not reuse a personal number here.
      // TODO(owner): company social profiles (LinkedIn, X, YouTube). Do not list personal profiles.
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
  ];
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <JsonLd data={siteJsonLd} />
      <RevealRoot />
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <SiteFooter site={site} hasSupportPromise={Boolean(supportPromise)} />
    </div>
  );
}

export function PageIntro({
  eyebrow,
  title,
  description,
  actions,
  align = "left",
  breadcrumbs,
  note,
}: {
  breadcrumbs?: { name: string; path: string }[];
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  align?: "left" | "center";
  note?: string;
}) {
  return (
    <section className="site-glow">
      <div className={cn("site-container py-16 sm:py-24", align === "center" && "text-center")}>
        <div className={cn("max-w-3xl", align === "center" && "mx-auto")}>
          {breadcrumbs?.length ? (
            <>
              <JsonLd data={breadcrumbJsonLd(breadcrumbs)} />
              <nav aria-label="Breadcrumb" className="mb-5 text-sm text-white/60">
                <ol className="flex flex-wrap items-center gap-1.5">
                  {breadcrumbs.map((crumb, index) => {
                    const last = index === breadcrumbs.length - 1;
                    return (
                      <li key={crumb.path} className="flex items-center gap-1.5">
                        {last ? (
                          <span aria-current="page" className="text-white/80">{crumb.name}</span>
                        ) : (
                          <>
                            <Link href={crumb.path} className="hover:text-white">{crumb.name}</Link>
                            <span aria-hidden>/</span>
                          </>
                        )}
                      </li>
                    );
                  })}
                </ol>
              </nav>
            </>
          ) : null}
          {eyebrow ? (
            <p data-reveal className="eyebrow inline-flex items-center gap-2 rounded-md border border-primary-yellow/30 bg-white/5 px-2.5 py-1 text-primary-yellow">
              <span className="h-1.5 w-1.5 rounded-full bg-primary-yellow" />
              {eyebrow}
            </p>
          ) : null}
          <h1 className="mt-4 text-3xl font-semibold tracking-tight text-balance sm:text-5xl sm:leading-[1.1]">
            {title}
          </h1>
          {description ? (
            <p data-reveal="2" className="mt-5 text-base leading-7 text-white/70">
              {description}
            </p>
          ) : null}
          {note ? <p className="mt-4 text-sm text-white/60">{note}</p> : null}
          {actions ? (
            <div data-reveal="3" className={cn("mt-8 flex flex-wrap gap-3", align === "center" && "justify-center")}>
              {actions}
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

export function Section({
  id,
  eyebrow,
  title,
  description,
  children,
  tone = "white",
  action,
  className,
}: {
  id?: string;
  eyebrow?: string;
  title?: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  tone?: "white" | "muted" | "navy";
  action?: ReactNode;
  className?: string;
}) {
  const dark = tone === "navy";
  return (
    <section
      id={id}
      className={cn(
        "scroll-mt-16 py-16 sm:py-24",
        tone === "muted" && "border-y border-border bg-canvas",
        dark && "navy-glow text-white",
        className
      )}
    >
      <div className="site-container">
        {title ? (
          <div data-reveal className="mb-10 flex flex-col gap-4 sm:mb-12 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              {eyebrow ? <p className={cn("eyebrow", dark && "text-primary-yellow")}>{eyebrow}</p> : null}
              <h2 className={cn("mt-3 text-3xl font-semibold tracking-tight text-balance", dark && "text-white")}>
                {title}
              </h2>
              {description ? (
                <p className={cn("mt-4 text-base leading-7", dark ? "text-white/65" : "text-muted-foreground")}>
                  {description}
                </p>
              ) : null}
            </div>
            {action ? <div className="shrink-0">{action}</div> : null}
          </div>
        ) : null}
        {children}
      </div>
    </section>
  );
}

/** Live totals read from the database. Hidden when nothing has happened yet. */
export async function LiveStats({ tone = "muted" }: { tone?: "muted" | "navy" }) {
  const stats = await getPublicStats();
  if (!stats || stats.conversations + stats.chatbots === 0) return null;
  const items = [
    { label: "Chatbots live", value: stats.chatbots },
    { label: "Conversations handled", value: stats.conversations },
    { label: "Messages answered", value: stats.messages },
    { label: "Leads captured", value: stats.leads },
  ];
  const dark = tone === "navy";
  return (
    <div
      className={cn(
        "grid grid-cols-2 overflow-hidden rounded-lg border lg:grid-cols-4",
        dark ? "border-white/10" : "border-border bg-white"
      )}
    >
      {items.map((item, index) => (
        <div
          key={item.label}
          className={cn(
            "px-5 py-6",
            index % 2 === 1 && (dark ? "border-l border-white/10" : "border-l border-border"),
            index >= 2 && (dark ? "border-t border-white/10 lg:border-t-0" : "border-t border-border lg:border-t-0"),
            index === 2 && (dark ? "lg:border-l lg:border-white/10" : "lg:border-l")
          )}
        >
          <p className={cn("text-3xl font-semibold tabular-nums tracking-tight", dark && "text-white")}>
            {compactNumber(item.value)}
          </p>
          <p className={cn("mt-1 text-sm", dark ? "text-white/60" : "text-muted-foreground")}>{item.label}</p>
        </div>
      ))}
    </div>
  );
}

export async function PricingGrid({ site }: { site?: PublicSite }) {
  const [plans, resolvedSite] = await Promise.all([getPublicPlans(), site ? Promise.resolve(site) : getPublicSite()]);
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {plans.map((plan, index) => (
        <div key={plan.id} data-reveal={index} className="flex">
          <PlanCard
            plan={plan}
            mode="link"
            className="lift w-full"
            trialSettings={{ enabled: resolvedSite.trialEnabled, days: resolvedSite.trialDays }}
          />
        </div>
      ))}
    </div>
  );
}

export function FaqList({
  email,
  items = faqContent.items,
  title = "Questions, answered",
}: {
  email?: string | null;
  items?: { question: string; answer: string }[];
  title?: string;
}) {
  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_2fr]">
      <div data-reveal>
        <h2 className="text-3xl font-semibold tracking-tight">{title}</h2>
        <p className="mt-4 text-base leading-7 text-muted-foreground">
          Can&apos;t find what you need?{" "}
          {email ? (
            <a href={`mailto:${email}`} className="text-primary hover:underline">
              Email {email}
            </a>
          ) : (
            <Link href="/contact" className="text-primary hover:underline">
              Contact us
            </Link>
          )}
          .
        </p>
      </div>
      <div data-reveal="1">
        <FaqAccordion items={items} />
      </div>
    </div>
  );
}

export function CtaBand({
  title = "Start with a free chatbot",
  description,
  trialDays,
  trialEnabled,
}: {
  title?: string;
  description?: string;
  trialDays?: number;
  trialEnabled?: boolean;
}) {
  // Short reassurance line under the buttons.
  const reassurance = [
    trialEnabled ? `${trialDays}-day free trial` : "Free plan available",
    "No credit card required",
    "Cancel any time",
  ];

  return (
    <section className="bg-white py-12 sm:py-16">
      <div className="site-container">
        <div
          data-reveal
          className="flex flex-col gap-8 rounded-xl bg-navy px-6 py-8 text-white sm:px-10 sm:py-10 lg:flex-row lg:items-center lg:justify-between"
        >
          <div className="max-w-xl">
            <p className="eyebrow text-primary-yellow">Get started</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white text-balance sm:text-3xl">{title}</h2>
            <p className="mt-3 text-sm leading-6 text-white/70 sm:text-base sm:leading-7">
              {description || "Create your workspace, add your content and have an assistant answering customers today."}
            </p>
          </div>

          <div className="flex shrink-0 flex-col gap-4 lg:items-end">
            <div className="flex flex-wrap gap-3">
              <Button asChild size="lg" variant="yellow">
                <Link href="/register">Create free account</Link>
              </Button>
              <Button asChild size="lg" variant="outline-dark">
                <Link href="/contact">Talk to sales</Link>
              </Button>
            </div>
            <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-white/60">
              {reassurance.map((item, index) => (
                <li key={item} className="flex items-center gap-4">
                  {index > 0 ? <span aria-hidden className="h-1 w-1 rounded-full bg-white/30" /> : null}
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
