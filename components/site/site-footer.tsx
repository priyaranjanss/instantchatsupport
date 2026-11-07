import Link from "next/link";
import { SiteLogo } from "@/components/site/site-header";
import type { PublicSite } from "@/lib/public-data.server";

const COLUMNS = [
  {
    title: "Product",
    links: [
      { href: "/features", label: "Features" },
      { href: "/how-it-works", label: "How it works" },
      { href: "/use-cases", label: "Use cases" },
      { href: "/pricing", label: "Pricing" },
    ],
  },
  {
    title: "Support",
    links: [
      { href: "/contact", label: "Contact" },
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
    ],
  },
];

const SOCIAL_LABELS: Record<string, string> = {
  twitter: "X / Twitter",
  linkedin: "LinkedIn",
  facebook: "Facebook",
  instagram: "Instagram",
  youtube: "YouTube",
  github: "GitHub",
};

export default function SiteFooter({ site }: { site: PublicSite }) {
  const socials = Object.entries(site.socialMedia ?? {}).filter(
    (entry): entry is [string, string] => typeof entry[1] === "string" && entry[1].trim().length > 0
  );
  const year = new Date().getFullYear();

  return (
    <footer className="bg-navy text-white">
      <div className="site-container grid gap-12 py-14 lg:grid-cols-[1.2fr_2fr]">
        <div className="max-w-sm">
          <SiteLogo inverted />
          <p className="mt-4 text-sm leading-6 text-white/60">
            {site.description || "AI chatbots, a shared inbox and lead capture for customer support teams."}
          </p>
          <dl className="mt-6 space-y-1.5 text-sm">
            {site.contactEmail ? (
              <div className="flex gap-2">
                <dt className="text-white/40">Email</dt>
                <dd>
                  <a href={`mailto:${site.contactEmail}`} className="text-white/80 hover:text-white">
                    {site.contactEmail}
                  </a>
                </dd>
              </div>
            ) : null}
            {site.contactPhone ? (
              <div className="flex gap-2">
                <dt className="text-white/40">Phone</dt>
                <dd>
                  <a href={`tel:${site.contactPhone.replace(/\s+/g, "")}`} className="text-white/80 hover:text-white">
                    {site.contactPhone}
                  </a>
                </dd>
              </div>
            ) : null}
          </dl>
        </div>

        <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
          {COLUMNS.map((column) => (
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
        <div className="site-container flex flex-col gap-3 py-5 text-xs text-white/50 sm:flex-row sm:items-center sm:justify-between">
          <p>{site.copyright || `© ${year} Instant Chat Support. All rights reserved.`}</p>
          {socials.length > 0 ? (
            <ul className="flex flex-wrap gap-x-5 gap-y-2">
              {socials.map(([key, url]) => (
                <li key={key}>
                  <a href={url} target="_blank" rel="noopener noreferrer" className="hover:text-white">
                    {SOCIAL_LABELS[key] ?? key}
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
