import Link from "next/link";
import { ArrowRight, Clock3, Mail, MapPin, Phone } from "lucide-react";
import { FaqList, PageIntro, Section, SiteFrame } from "@/components/site/blocks";
import ContactForm from "@/components/site/contact-form";
import { Button } from "@/components/ui/button";
import { getPublicSite } from "@/lib/public-data.server";

export const dynamic = "force-dynamic";
export const metadata = { title: "Contact · Instant Chat Support" };

export default async function ContactPage() {
  const site = await getPublicSite();

  const channels = [
    site.contactEmail && {
      icon: Mail,
      label: "Email",
      value: site.contactEmail,
      href: `mailto:${site.contactEmail}`,
      note: "Replies within one business day",
    },
    site.contactPhone && {
      icon: Phone,
      label: "Phone",
      value: site.contactPhone,
      href: `tel:${site.contactPhone.replace(/\s+/g, "")}`,
      note: "During business hours",
    },
    site.contactAddress && {
      icon: MapPin,
      label: "Office",
      value: site.contactAddress,
      href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(site.contactAddress)}`,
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
        eyebrow="Contact"
        title={
          <>
            Talk to the people <span className="text-gradient">behind the product</span>
          </>
        }
        description="Questions about plans, a custom setup or your account? Send us a message and a person will get back to you."
      />

      <div className="bg-canvas">
        <div className="site-container grid gap-8 py-14 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] lg:gap-10 lg:py-20">
          {/* Form */}
          <div data-reveal>
            <h2 className="text-2xl font-semibold tracking-tight">Send us a message</h2>
            <p className="mt-2 text-sm text-muted-foreground">Fill in the form and we&apos;ll reply by email.</p>
            <div className="mt-6">
              <ContactForm
                email={site.contactEmail}
                canSend={Boolean(site.contactEmail || process.env.CONTACT_INBOX?.trim())}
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
                Tickets from Help &amp; support go straight to our team with your account details attached.
              </p>
              <Button asChild variant="yellow" className="mt-4">
                <Link href="/dashboard/tickets">
                  Go to Help &amp; support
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
      </div>

      <Section>
        <FaqList email={site.contactEmail} />
      </Section>
    </SiteFrame>
  );
}
