import Link from "next/link";
import { SiteLogo } from "@/components/site/site-header";
import type { PublicSite } from "@/lib/public-data.server";
import { siteContact, siteSocial } from "@/lib/site-contact";

const COLUMNS = [
  {
    title: "Product",
    links: [
      { href: "/features", label: "Features" },
      { href: "/how-it-works", label: "How it works" },
      { href: "/use-cases", label: "Use cases" },
      { href: "/integrations", label: "Integrations" },
      { href: "/pricing", label: "Pricing" },
      { href: "/about", label: "About" },
    ],
  },
  {
    title: "Solutions",
    links: [
      { href: "/customer-support-software", label: "Customer support software" },
      { href: "/live-chat", label: "Live chat for websites" },
      { href: "/woocommerce-chatbot", label: "WooCommerce chatbot" },
      { href: "/help-desk-ticketing", label: "Help desk ticketing" },
      { href: "/enquiry-management", label: "Enquiry management" },
      { href: "/ai-chatbot-trained-on-your-data", label: "Train a chatbot on your data" },
      { href: "/integrations/wordpress", label: "WordPress chatbot plugin" },
      { href: "/chatbot-cost-in-india", label: "Chatbot cost in India" },
      { href: "/alternatives", label: "Compare alternatives" },
      { href: "/whatsapp", label: "No WhatsApp" },
      { href: "/industries/education", label: "Schools and coaching" },
      { href: "/industries/real-estate", label: "Real estate" },
      { href: "/industries/clinics", label: "Clinics" },
      { href: "/industries/agencies", label: "Agencies" },
    ],
  },
  {
    title: "Support",
    links: [
      { href: "/contact", label: "Contact" },
      { href: "/help", label: "Help" },
      { href: "/submit-ticket", label: "Submit a ticket" },
      { href: "/my-tickets", label: "Track a ticket" },
    ],
  },
  {
    title: "Account",
    links: [
      { href: "/login", label: "Sign in" },
      { href: "/register", label: "Create account" },
      { href: "/forgot-password", label: "Reset password" },
    ],
  },
  {
    title: "Legal",
    links: [
      { href: "/privacy-policy", label: "Privacy policy" },
      { href: "/terms-of-service", label: "Terms of service" },
      { href: "/refund-policy", label: "Refund policy" },
    ],
  },
];

export default function SiteFooter({ site, hasSupportPromise = false }: { site: PublicSite; hasSupportPromise?: boolean }) {
  const year = new Date().getFullYear();
  // The support promise link only appears once real hours are published.
  const columns = hasSupportPromise
    ? COLUMNS.map((column) =>
        column.title === "Support"
          ? { ...column, links: [...column.links, { href: "/support-promise", label: "Support promise" }] }
          : column
      )
    : COLUMNS;

  return (
    <footer className="bg-navy text-white">
      <div className="site-container grid gap-12 py-14 lg:grid-cols-[1.2fr_2fr]">
        <div className="max-w-sm">
          <SiteLogo inverted />
          <p className="mt-4 text-sm leading-6 text-white/60">
            {site.description || "A website chatbot for small businesses in India. Answers from your content, then a person can take over."}
          </p>
          <dl className="mt-6 space-y-1.5 text-sm">
            {siteContact.email ? (
              <div className="flex gap-2">
                <dt className="text-white/80">Email</dt>
                <dd>
                  <a href={`mailto:${siteContact.email}`} className="text-white/80 hover:text-white">
                    {siteContact.email}
                  </a>
                </dd>
              </div>
            ) : null}
            {siteContact.phone ? (
              <div className="flex gap-2">
                <dt className="text-white/80">Phone</dt>
                <dd>
                  <a href={`tel:${siteContact.phone.replace(/\s+/g, "")}`} className="text-white/80 hover:text-white">
                    {siteContact.phone}
                  </a>
                </dd>
              </div>
            ) : null}
          </dl>
        </div>

        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
          {columns.map((column) => (
            <div key={column.title}>
              <p className="text-sm font-medium text-white">{column.title}</p>
              <ul className="mt-3 space-y-2">
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="text-sm text-white/60 transition-colors hover:text-white">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="site-container flex flex-col gap-3 py-5 text-xs text-white/50 max-lg:pb-24 sm:flex-row sm:items-center sm:justify-between">
          <p>{site.copyright || `© ${year} Instant Chat Support. All rights reserved.`}</p>
          {siteSocial.length > 0 ? (
            <ul className="flex flex-wrap gap-x-5 gap-y-2">
              {siteSocial.map((profile) => (
                <li key={profile.network}>
                  <a href={profile.url} target="_blank" rel="noopener noreferrer" className="hover:text-white">
                    {profile.label}
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>
    </footer>
  );
}
