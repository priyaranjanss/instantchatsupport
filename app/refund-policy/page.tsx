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
          You may cancel a paid plan at any time from Settings, in one step. Plans do not renew by themselves, so nothing
          is charged after you cancel.
        </p>
        <p>When you cancel, you choose how the plan ends:</p>
        <ul>
          <li>
            <strong>End now, with a refund.</strong> The plan ends at once. We refund the unused days of what you paid,
            pro rata by time, to the card or UPI account you paid with. A period you paid for in advance is refunded in
            full. Banks usually show the refund within 5 to 7 working days.
          </li>
          <li>
            <strong>End at the end of the period.</strong> The plan stays active until the end of the period you paid
            for, then ends. There is no refund in this case.
          </li>
        </ul>
        <p>
          Each refund comes with a GST credit note. Amounts under ₹1 cannot be refunded through the payment gateway and
          are not refunded. If a refund cannot be sent automatically, we send it by hand and email you when it is done.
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
