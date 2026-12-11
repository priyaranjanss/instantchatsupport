import Link from "next/link";
import { PageIntro, SiteFrame } from "@/components/site/blocks";
import { LEGAL_LAST_UPDATED } from "@/lib/legal";
import { siteContact } from "@/lib/site-contact";
import { pageMetadata } from "@/lib/seo";

export const revalidate = 300;
export const metadata = pageMetadata({
  path: "/terms-of-service",
  title: "Terms of Service",
  description:
    "The terms that apply when you use Instant Chat Support.",
});

export default async function TermsOfServicePage() {

  return (
    <SiteFrame>
      <PageIntro eyebrow="Legal" title="Terms of service" description={`The agreement between you and Instant Chat Support for using the service. Last updated ${LEGAL_LAST_UPDATED}.`} />
      <div className="site-container grid gap-12 py-16 lg:grid-cols-[220px_1fr]">
        <nav aria-label="Sections" className="hidden lg:block">
          <ul className="sticky top-24 space-y-0.5">
              <li><a href="#1-acceptance-of-terms" className="block py-1 text-sm text-muted-foreground hover:text-foreground">1. Acceptance of Terms</a></li>
              <li><a href="#2-description-of-service" className="block py-1 text-sm text-muted-foreground hover:text-foreground">2. Description of Service</a></li>
              <li><a href="#3-user-accounts" className="block py-1 text-sm text-muted-foreground hover:text-foreground">3. User Accounts</a></li>
              <li><a href="#4-subscription-and-payments" className="block py-1 text-sm text-muted-foreground hover:text-foreground">4. Subscription and Payments</a></li>
              <li><a href="#5-acceptable-use-policy" className="block py-1 text-sm text-muted-foreground hover:text-foreground">5. Acceptable Use Policy</a></li>
              <li><a href="#6-intellectual-property" className="block py-1 text-sm text-muted-foreground hover:text-foreground">6. Intellectual Property</a></li>
              <li><a href="#7-limitation-of-liability" className="block py-1 text-sm text-muted-foreground hover:text-foreground">7. Limitation of Liability</a></li>
              <li><a href="#8-disclaimer" className="block py-1 text-sm text-muted-foreground hover:text-foreground">8. Disclaimer</a></li>
              <li><a href="#9-termination" className="block py-1 text-sm text-muted-foreground hover:text-foreground">9. Termination</a></li>
              <li><a href="#10-governing-law" className="block py-1 text-sm text-muted-foreground hover:text-foreground">10. Governing Law</a></li>
              <li><a href="#11-contact-information" className="block py-1 text-sm text-muted-foreground hover:text-foreground">11. Contact Information</a></li>
          </ul>
        </nav>
        <article className="legal-prose max-w-3xl">

              <section id="1-acceptance-of-terms" className="scroll-mt-24">
                <h2>1. Acceptance of Terms</h2>
                <p>
                  By accessing or using ICS ("the Service"), you agree to be bound by these Terms of Service ("Terms"). These Terms constitute a legally binding agreement between you and ICS. If you do not agree to these Terms, you may not access or use the Service.
                </p>
              </section>

              <section id="2-description-of-service" className="scroll-mt-24">
                <h2>2. Description of Service</h2>
                <p>
                  ICS provides an AI-powered customer support chatbot platform that allows businesses to automate customer interactions. We reserve the right to modify, suspend, or discontinue the Service at any time, with or without notice.
                </p>
              </section>

              <section id="3-user-accounts" className="scroll-mt-24">
                <h2>3. User Accounts</h2>
                <ul>
                  <li><strong>Registration:</strong> You must provide accurate and complete information when creating an account.</li>
                  <li><strong>Security:</strong> You are responsible for maintaining the confidentiality of your password and account. You are fully responsible for all activities that occur under your account.</li>
                  <li><strong>Age Requirement:</strong> You must be at least 18 years old to use the Service.</li>
                  <li><strong>Notification:</strong> You must notify us immediately of any unauthorized use of your account.</li>
                </ul>
              </section>

              <section id="4-subscription-and-payments" className="scroll-mt-24">
                <h2>4. Subscription and Payments</h2>
                <h3>4.1 Fees</h3>
                <p>
                  Paid plans are billed monthly, in advance. There is no annual billing period.
                </p>
                <h3>4.2 Free Trial</h3>
                <p>
                  A new account can start a 14-day free trial. No card is required, and the trial does not charge you when it ends. Plan prices are in Indian rupees (INR) and already include 18% GST. Every payment comes with a GST invoice, and you can add your GSTIN to claim input tax credit. To keep paid features after the trial, you choose a paid plan and pay for it. Otherwise the account stays on the free plan or is paused.
                </p>
                <h3 id="cancellation">4.3 Cancellation</h3>
                <p>
                  You may cancel your subscription at any time from Settings, in one step. Plans do not renew by themselves, so nothing is charged after you cancel. You choose how the plan ends: it ends at once and we refund the unused days of what you paid, pro rata, to the card or UPI account you paid with; or it stays active to the end of the period you paid for, with no refund. Each refund comes with a GST credit note. The same rule is set out on the <Link href="/refund-policy">refund policy</Link>.
                </p>
              </section>

              <section id="5-acceptable-use-policy" className="scroll-mt-24">
                <h2>5. Acceptable Use Policy</h2>
                <p>
                  You agree NOT to use the Service to:
                </p>
                <ul>
                  <li>Upload or transmit content that is illegal, harmful, threatening, abusive, or defamatory.</li>
                  <li>Violate any applicable laws or regulations.</li>
                  <li>Infringe upon the intellectual property rights of others.</li>
                  <li>Attempt to reverse engineer, decompile, or hack the Service.</li>
                  <li>Send unsolicited advertising or spam.</li>
                </ul>
              </section>

              <section id="6-intellectual-property" className="scroll-mt-24">
                <h2>6. Intellectual Property</h2>
                <p>
                  The Service and its original content (excluding content provided by users), features, and functionality are and will remain the exclusive property of ICS.
                </p>
                <p>
                  Your Content: You retain ownership of any data, text, or files you upload to the Service ("User Content"). By uploading content, you grant us a license to use it strictly for providing and improving the Service.
                </p>
              </section>

              <section id="7-limitation-of-liability" className="scroll-mt-24">
                <h2>7. Limitation of Liability</h2>
                <p>
                  To the maximum extent permitted by law, ICS shall not be liable for any indirect, incidental, special, consequential, or punitive damages, including loss of profits, data, or goodwill, arising out of your use or inability to use the Service.
                </p>
              </section>

              <section id="8-disclaimer" className="scroll-mt-24">
                <h2>8. Disclaimer</h2>
                <p>
                  The Service is provided on an "AS IS" and "AS AVAILABLE" basis. We make no warranties, expressed or implied, regarding the reliability, accuracy, or availability of the Service.
                </p>
              </section>

              <section id="9-termination" className="scroll-mt-24">
                <h2>9. Termination</h2>
                <p>
                  We may terminate or suspend your account immediately, without prior notice or liability, for any reason whatsoever, including without limitation if you breach the Terms.
                </p>
              </section>

              <section id="10-governing-law" className="scroll-mt-24">
                <h2>10. Governing Law</h2>
                <p>
                  These Terms shall be governed by and construed in accordance with the laws of the jurisdiction where ICS is established, without regard to its conflict of law provisions.
                </p>
              </section>

              <section id="11-contact-information" className="scroll-mt-24">
                <h2>11. Contact Information</h2>
                <p>
                  If you have any questions about these Terms, please contact us:
                </p>
                <div>
                  {siteContact.email && (
                    <p>
                      <strong>Email:</strong> <a href={`mailto:${siteContact.email}`}>{siteContact.email}</a>
                    </p>
                  )}
                  {siteContact.phone && (
                    <p>
                      <strong>Phone:</strong> <a href={`tel:${siteContact.phone}`}>{siteContact.phone}</a>
                    </p>
                  )}
                  {siteContact.address && (
                    <p>
                      <strong>Address:</strong> <span>{siteContact.address}</span>
                    </p>
                  )}
                </div>
              </section>
            
        </article>
      </div>
    </SiteFrame>
  );
}
