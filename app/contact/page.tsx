import Link from "next/link";
import { ArrowRight, ArrowUpRight, Clock3, Facebook, Github, Instagram, Linkedin, Mail, MapPin, Phone, Youtube } from "lucide-react";
import { FaqList, PageIntro, Section, SiteFrame } from "@/components/site/blocks";
import ContactForm from "@/components/site/contact-form";
import { Button } from "@/components/ui/button";
import { siteContact, siteSocial, type SocialNetwork } from "@/lib/site-contact";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 300;
export const metadata = pageMetadata({
  path: "/contact",
  title: "Contact Us",
  description:
    "Email, phone, or the contact form for questions about Instant Chat Support plans, setup, or your account. Based in Bangalore, India.",
});

const SOCIAL_ICONS: Partial<Record<SocialNetwork, typeof Mail>> = {
  linkedin: Linkedin,
  instagram: Instagram,
  facebook: Facebook,
  youtube: Youtube,
  github: Github,
};

export default async function ContactPage() {

  const channels = [
    siteContact.email && {
      icon: Mail,
      label: "Email",
      value: siteContact.email,
      href: `mailto:${siteContact.email}`,
      note: "Replies within one business day",
    },
    siteContact.phone && {
      icon: Phone,
      label: "Phone",
      value: siteContact.phone,
      href: `tel:${siteContact.phone.replace(/\s+/g, "")}`,
      note: "During business hours",
    },
    siteContact.address && {
      icon: MapPin,
      label: "Office",
      value: siteContact.address,
      href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(siteContact.address)}`,
      note: "Visits by appointment",
      external: true,
    },
  ].filter(Boolean) as Array<{
    icon: typeof Mail;
    label: string;
    value: string;
    href: string;
    note: string;
    external?: boolean;
  }>;

  return (
    <SiteFrame>
      <PageIntro
        breadcrumbs={[
          { name: "Home", path: "/" },
          { name: "Contact", path: "/contact" },
        ]}
        eyebrow="Contact"
        title="Talk to a person"
        description="Questions about plans, setup, or your account? Send a message. We reply by email, usually within one business day."
      />

      <div className="bg-canvas">
        <div className="site-container grid gap-8 py-14 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] lg:gap-10 lg:py-20">
          {/* Form */}
          <div data-reveal>
            <h2 className="text-2xl font-semibold tracking-tight">Send us a message</h2>
            <p className="mt-2 text-sm text-muted-foreground">Fill in the form and we&apos;ll reply by email.</p>
            <div className="mt-6">
              <ContactForm
                email={siteContact.email}
                canSend={Boolean(siteContact.email)}
              />
            </div>
          </div>

          {/* Other ways */}
          <aside data-reveal="1" className="space-y-4 lg:pt-[4.25rem]">
            <div className="rounded-2xl border border-border bg-white p-6 shadow-sm">
              <h2 className="text-base font-semibold">Other ways to reach us</h2>
              {channels.length ? (
                <ul className="mt-4 divide-y divide-border">
                  {channels.map((channel) => (
                    <li key={channel.label} className="py-4 first:pt-0 last:pb-0">
                      <a
                        href={channel.href}
                        target={channel.external ? "_blank" : undefined}
                        rel={channel.external ? "noopener noreferrer" : undefined}
                        className="group flex items-start gap-3"
                      >
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-blue-50 text-blue-600">
                          <channel.icon className="h-4 w-4" />
                        </span>
                        <span className="min-w-0">
                          <span className="block text-xs text-muted-foreground">{channel.label}</span>
                          <span className="block whitespace-pre-line break-words text-sm font-medium group-hover:text-blue-700">
                            {channel.value}
                          </span>
                          <span className="mt-0.5 block text-xs text-muted-foreground">{channel.note}</span>
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-3 text-sm text-muted-foreground">Contact details have not been published yet.</p>
              )}
              <p className="mt-5 flex items-center gap-2 border-t border-border pt-4 text-xs text-muted-foreground">
                <Clock3 className="h-3.5 w-3.5" />
                Most messages get a reply within one business day.
              </p>
            </div>

            <div className="rounded-2xl bg-navy p-6 text-white">
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-primary-yellow">Already a customer?</p>
              <p className="mt-2 text-base font-semibold">Open a ticket for the fastest reply</p>
              <p className="mt-1.5 text-sm leading-6 text-white/70">
                Sign in first. Tickets from Help &amp; support go straight to our team with your account details attached.
              </p>
              <Button asChild variant="yellow" className="mt-4">
                <Link href="/login?next=%2Fdashboard%2Ftickets">
                  Sign in to Help &amp; support
                  <ArrowRight />
                </Link>
              </Button>
            </div>

            <p className="px-1 text-sm text-muted-foreground">
              Chatting with a business that uses our widget?{" "}
              <Link href="/my-tickets" className="font-medium text-blue-700 hover:underline">
                Track your ticket here
              </Link>
              .
            </p>
          </aside>
        </div>

        {/* Social profiles: full width, above the FAQ */}
        <div className="site-container pb-14 lg:pb-20">
          <section
            data-reveal
            aria-labelledby="follow-us"
            className="site-glow overflow-hidden rounded-2xl"
          >
            <div className="grid gap-8 p-6 sm:p-10 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.6fr)] lg:items-center lg:gap-14">
              <div>
                <p className="eyebrow text-primary-yellow">Follow us</p>
                <h2 id="follow-us" className="mt-3 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                  Stay in the loop
                </h2>
                <p className="mt-3 max-w-md text-sm leading-6 text-white/70">
                  Product updates, support tips and what we&apos;re building next. Follow along wherever you spend your time.
                </p>
              </div>

              {siteSocial.length ? (
                <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {siteSocial.map((profile) => {
                    const Icon = SOCIAL_ICONS[profile.network];
                    return (
                      <li key={profile.network}>
                        {/* Hover changes colour only — nothing moves, so the hover can't flicker. */}
                        <a
                          href={profile.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`${profile.label} (opens in a new tab)`}
                          className="group flex h-full items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3.5 transition-colors duration-200 hover:border-white/25 hover:bg-white/[0.09] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-yellow focus-visible:ring-offset-2 focus-visible:ring-offset-navy"
                        >
                          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-white/10 text-white transition-colors duration-200 group-hover:bg-primary-yellow group-hover:text-navy">
                            {Icon ? <Icon className="h-[18px] w-[18px]" /> : <span className="text-base font-semibold leading-none">𝕏</span>}
                          </span>
                          <span className="min-w-0 flex-1 truncate text-sm font-semibold text-white">{profile.label}</span>
                          <ArrowUpRight className="h-4 w-4 shrink-0 text-white/40 transition-colors duration-200 group-hover:text-primary-yellow" />
                        </a>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <div className="flex min-h-[7.5rem] items-center justify-center rounded-xl border border-dashed border-white/20 px-6 py-8 text-center">
                  <p className="text-sm text-white/60">Social profiles have not been published yet.</p>
                </div>
              )}
            </div>
          </section>
        </div>
      </div>

      <Section>
        <FaqList email={siteContact.email} />
      </Section>
    </SiteFrame>
  );
}
