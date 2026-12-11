import Link from "next/link";
import { notFound } from "next/navigation";
import { PageIntro, SiteFrame } from "@/components/site/blocks";
import { siteContact } from "@/lib/site-contact";
import { pageMetadata } from "@/lib/seo";
import { formatDays, formatReplyTime, formatTime } from "@/lib/support-promise";
import { getSupportPromise } from "@/lib/support-promise.server";

export const revalidate = 300;
export const metadata = pageMetadata({
  path: "/support-promise",
  title: "Our support promise",
  description: "When the Instant Chat Support team answers, in Indian Standard Time, and how fast.",
});

export default async function SupportPromisePage() {
  const promise = await getSupportPromise();
  // Hidden until the team has set and switched on its real hours.
  if (!promise) notFound();

  const extra = promise.extra
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  return (
    <SiteFrame>
      <PageIntro
        eyebrow="Support"
        title="Our support promise"
        description="When we answer, and how fast. All times are Indian Standard Time (IST)."
      />
      <article className="legal-prose site-container max-w-3xl py-16">
        <h2>When we reply</h2>
        <p>
          <strong>
            {formatDays(promise.days)}, {formatTime(promise.start)} to {formatTime(promise.end)} IST.
          </strong>
        </p>
        <p>
          Inside these hours, a person from our team replies to your first message within{" "}
          <strong>{formatReplyTime(promise.firstReplyHours)}</strong>.
        </p>
        <p>Messages sent outside these hours are answered {promise.outsideHours}.</p>
        {extra.length ? (
          <>
            <h2>Also</h2>
            <ul>
              {extra.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </>
        ) : null}
        <h2>How to reach us</h2>
        <ul>
          <li>
            <Link href="/submit-ticket">Submit a ticket</Link> and <Link href="/my-tickets">track it</Link>.
          </li>
          {siteContact.email ? (
            <li>
              Email <a href={`mailto:${siteContact.email}`}>{siteContact.email}</a>
            </li>
          ) : null}
          {siteContact.phone ? (
            <li>
              Phone <a href={`tel:${siteContact.phone}`}>{siteContact.phone}</a>
            </li>
          ) : null}
        </ul>
        <p>
          This promise covers our replies to you, the shop owner. How fast your own visitors get answers is set by your
          chatbot and your team.
        </p>
      </article>
    </SiteFrame>
  );
}
