import Link from "next/link";
import { PageIntro, SiteFrame } from "@/components/site/blocks";
import { LEGAL_LAST_UPDATED } from "@/lib/legal";
import { siteContact } from "@/lib/site-contact";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 300;
export const metadata = pageMetadata({
  path: "/refund-policy",
  title: "Refund Policy",
  description: "How cancellation and refunds work for Instant Chat Support subscriptions.",
});

export default function RefundPolicyPage() {
  return (
    <SiteFrame>
      <PageIntro
        eyebrow="Legal"
        title="Refund policy"
        description={`How cancellation and refunds work for paid plans. Last updated ${LEGAL_LAST_UPDATED}.`}
      />
      <article className="legal-prose site-container max-w-3xl py-16">
        <p>
          This page states the same rule as <Link href="/terms-of-service#cancellation">section 4.3 of the terms of service</Link>.
        </p>
        <p>
          You may cancel a paid subscription at any time. Cancellation takes effect at the end of the current monthly billing period. There are no refunds for a partial month or for unused time on a plan.
        </p>
        <p>
          The 14-day trial does not require a card and is not charged when it ends, so there is nothing to refund from a trial.
        </p>
        {siteContact.email ? (
          <p>
            Questions about a charge: <a href={`mailto:${siteContact.email}`}>{siteContact.email}</a>
            {siteContact.phone ? (
              <>
                {" "}
                or <a href={`tel:${siteContact.phone}`}>{siteContact.phone}</a>
              </>
            ) : null}
            .
          </p>
        ) : null}
      </article>
    </SiteFrame>
  );
}
